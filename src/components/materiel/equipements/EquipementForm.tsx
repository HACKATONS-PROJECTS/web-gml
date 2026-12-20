"use client";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2, Undo2 } from "lucide-react";
import { Button, Card, Field, Input, Select, Textarea, useToast } from "@/components/materiel/ui";
import { ApiError, getErrorMessage, type Equipement, type EquipementEtat, type EquipementInput } from "@/lib/materiel/api";
import { useCategories, useCreateEquipement, usePermissions, useSites, useUpdateEquipement } from "@/lib/materiel/queries";
import { options } from "@/lib/materiel/status";
import { tr } from "@/lib/i18n-core";

const MAX_PHOTO = 5 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

type Values = {
  nom: string;
  reference: string;
  description: string;
  numero_serie: string;
  marque: string;
  modele: string;
  categorie: string;
  site: string;
  etat: EquipementEtat;
  notes: string;
  date_acquisition: string;
  valeur_achat: string;
  date_derniere_maintenance: string;
  prochaine_maintenance: string;
};

const fromEquipement = (e?: Equipement): Values => ({
  nom: e?.nom ?? "",
  reference: e?.reference ?? "",
  description: e?.description ?? "",
  numero_serie: e?.numero_serie ?? "",
  marque: e?.marque ?? "",
  modele: e?.modele ?? "",
  categorie: e?.categorie ?? "",
  site: e?.site ?? "",
  etat: e?.etat ?? "disponible",
  notes: e?.notes ?? "",
  date_acquisition: e?.date_acquisition ?? "",
  // "125000.00" → "125000"
  valeur_achat: e?.valeur_achat ? String(Number(e.valeur_achat)) : "",
  date_derniere_maintenance: e?.date_derniere_maintenance ?? "",
  prochaine_maintenance: e?.prochaine_maintenance ?? "",
});

/**
 * Création (sans `equipement`) ou modification d'un équipement.
 * `photo` : undefined = inchangée, File = nouvelle, null = supprimée.
 */
