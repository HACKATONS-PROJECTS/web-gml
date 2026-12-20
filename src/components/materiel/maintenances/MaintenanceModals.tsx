"use client";
import { useId, useState, type FormEvent } from "react";
import { Info } from "lucide-react";
import { Button, Field, Input, Modal, Textarea, useToast } from "@/components/materiel/ui";
import { getErrorMessage, type Maintenance } from "@/lib/materiel/api";
import { useCompleteMaintenance, useUpdateMaintenance } from "@/lib/materiel/queries";
import { fieldErrors, fromCout, generalError, toCout } from "./shared";
import { tr } from "@/lib/i18n-core";

type Props = { m: Maintenance; open: boolean; onClose: () => void };

// Le contenu est remonté à chaque ouverture (key) pour repartir des valeurs actuelles de la maintenance.
export const CompleteMaintenanceModal = (p: Props) => <CompleteInner key={String(p.open)} {...p} />;
export const EditMaintenanceModal = (p: Props) => <EditInner key={String(p.open)} {...p} />;

/** Saisie des actions / coût / prestataire (PATCH), puis clôture (complete). */
function CompleteInner({ m, open, onClose }: Props) {
  const formId = useId();
  const toast = useToast();
  const update = useUpdateMaintenance();
  const complete = useCompleteMaintenance();
  const [actions, setActions] = useState(m.actions_effectuees);
  const [cout, setCout] = useState(fromCout(m.cout));
  const [prestataire, setPrestataire] = useState(m.prestataire);
  const busy = update.isPending || complete.isPending;
  const errs = fieldErrors(update.error);
  const general = generalError(update.error, ["actions_effectuees", "cout", "prestataire"]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await update.mutateAsync({ id: m.id_maintenance, actions_effectuees: actions.trim(), cout: toCout(cout), prestataire: prestataire.trim() });
    } catch (err) {
      toast.error(tr("materiel.impossible_d_enregistrer_l", "Impossible d’enregistrer l’intervention"), getErrorMessage(err));
      return;
    }
    try {
      await complete.mutateAsync(m.id_maintenance);
      toast.success(tr("materiel.maintenance_terminee", "Maintenance terminée"), tr("materiel.x_est_de_nouveau_disponible", { equipement_nom: m.equipement_nom }, "{equipement_nom} est de nouveau disponible."));
      onClose();
    } catch (err) {
      toast.error(tr("materiel.intervention_enregistree_mais_la", "Intervention enregistrée, mais la clôture a échoué"), getErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!busy}
      size="lg"
      title={tr("materiel.terminer_la_maintenance", "Terminer la maintenance")}
      description={tr("materiel.renseignez_le_bilan_de_l_intervention", { equipement_nom: m.equipement_nom }, "Renseignez le bilan de l’intervention sur {equipement_nom} avant de la clôturer.")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>{tr("materiel.annuler", "Annuler")}</Button>
          <Button type="submit" form={formId} loading={busy}>{tr("materiel.terminer_la_maintenance", "Terminer la maintenance")}</Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4">
        <Field label={tr("materiel.actions_effectuees", "Actions effectuées")} error={errs.actions_effectuees} hint={tr("materiel.pieces_changees_reglages_tests", "Pièces changées, réglages, tests réalisés…")}>
          <Textarea value={actions} onChange={(e) => setActions(e.target.value)} rows={5} autoFocus />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={tr("materiel.cout_final_fcfa", "Coût final (FCFA)")} error={errs.cout}>
            <Input type="number" inputMode="numeric" min={0} step={1} value={cout} onChange={(e) => setCout(e.target.value)} />
          </Field>
          <Field label={tr("materiel.prestataire", "Prestataire")} error={errs.prestataire}>
            <Input value={prestataire} onChange={(e) => setPrestataire(e.target.value)} maxLength={150} />
          </Field>
        </div>
        {general && <p role="alert" className="text-sm text-danger">{general}</p>}
        <p className="flex items-start gap-2 rounded-lg border border-info/40 bg-info-soft px-3 py-2 text-sm text-info">
          <Info size={16} aria-hidden className="mt-0.5 shrink-0" />
          {tr("materiel.l_equipement_redeviendra_disponible", "L’équipement redeviendra « Disponible » (sauf s’il a été mis hors service) et sa date de dernière maintenance sera mise à jour.")}</p>
      </form>
    </Modal>
  );
}

/** Édition des champs texte (et du coût) tant que la maintenance n'est pas terminée. */
function EditInner({ m, open, onClose }: Props) {
  const formId = useId();
  const toast = useToast();
  const update = useUpdateMaintenance();
  const [description, setDescription] = useState(m.description_panne);
  const [actions, setActions] = useState(m.actions_effectuees);
  const [cout, setCout] = useState(fromCout(m.cout));
  const [prestataire, setPrestataire] = useState(m.prestataire);
  const errs = fieldErrors(update.error);
  const general = generalError(update.error, ["description_panne", "actions_effectuees", "cout", "prestataire"]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    update.mutate(
      {
        id: m.id_maintenance,
        description_panne: description.trim(),
        actions_effectuees: actions.trim(),
        cout: toCout(cout),
        prestataire: prestataire.trim(),
      },
      {
        onSuccess: () => {
          toast.success(tr("materiel.maintenance_mise_a_jour", "Maintenance mise à jour"));
          onClose();
        },
        onError: (err) => toast.error(tr("materiel.impossible_d_enregistrer_les", "Impossible d’enregistrer les modifications"), getErrorMessage(err)),
      },
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!update.isPending}
      size="lg"
      title={tr("materiel.modifier_la_maintenance", "Modifier la maintenance")}
      description={m.equipement_nom}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={update.isPending}>{tr("materiel.annuler", "Annuler")}</Button>
          <Button type="submit" form={formId} loading={update.isPending}>{tr("materiel.enregistrer", "Enregistrer")}</Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4">
        <Field label={tr("materiel.description_de_la_panne_intervention", "Description de la panne / intervention")} error={errs.description_panne}>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
        </Field>
        <Field label={tr("materiel.actions_effectuees", "Actions effectuées")} error={errs.actions_effectuees}>
          <Textarea value={actions} onChange={(e) => setActions(e.target.value)} rows={4} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={m.statut === "signale" ? tr("materiel.cout_estime_fcfa", "Coût estimé (FCFA)") : tr("materiel.cout_fcfa", "Coût (FCFA)")} error={errs.cout}>
            <Input type="number" inputMode="numeric" min={0} step={1} value={cout} onChange={(e) => setCout(e.target.value)} />
          </Field>
          <Field label={tr("materiel.prestataire", "Prestataire")} error={errs.prestataire}>
            <Input value={prestataire} onChange={(e) => setPrestataire(e.target.value)} maxLength={150} />
          </Field>
        </div>
        {general && <p role="alert" className="text-sm text-danger">{general}</p>}
      </form>
    </Modal>
  );
}
