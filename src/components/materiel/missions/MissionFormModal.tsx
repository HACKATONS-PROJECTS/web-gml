"use client";
import { useState, type FormEvent } from "react";
import { Button, Field, Input, Modal, Select, Textarea, useToast } from "@/components/materiel/ui";
import {
  ApiError,
  getErrorMessage,
  type MissionDetail,
  type MissionInput,
  type TypePrestationChoice,
} from "@/lib/materiel/api";
import {
  useClients,
  useCreateMission,
  useDepartements,
  usePermissions,
  useSites,
  useUpdateMission,
  useUsers,
} from "@/lib/materiel/queries";
import { options } from "@/lib/materiel/status";
import { tr } from "@/lib/i18n-core";

type Props = {
  open: boolean;
  onClose: () => void;
  /** null = création */
  mission: MissionDetail | null;
};

const FORM_ID = "mission-form";

function toInputDate(iso?: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return "";
  }
}

export function MissionFormModal({ open, onClose, mission }: Props) {
  const create = useCreateMission();
  const update = useUpdateMission();
  const pending = create.isPending || update.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!pending}
      title={mission ? tr("materiel.modifier_la_mission", "Modifier la mission") : tr("materiel.nouvelle_mission", "Nouvelle mission")}
      description={
        mission
          ? `[${mission.reference}] ${mission.titre}`
          : tr("materiel.planifiez_une_nouvelle_mission_de", "Planifiez une nouvelle mission de captation ou d'intervention.")
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {tr("materiel.annuler", "Annuler")}</Button>
          <Button type="submit" form={FORM_ID} loading={pending}>
            {mission ? tr("materiel.enregistrer_les_modifications", "Enregistrer les modifications") : tr("materiel.creer_la_mission", "Créer la mission")}
          </Button>
        </>
      }
    >
      {open && (
        <MissionForm
          key={mission?.id_mission ?? "new"}
          mission={mission}
          onDone={onClose}
          create={create}
          update={update}
        />
      )}
    </Modal>
  );
}