export function EquipementForm({ equipement }: { equipement?: Equipement }) {
  const router = useRouter();
  const toast = useToast();
  const { can } = usePermissions();
  const canSites = can("organization.view");
  const editing = !!equipement;

  const cats = useCategories();
  const sites = useSites({ enabled: canSites });
  const create = useCreateEquipement();
  const update = useUpdateEquipement();
  const mutation = editing ? update : create;

  const [v, setV] = useState<Values>(() => fromEquipement(equipement));
  const [photo, setPhoto] = useState<File | null | undefined>(undefined);
  const [preview, setPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [clientErrors, setClientErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const apiErr = mutation.error instanceof ApiError ? mutation.error.fields : undefined;
  const err = (k: keyof Values) => clientErrors[k] ?? apiErr?.[k];
  const photoErr = photoError ?? apiErr?.photo?.join(" ");

  const set = <K extends keyof Values>(k: K) => (e: { target: { value: string } }) => {
    setV((s) => ({ ...s, [k]: e.target.value as Values[K] }));
    if (clientErrors[k]) setClientErrors((c) => ({ ...c, [k]: undefined }));
  };

  const currentPhoto = equipement?.photo_url ?? null;
  const shownPhoto = photo === undefined ? currentPhoto : preview;

  const onPick = (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setPhotoError(tr("materiel.le_fichier_doit_etre_une_image", "Le fichier doit être une image."));
    if (file.size > MAX_PHOTO) return setPhotoError(tr("materiel.la_photo_ne_doit_pas_depasser_5_mo", "La photo ne doit pas dépasser 5 Mo."));
    setPhotoError(null);
    setPhoto(file);
    const reader = new FileReader();
    reader.onload = () => setPreview(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(file);
  };
  const removePhoto = () => {
    setPhotoError(null);
    setPreview(null);
    setPhoto(currentPhoto ? null : undefined);
  };
  const restorePhoto = () => {
    setPhotoError(null);
    setPreview(null);
    setPhoto(undefined);
  };

  const validate = () => {
    const e: Partial<Record<keyof Values, string>> = {};
    if (!v.nom.trim()) e.nom = tr("materiel.le_nom_est_obligatoire", "Le nom est obligatoire.");
    // La référence n'est générée qu'à la création : en modification elle doit rester renseignée.
    if (editing && !v.reference.trim()) e.reference = tr("materiel.la_reference_est_obligatoire", "La référence est obligatoire.");
    if (canSites && !v.site) e.site = tr("materiel.choisissez_le_site_de_rattachement", "Choisissez le site de rattachement.");
    if (v.valeur_achat && !(Number(v.valeur_achat) >= 0)) e.valeur_achat = tr("materiel.montant_invalide", "Montant invalide.");
    setClientErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    const body: EquipementInput = {
      nom: v.nom.trim(),
      reference: v.reference.trim(),
      description: v.description,
      numero_serie: v.numero_serie.trim(),
      marque: v.marque.trim(),
      modele: v.modele.trim(),
      categorie: v.categorie || null,
      etat: v.etat,
      notes: v.notes,
      date_acquisition: v.date_acquisition || null,
      valeur_achat: v.valeur_achat === "" ? null : v.valeur_achat,
      date_derniere_maintenance: v.date_derniere_maintenance || null,
      prochaine_maintenance: v.prochaine_maintenance || null,
    };
    // Sans la permission sites, on ne peut pas choisir : on conserve le site actuel (édition).
    if (canSites) body.site = v.site || null;
    else if (equipement?.site) body.site = equipement.site;
    if (photo !== undefined) body.photo = photo;

    const opts = {
      onSuccess: (saved: Equipement) => {
        toast.success(editing ? tr("materiel.equipement_mis_a_jour", "Équipement mis à jour") : tr("materiel.equipement_cree", "Équipement créé"), saved.reference ? tr("materiel.reference_x", { reference: saved.reference }, "Référence {reference}") : undefined);
        if (!editing) {
          // La route est conservée (<Activity>) : on vide le formulaire pour la prochaine création.
          setV(fromEquipement());
          setPhoto(undefined);
          setPreview(null);
          create.reset();
        }
        router.push(`/materiel/equipements/${saved.id_equipement}`);
      },
      onError: (e: unknown) => toast.error(editing ? tr("materiel.echec_de_la_mise_a_jour", "Échec de la mise à jour") : tr("materiel.echec_de_la_creation", "Échec de la création"), getErrorMessage(e)),
    };
    if (editing) update.mutate({ id: equipement.id_equipement, ...body }, opts);
    else create.mutate(body, opts);
  };

  const cancelHref = editing ? `/materiel/equipements/${equipement.id_equipement}` : "/materiel/equipements";

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <Card title={tr("materiel.identification", "Identification")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tr("materiel.nom", "Nom")} required error={err("nom")} className="sm:col-span-2">
              <Input value={v.nom} onChange={set("nom")} maxLength={150} autoComplete="off" placeholder={tr("materiel.ex_camera_sony_fx6", "Ex. Caméra Sony FX6")} />
            </Field>
            <Field label={tr("materiel.reference", "Référence")} required={editing} error={err("reference")} hint={editing ? undefined : tr("materiel.laisser_vide_pour_generer_eq_aamm", "Laisser vide pour générer « EQ-aamm-XXXXXX ».")}>
              <Input value={v.reference} onChange={set("reference")} maxLength={100} autoComplete="off" placeholder={editing ? undefined : tr("materiel.generee_automatiquement", "Générée automatiquement")} />
            </Field>
            <Field label={tr("materiel.n_de_serie", "N° de série")} error={err("numero_serie")}>
              <Input value={v.numero_serie} onChange={set("numero_serie")} maxLength={100} autoComplete="off" />
            </Field>
            <Field label={tr("materiel.marque", "Marque")} error={err("marque")}>
              <Input value={v.marque} onChange={set("marque")} maxLength={100} />
            </Field>
            <Field label={tr("materiel.modele", "Modèle")} error={err("modele")}>
              <Input value={v.modele} onChange={set("modele")} maxLength={100} />
            </Field>
            <Field label={tr("materiel.description", "Description")} error={err("description")} className="sm:col-span-2">
              <Textarea value={v.description} onChange={set("description")} rows={3} />
            </Field>
          </div>
        </Card>

        <Card title={tr("materiel.classement_et_etat", "Classement et état")}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={tr("materiel.categorie", "Catégorie")} error={err("categorie")}>
              <Select
                value={v.categorie}
                onChange={set("categorie")}
                placeholder={cats.isPending ? tr("materiel.chargement", "Chargement…") : tr("materiel.sans_categorie", "Sans catégorie")}
                options={(cats.data ?? []).map((c) => ({ value: c.id_categorie, label: c.est_active ? c.nom : `${c.nom} (inactive)` }))}
              />
            </Field>
            {canSites ? (
              <Field label={tr("materiel.site", "Site")} required error={err("site")}>
                <Select
                  value={v.site}
                  onChange={set("site")}
                  placeholder={sites.isPending ? tr("materiel.chargement", "Chargement…") : tr("materiel.choisir_un_site", "Choisir un site")}
                  options={(sites.data ?? []).map((s) => ({ value: s.id_site, label: s.nom }))}
                />
              </Field>
            ) : (
              <Field label={tr("materiel.site", "Site")} error={err("site")} hint={tr("materiel.permission_organization_view_requise", "Permission « organization.view » requise pour changer de site.")}>
                <Input value={equipement?.site_nom ?? "—"} disabled readOnly />
              </Field>
            )}
            <Field label={tr("materiel.etat", "État")} error={err("etat")}>
              <Select value={v.etat} onChange={set("etat")} options={options("equipement")} />
            </Field>
          </div>
        </Card>

        <Card title={tr("materiel.acquisition_et_maintenance", "Acquisition et maintenance")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tr("materiel.date_d_acquisition", "Date d’acquisition")} error={err("date_acquisition")}>
              <Input type="date" value={v.date_acquisition} onChange={set("date_acquisition")} />
            </Field>
            <Field label={tr("materiel.valeur_d_achat_fcfa", "Valeur d’achat (FCFA)")} error={err("valeur_achat")}>
              <Input type="number" inputMode="numeric" min={0} step={1} value={v.valeur_achat} onChange={set("valeur_achat")} placeholder="0" />
            </Field>
            <Field label={tr("materiel.derniere_maintenance", "Dernière maintenance")} error={err("date_derniere_maintenance")}>
              <Input type="date" value={v.date_derniere_maintenance} onChange={set("date_derniere_maintenance")} />
            </Field>
            <Field label={tr("materiel.prochaine_maintenance", "Prochaine maintenance")} error={err("prochaine_maintenance")}>
              <Input type="date" value={v.prochaine_maintenance} onChange={set("prochaine_maintenance")} />
            </Field>
            <Field label={tr("materiel.notes", "Notes")} error={err("notes")} className="sm:col-span-2">
              <Textarea value={v.notes} onChange={set("notes")} rows={3} />
            </Field>
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <Card title={tr("materiel.photo", "Photo")} description={tr("materiel.jpeg_png_ou_webp_5_mo_maximum", "JPEG, PNG ou WebP, 5 Mo maximum.")}>
          <div className="space-y-3">
            <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-dashed border-border-strong bg-surface-2">
              {shownPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element -- aperçu local (data URL) ou média Django
                <img src={shownPhoto} alt={tr("materiel.apercu_de_la_photo", "Aperçu de la photo")} className="h-full w-full object-cover" />
              ) : (
                <span className="flex flex-col items-center gap-2 text-sm text-fg-subtle">
                  <ImagePlus size={28} aria-hidden />
                  {photo === null ? tr("materiel.photo_supprimee_a_l_enregistrement", "Photo supprimée à l’enregistrement") : tr("materiel.aucune_photo", "Aucune photo")}
                </span>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              id="equipement-photo"
              aria-describedby={photoErr ? "equipement-photo-error" : undefined}
              onChange={(e) => onPick(e.target.files?.[0])}
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" icon={<ImagePlus size={14} aria-hidden />} onClick={() => fileRef.current?.click()}>
                {shownPhoto ? "Remplacer" : tr("materiel.choisir_une_photo", "Choisir une photo")}
              </Button>
              {shownPhoto && (
                <Button variant="ghost" size="sm" icon={<Trash2 size={14} aria-hidden />} onClick={removePhoto}>
                  {tr("materiel.supprimer", "Supprimer")}</Button>
              )}
              {photo !== undefined && currentPhoto && (
                <Button variant="ghost" size="sm" icon={<Undo2 size={14} aria-hidden />} onClick={restorePhoto}>
                  {tr("materiel.annuler", "Annuler")}</Button>
              )}
            </div>
            {photo instanceof File && <p className="truncate text-xs text-fg-subtle">{tr("materiel.x_x_mo", { name: photo.name, toFixed: (photo.size / 1024 / 1024).toFixed(1) }, "{name} · {toFixed} Mo")}</p>}
            {photoErr && (
              <p id="equipement-photo-error" role="alert" className="text-xs text-danger">{photoErr}</p>
            )}
          </div>
        </Card>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end lg:flex-col-reverse lg:items-stretch">
          <Button variant="secondary" onClick={() => router.push(cancelHref)} disabled={mutation.isPending}>
            {tr("materiel.annuler", "Annuler")}</Button>
          <Button type="submit" loading={mutation.isPending}>
            {editing ? tr("materiel.enregistrer_les_modifications", "Enregistrer les modifications") : tr("materiel.creer_l_equipement", "Créer l’équipement")}
          </Button>
        </div>
      </div>
    </form>
  );
}
