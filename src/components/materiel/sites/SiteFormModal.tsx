"use client";
import { useState, type FormEvent } from "react";
import { Button, Field, Input, Modal, Select, Textarea, useToast } from "@/components/materiel/ui";
import { ApiError, getErrorMessage, type Site, type SiteInput, type TypeSiteChoice } from "@/lib/materiel/api";
import { options } from "@/lib/materiel/status";
import { useCreateSite, useUpdateSite } from "@/lib/materiel/queries";
import { tr } from "@/lib/i18n-core";

type Props = {
  open: boolean;
  onClose: () => void;
  /** null = création. */
  site: Site | null;
};

const FORM_ID = "site-form";

export function SiteFormModal({ open, onClose, site }: Props) {
  const create = useCreateSite();
  const update = useUpdateSite();
  const pending = create.isPending || update.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!pending}
      title={site ? tr("materiel.modifier_le_site", "Modifier le site") : tr("materiel.nouveau_site", "Nouveau site")}
      description={site ? site.nom : tr("materiel.renseignez_les_details_du_site_d", "Renseignez les détails du site d'intervention ou de rattachement.")}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {tr("materiel.annuler", "Annuler")}</Button>
          <Button type="submit" form={FORM_ID} loading={pending}>
            {site ? tr("materiel.enregistrer_les_modifications", "Enregistrer les modifications") : tr("materiel.creer_le_site", "Créer le site")}
          </Button>
        </>
      }
    >
      {open && (
        <SiteForm
          key={site?.id_site ?? "new"}
          site={site}
          onDone={onClose}
          create={create}
          update={update}
        />
      )}
    </Modal>
  );
}

function SiteForm({
  site,
  onDone,
  create,
  update,
}: {
  site: Site | null;
  onDone: () => void;
  create: ReturnType<typeof useCreateSite>;
  update: ReturnType<typeof useUpdateSite>;
}) {
  const toast = useToast();

  const [nom, setNom] = useState(site?.nom ?? "");
  const [typeSite, setTypeSite] = useState<TypeSiteChoice>((site?.type_site as TypeSiteChoice) || "agence");
  const [estSiege, setEstSiege] = useState(site?.est_siege ?? false);
  const [role, setRole] = useState(site?.role ?? "");
  const [adresse, setAdresse] = useState(site?.adresse ?? "");
  const [horaires, setHoraires] = useState(site?.horaires_ouverture ?? "");
  const [description, setDescription] = useState(site?.description ?? "");
  const [lat, setLat] = useState(site?.localisation?.latitude ?? "");
  const [lng, setLng] = useState(site?.localisation?.longitude ?? "");

  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [genericError, setGenericError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setGenericError(null);
    setFields({});

    const trimmedNom = nom.trim();
    if (!trimmedNom) {
      setFields({ nom: [tr("materiel.le_nom_du_site_est_obligatoire", "Le nom du site est obligatoire.")] });
      return;
    }

    const trimmedLat = lat.trim();
    const trimmedLng = lng.trim();
    if (Boolean(trimmedLat) !== Boolean(trimmedLng)) {
      const msg = [tr("materiel.renseignez_la_latitude_et_la", "Renseignez la latitude et la longitude, ou aucune des deux.")];
      setFields(trimmedLat ? { longitude: msg } : { latitude: msg });
      return;
    }

    const payload: SiteInput = {
      nom: trimmedNom,
      type_site: typeSite,
      est_siege: estSiege,
      role: role.trim(),
      adresse: adresse.trim(),
      horaires_ouverture: horaires.trim(),
      description: description.trim(),
      // Localisation optionnelle : `null` = aucune coordonnée (en modification, efface celles du site).
      localisation: trimmedLat && trimmedLng ? { latitude: trimmedLat, longitude: trimmedLng } : null,
    };

    if (site) {
      update.mutate(
        { id: site.id_site, data: payload },
        {
          onSuccess: (updated) => {
            toast.success(tr("materiel.site_mis_a_jour", "Site mis à jour"), updated.nom);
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
          toast.success(tr("materiel.site_cree_avec_succes", "Site créé avec succès"), created.nom);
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

  const typeOptions = options("typeSite");

  return (
    <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-4">
      {genericError && (
        <div className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger-fg" role="alert">
          {genericError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr("materiel.nom_du_site", "Nom du site")} required error={fields.nom?.[0]}>
          <Input
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            placeholder={tr("materiel.ex_studio_plateau_agence_nord", "Ex : Studio Plateau, Agence Nord...")}
            autoFocus
          />
        </Field>

        <Field label={tr("materiel.type_de_site", "Type de site")} required error={fields.type_site?.[0]}>
          <Select
            value={typeSite}
            onChange={(e) => setTypeSite(e.target.value as TypeSiteChoice)}
            options={typeOptions}
          />
        </Field>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-2 p-3">
        <input
          id="est_siege"
          type="checkbox"
          checked={estSiege}
          onChange={(e) => setEstSiege(e.target.checked)}
          className="size-4 rounded border-border text-accent-fg focus:ring-accent-fg"
        />
        <label htmlFor="est_siege" className="cursor-pointer text-sm font-medium text-fg select-none">
          {tr("materiel.ce_site_est_le_siege_principal_de_l", "Ce site est le siège principal de l’entreprise")}</label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr("materiel.role_fonction", "Rôle / Fonction")} error={fields.role?.[0]} hint={tr("materiel.ex_siege_administratif_centre_de", "Ex : Siège administratif, Centre de tournage")}>
          <Input
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder={tr("materiel.ex_centre_logistique_principal", "Ex : Centre logistique principal")}
          />
        </Field>

        <Field label={tr("materiel.horaires_d_ouverture", "Horaires d'ouverture")} error={fields.horaires_ouverture?.[0]}>
          <Input
            value={horaires}
            onChange={(e) => setHoraires(e.target.value)}
            placeholder={tr("materiel.ex_lun_ven_08h00_18h00", "Ex : Lun-Ven 08h00 - 18h00")}
          />
        </Field>
      </div>

      <Field label={tr("materiel.adresse_complete", "Adresse complète")} error={fields.adresse?.[0]}>
        <Textarea
          value={adresse}
          onChange={(e) => setAdresse(e.target.value)}
          placeholder={tr("materiel.rue_quartier_ville_repere", "Rue, quartier, ville, repère...")}
          rows={2}
        />
      </Field>

      <Field label={tr("materiel.description", "Description")} error={fields.description?.[0]}>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={tr("materiel.informations_complementaires_sur_le", "Informations complémentaires sur le site...")}
          rows={2}
        />
      </Field>

      <div className="rounded-lg border border-border bg-surface-2/60 p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
          {tr("materiel.coordonnees_gps_optionnel", "Coordonnées GPS (Optionnel)")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={tr("materiel.latitude", "Latitude")} error={fields.latitude?.[0]} hint={tr("materiel.ex_5_359952", "Ex : 5.359952")}>
            <Input
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder={tr("materiel.ex_5_359952", "Ex : 5.359952")}
            />
          </Field>
          <Field label={tr("materiel.longitude", "Longitude")} error={fields.longitude?.[0]} hint={tr("materiel.ex_4_008256", "Ex : -4.008256")}>
            <Input
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder={tr("materiel.ex_4_008256", "Ex : -4.008256")}
            />
          </Field>
        </div>
      </div>
    </form>
  );
}