function MissionForm({
  mission,
  onDone,
  create,
  update,
}: {
  mission: MissionDetail | null;
  onDone: () => void;
  create: ReturnType<typeof useCreateMission>;
  update: ReturnType<typeof useUpdateMission>;
}) {
  const toast = useToast();
  const { can } = usePermissions();

  const sitesQuery = useSites();
  const clientsQuery = useClients();
  const usersQuery = useUsers({ enabled: can("users.view") });

  const [titre, setTitre] = useState(mission?.titre ?? "");
  const [reference, setReference] = useState(mission?.reference ?? "");
  const [typePrestation, setTypePrestation] = useState<TypePrestationChoice>(
    (mission?.type_prestation as TypePrestationChoice) || "photo",
  );
  const [site, setSite] = useState(mission?.site ?? "");
  const [departement, setDepartement] = useState(mission?.departement ?? "");
  const [client, setClient] = useState(mission?.client ?? "");
  const [responsable, setResponsable] = useState(
    mission?.responsable ? String(mission.responsable) : "",
  );

  const [adresse, setAdresse] = useState(mission?.adresse ?? "");
  const [indicationsAcces, setIndicationsAcces] = useState(mission?.indications_acces ?? "");
  const [lat, setLat] = useState(mission?.localisation?.latitude ?? "");
  const [lng, setLng] = useState(mission?.localisation?.longitude ?? "");

  const [dateDepart, setDateDepart] = useState(toInputDate(mission?.date_depart));
  const [dateInstallation, setDateInstallation] = useState(toInputDate(mission?.date_installation));
  const [dateDebut, setDateDebut] = useState(toInputDate(mission?.date_debut));
  const [dateFin, setDateFin] = useState(toInputDate(mission?.date_fin));

  const [consignes, setConsignes] = useState(mission?.consignes ?? "");
  const [livrables, setLivrables] = useState(mission?.livrables_attendus ?? "");

  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [genericError, setGenericError] = useState<string | null>(null);

  const deptQuery = useDepartements(site ? { site } : undefined);

  const siteOptions = [
    { value: "", label: tr("materiel.aucun_site_rattache", "Aucun site rattaché") },
    ...(sitesQuery.data ?? []).map((s) => ({
      value: s.id_site,
      label: s.est_siege ? tr("materiel.x_siege", { nom: s.nom }, "{nom} (siège)") : s.nom,
    })),
  ];

  const deptOptions = [
    { value: "", label: tr("materiel.aucun_departement", "Aucun département") },
    ...(deptQuery.data ?? []).map((d) => ({
      value: d.id_departement,
      label: d.nom,
    })),
  ];

  const clientOptions = [
    { value: "", label: tr("materiel.aucun_client_rattache", "Aucun client rattaché") },
    ...(clientsQuery.data ?? []).map((c) => ({
      value: c.id_client,
      label: c.entreprise ? `${c.nom} (${c.entreprise})` : c.nom,
    })),
  ];

  const userOptions = [
    { value: "", label: tr("materiel.aucun_responsable_designe", "Aucun responsable désigné") },
    ...(usersQuery.data ?? []).map((u) => ({
      value: String(u.id_utilisateur),
      label: `${u.prenom} ${u.nom}`,
    })),
  ];

  const prestationOptions = options("prestation");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setGenericError(null);
    setFields({});

    const trimmedTitre = titre.trim();
    if (!trimmedTitre) {
      setFields({ titre: [tr("materiel.l_intitule_de_la_mission_est", "L'intitulé de la mission est obligatoire.")] });
      return;
    }

    const trimmedLat = lat.trim();
    const trimmedLng = lng.trim();

    if (!adresse.trim() && !(trimmedLat && trimmedLng)) {
      setFields({ adresse: [tr("materiel.une_adresse_precise_ou_des", "Une adresse précise ou des coordonnées GPS sont obligatoires.")] });
      return;
    }

    const payload: MissionInput = {
      titre: trimmedTitre,
      reference: reference.trim() || undefined,
      type_prestation: typePrestation,
      site: site || null,
      departement: departement || null,
      client: client || null,
      responsable: responsable || null,
      adresse: adresse.trim(),
      indications_acces: indicationsAcces.trim(),
      latitude: trimmedLat || null,
      longitude: trimmedLng || null,
      date_depart: dateDepart ? new Date(dateDepart).toISOString() : null,
      date_installation: dateInstallation ? new Date(dateInstallation).toISOString() : null,
      date_debut: dateDebut ? new Date(dateDebut).toISOString() : null,
      date_fin: dateFin ? new Date(dateFin).toISOString() : null,
      consignes: consignes.trim(),
      livrables_attendus: livrables.trim(),
    };

    if (mission) {
      update.mutate(
        { id: mission.id_mission, data: payload },
        {
          onSuccess: (updated) => {
            toast.success(tr("materiel.mission_modifiee", "Mission modifiée"), updated.reference);
            onDone();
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
    } else {
      create.mutate(payload, {
        onSuccess: (created) => {
          toast.success(tr("materiel.mission_creee", "Mission créée"), created.reference);
          onDone();
        },
        onError: (err) => {
          if (err instanceof ApiError && err.fields) {
            setFields(err.fields);
          } else {
            setGenericError(getErrorMessage(err));
          }
        },
      });
    }
  };

  return (
    <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-4">
      {genericError && (
        <div className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger-fg" role="alert">
          {genericError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Field label={tr("materiel.intitule_de_la_mission", "Intitulé de la mission")} required error={fields.titre?.[0]}>
            <Input
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder={tr("materiel.ex_tournage_spot_publicitaire_coca", "Ex : Tournage spot publicitaire Coca-Cola")}
              autoFocus
            />
          </Field>
        </div>

        <Field label={tr("materiel.type_de_prestation", "Type de prestation")} required error={fields.type_prestation?.[0]}>
          <Select
            value={typePrestation}
            onChange={(e) => setTypePrestation(e.target.value as TypePrestationChoice)}
            options={prestationOptions}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr("materiel.reference_unique_optionnel", "Référence unique (optionnel)")} error={fields.reference?.[0]} hint={tr("materiel.generee_automatiquement_si_laissee", "Générée automatiquement si laissée vide (MIS-YYYY-XXX)")}>
          <Input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder={tr("materiel.ex_mis_2026_042", "Ex : MIS-2026-042")}
          />
        </Field>

        <Field label={tr("materiel.responsable_de_mission", "Responsable de mission")} error={fields.responsable?.[0]}>
          <Select
            value={responsable}
            onChange={(e) => setResponsable(e.target.value)}
            options={userOptions}
            disabled={usersQuery.isPending}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={tr("materiel.client", "Client")} error={fields.client?.[0]}>
          <Select
            value={client}
            onChange={(e) => setClient(e.target.value)}
            options={clientOptions}
            disabled={clientsQuery.isPending}
          />
        </Field>

        <Field label={tr("materiel.site_de_rattachement", "Site de rattachement")} error={fields.site?.[0]}>
          <Select
            value={site}
            onChange={(e) => {
              setSite(e.target.value);
              setDepartement("");
            }}
            options={siteOptions}
            disabled={sitesQuery.isPending}
          />
        </Field>

        <Field label={tr("materiel.departement", "Département")} error={fields.departement?.[0]}>
          <Select
            value={departement}
            onChange={(e) => setDepartement(e.target.value)}
            options={deptOptions}
            disabled={deptQuery.isPending}
          />
        </Field>
      </div>

      <div className="rounded-lg border border-border bg-surface-2/60 p-3 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
          {tr("materiel.planning_et_horaires_d_apos", "Planning et horaires d’intervention")}</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={tr("materiel.heure_de_depart", "Heure de départ")} error={fields.date_depart?.[0]}>
            <Input
              type="datetime-local"
              value={dateDepart}
              onChange={(e) => setDateDepart(e.target.value)}
            />
          </Field>
          <Field label={tr("materiel.installation", "Installation")} error={fields.date_installation?.[0]}>
            <Input
              type="datetime-local"
              value={dateInstallation}
              onChange={(e) => setDateInstallation(e.target.value)}
            />
          </Field>
          <Field label={tr("materiel.debut_couverture", "Début couverture")} error={fields.date_debut?.[0]}>
            <Input
              type="datetime-local"
              value={dateDebut}
              onChange={(e) => setDateDebut(e.target.value)}
            />
          </Field>
          <Field label={tr("materiel.fin_prevue", "Fin prévue")} error={fields.date_fin?.[0]}>
            <Input
              type="datetime-local"
              value={dateFin}
              onChange={(e) => setDateFin(e.target.value)}
            />
          </Field>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-surface-2/60 p-3 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
          {tr("materiel.lieu_et_localisation", "Lieu et localisation")}</p>

        <Field label={tr("materiel.adresse_precise_de_l_intervention", "Adresse précise de l'intervention")} error={fields.adresse?.[0]} required={!lat || !lng}>
          <Input
            value={adresse}
            onChange={(e) => setAdresse(e.target.value)}
            placeholder={tr("materiel.rue_quartier_salle_ville", "Rue, quartier, salle, ville...")}
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={tr("materiel.latitude_gps", "Latitude GPS")} error={fields.latitude?.[0]} hint={tr("materiel.ex_5_359952", "Ex : 5.359952")}>
            <Input
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder={tr("materiel.ex_5_359952", "Ex : 5.359952")}
            />
          </Field>
          <Field label={tr("materiel.longitude_gps", "Longitude GPS")} error={fields.longitude?.[0]} hint={tr("materiel.ex_4_008256", "Ex : -4.008256")}>
            <Input
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder={tr("materiel.ex_4_008256", "Ex : -4.008256")}
            />
          </Field>
          <Field label={tr("materiel.indications_d_acces_parking", "Indications d'accès / Parking")} error={fields.indications_acces?.[0]}>
            <Input
              value={indicationsAcces}
              onChange={(e) => setIndicationsAcces(e.target.value)}
              placeholder={tr("materiel.ex_parking_souterrain_2", "Ex : Parking souterrain -2")}
            />
          </Field>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr("materiel.consignes_techniques_et_brief", "Consignes techniques et brief")} error={fields.consignes?.[0]}>
          <Textarea
            value={consignes}
            onChange={(e) => setConsignes(e.target.value)}
            placeholder={tr("materiel.eclairage_requis_cadrage_particulier", "Éclairage requis, cadrage particulier, dress-code...")}
            rows={2}
          />
        </Field>

        <Field label={tr("materiel.livrables_attendus_et_delais", "Livrables attendus et délais")} error={fields.livrables_attendus?.[0]}>
          <Textarea
            value={livrables}
            onChange={(e) => setLivrables(e.target.value)}
            placeholder={tr("materiel.ex_50_photos_retouchees_sous_48h", "Ex : 50 photos retouchées sous 48h, teaser vidéo 30s...")}
            rows={2}
          />
        </Field>
      </div>
    </form>
  );
}
