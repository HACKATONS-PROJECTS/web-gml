"use client";
import { useState, type FormEvent } from "react";
import { Button, Field, Modal, Select, Textarea, useToast } from "@/components/materiel/ui";
import { ApiError, getErrorMessage, type MissionDetail, type MissionStatut } from "@/lib/materiel/api";
import { useUpdateMissionStatus } from "@/lib/materiel/queries";
import { STATUT_MISSION } from "@/lib/materiel/status";
import { tr } from "@/lib/i18n-core";

type Props = {
  open: boolean;
  onClose: () => void;
  mission: MissionDetail;
};

const STATUT_TRANSITIONS: Record<MissionStatut, MissionStatut[]> = {
  a_venir: ["en_cours", "annulee"],
  en_cours: ["captation_terminee", "annulee"],
  captation_terminee: ["post_production", "annulee"],
  post_production: ["livree", "annulee"],
  livree: [],
  annulee: [],
};

const FORM_ID = "mission-status-form";

export function MissionStatusModal({ open, onClose, mission }: Props) {
  const updateStatus = useUpdateMissionStatus();
  const toast = useToast();

  const allowedNext = STATUT_TRANSITIONS[mission.statut] ?? [];
  const [statut, setStatut] = useState<MissionStatut>(
    allowedNext[0] ?? mission.statut,
  );
  const [compteRendu, setCompteRendu] = useState(mission.compte_rendu ?? "");
  const [incidents, setIncidents] = useState(mission.incidents ?? "");
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [genericError, setGenericError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setGenericError(null);
    setFields({});

    updateStatus.mutate(
      {
        id: mission.id_mission,
        data: {
          statut,
          compte_rendu: compteRendu.trim(),
          incidents: incidents.trim(),
        },
      },
      {
        onSuccess: () => {
          toast.success(tr("materiel.statut_mis_a_jour", "Statut mis à jour"), `Mission ${mission.reference}`);
          onClose();
        },
        onError: (err) => {
          if (err instanceof ApiError && err.fields) {
            setFields(err.fields);
          } else {
            setGenericError(getErrorMessage(err));
          }
        },
      },
    );
  };

  const statusOptions = allowedNext.map((s) => ({
    value: s,
    label: STATUT_MISSION[s]?.label ?? s,
  }));

  const pending = updateStatus.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!pending}
      title={tr("materiel.changer_le_statut_de_la_mission", "Changer le statut de la mission")}
      description={tr("materiel.mission_x_x", { reference: mission.reference, titre: mission.titre }, "Mission [{reference}] {titre}")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {tr("materiel.annuler", "Annuler")}</Button>
          <Button
            type="submit"
            form={FORM_ID}
            loading={pending}
            disabled={allowedNext.length === 0}
          >
            {tr("materiel.valider_le_changement", "Valider le changement")}</Button>
        </>
      }
    >
      {allowedNext.length === 0 ? (
        <p className="text-sm text-fg-muted">
          {tr("materiel.cette_mission_est_dans_un_etat", "Cette mission est dans un état terminal (")}<strong>{STATUT_MISSION[mission.statut]?.label}</strong>{tr("materiel.son_statut_ne_peut_plus_etre_modifie", "). Son statut ne peut plus être modifié.")}</p>
      ) : (
        <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-4">
          {genericError && (
            <div className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger-fg" role="alert">
              {genericError}
            </div>
          )}

          <div className="rounded-lg border border-border bg-surface-2 p-3 text-sm">
            <span className="text-fg-subtle">{tr("materiel.statut_actuel", "Statut actuel :")}{" "}</span>
            <span className="font-semibold text-fg">
              {STATUT_MISSION[mission.statut]?.label}
            </span>
          </div>

          <Field label={tr("materiel.nouveau_statut", "Nouveau statut")} required error={fields.statut?.[0]}>
            <Select
              value={statut}
              onChange={(e) => setStatut(e.target.value as MissionStatut)}
              options={statusOptions}
            />
          </Field>

          {(statut === "captation_terminee" || statut === "post_production" || statut === "livree") && (
            <Field
              label={tr("materiel.compte_rendu", "Compte rendu")}
              error={fields.compte_rendu?.[0]}
              hint={tr("materiel.bilan_de_la_prestation_retour_sur_le", "Bilan de la prestation, retour sur le déroulement...")}
            >
              <Textarea
                value={compteRendu}
                onChange={(e) => setCompteRendu(e.target.value)}
                placeholder={tr("materiel.ex_captation_effectuee_sans_encombre", "Ex : Captation effectuée sans encombre, 450 photos et 12 rushs vidéo livrés...")}
                rows={3}
              />
            </Field>
          )}

          <Field
            label={tr("materiel.incidents_ou_remarques_eventuelles", "Incidents ou remarques éventuelles")}
            error={fields.incidents?.[0]}
            hint={tr("materiel.dysfonctionnement_materiel_retard", "Dysfonctionnement matériel, retard, intempéries...")}
          >
            <Textarea
              value={incidents}
              onChange={(e) => setIncidents(e.target.value)}
              placeholder={tr("materiel.ex_batterie_2_dechargee_prematurement", "Ex : Batterie 2 déchargée prématurément, accès restreint sur site B...")}
              rows={2}
            />
          </Field>
        </form>
      )}
    </Modal>
  );
}
