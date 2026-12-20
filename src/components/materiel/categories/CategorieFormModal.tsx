"use client";
import { useState, type FormEvent } from "react";
import { Button, Field, Input, Modal, Textarea, useToast } from "@/components/materiel/ui";
import { ApiError, getErrorMessage, type Categorie, type CategorieInput } from "@/lib/materiel/api";
import { useCreateCategorie, useUpdateCategorie } from "@/lib/materiel/queries";
import { CategorieIcon, DEFAULT_COULEUR, HEX_RE } from "./CategorieIcon";
import { tr } from "@/lib/i18n-core";

type Props = {
  open: boolean;
  onClose: () => void;
  /** null = création. */
  categorie: Categorie | null;
  /** Ordre proposé à la création (après la dernière catégorie). */
  nextOrdre?: number;
};

const FORM_ID = "categorie-form";

/** Création / modification d'une catégorie. Le formulaire est remonté à chaque ouverture (état neuf). */
export function CategorieFormModal({ open, onClose, categorie, nextOrdre = 0 }: Props) {
  const create = useCreateCategorie();
  const update = useUpdateCategorie();
  const pending = create.isPending || update.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!pending}
      title={categorie ? tr("materiel.modifier_la_categorie", "Modifier la catégorie") : tr("materiel.nouvelle_categorie", "Nouvelle catégorie")}
      description={categorie ? categorie.nom : tr("materiel.regroupez_le_materiel_par_type", "Regroupez le matériel par type (caméras, micros, drones…).")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>{tr("materiel.annuler", "Annuler")}</Button>
          <Button type="submit" form={FORM_ID} loading={pending}>{categorie ? "Enregistrer" : tr("materiel.creer_la_categorie", "Créer la catégorie")}</Button>
        </>
      }
    >
      {open && (
        <CategorieForm
          key={categorie?.id_categorie ?? "new"}
          categorie={categorie}
          nextOrdre={nextOrdre}
          onDone={onClose}
          create={create}
          update={update}
        />
      )}
    </Modal>
  );
}

function CategorieForm({ categorie, nextOrdre, onDone, create, update }: {
  categorie: Categorie | null;
  nextOrdre: number;
  onDone: () => void;
  create: ReturnType<typeof useCreateCategorie>;
  update: ReturnType<typeof useUpdateCategorie>;
}) {
  const toast = useToast();
  const [nom, setNom] = useState(categorie?.nom ?? "");
  const [description, setDescription] = useState(categorie?.description ?? "");
  const [icone, setIcone] = useState(categorie?.icone ?? "");
  const [couleur, setCouleur] = useState(categorie?.couleur || DEFAULT_COULEUR);
  const [ordre, setOrdre] = useState(String(categorie?.ordre ?? nextOrdre));
  const [active, setActive] = useState(categorie?.est_active ?? true);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  const colorValid = HEX_RE.test(couleur);
  const ordreNum = Number(ordre);
  const ordreValid = ordre.trim() !== "" && Number.isInteger(ordreNum) && ordreNum >= 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const local: Record<string, string[]> = {};
    if (!nom.trim()) local.nom = [tr("materiel.le_nom_est_obligatoire", "Le nom est obligatoire.")];
    if (!colorValid) local.couleur = [tr("materiel.format_attendu_rrggbb_ex_3498db", "Format attendu : #rrggbb (ex. #3498db).")];
    if (!ordreValid) local.ordre = [tr("materiel.entier_positif_ou_nul", "Entier positif ou nul.")];
    setErrors(local);
    if (Object.keys(local).length) return;

    const values: CategorieInput = {
      nom: nom.trim(),
      description: description.trim(),
      icone: icone.trim(),
      couleur: couleur.toLowerCase(),
      ordre: ordreNum,
      est_active: active,
    };
    const onError = (err: unknown) => {
      if (err instanceof ApiError && err.fields) setErrors(err.fields);
      toast.error(categorie ? tr("materiel.modification_impossible", "Modification impossible") : tr("materiel.creation_impossible", "Création impossible"), getErrorMessage(err));
    };
    if (categorie) {
      update.mutate({ id: categorie.id_categorie, ...values }, {
        onSuccess: () => { toast.success(tr("materiel.categorie_modifiee", "Catégorie modifiée"), values.nom); onDone(); },
        onError,
      });
    } else {
      create.mutate(values, {
        onSuccess: () => { toast.success(tr("materiel.categorie_creee", "Catégorie créée"), values.nom); onDone(); },
        onError,
      });
    }
  };

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className="space-y-4">
      {/* Aperçu */}
      <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-2 p-3">
        <CategorieIcon icone={icone} couleur={colorValid ? couleur : undefined} nom={nom || "?"} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-fg">{nom.trim() || tr("materiel.nom_de_la_categorie", "Nom de la catégorie")}</p>
          <p className="truncate text-xs text-fg-muted">{description.trim() || tr("materiel.apercu", "Aperçu")}</p>
        </div>
      </div>

      <Field label={tr("materiel.nom", "Nom")} required error={errors.nom} hint={tr("materiel.doit_etre_unique", "Doit être unique.")}>
        <Input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={100} autoFocus placeholder={tr("materiel.ex_cameras", "Ex. Caméras")} />
      </Field>

      <Field label={tr("materiel.description", "Description")} error={errors.description}>
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder={tr("materiel.facultatif", "Facultatif")} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr("materiel.icone", "Icône")} error={errors.icone} hint={tr("materiel.un_emoji_ou_un_texte_court", "Un emoji (📷, 🎤, 🚁…) ou un texte court.")}>
          <Input value={icone} onChange={(e) => setIcone(e.target.value)} maxLength={50} placeholder="📷" />
        </Field>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="categorie-couleur" className="text-sm font-medium text-fg">{tr("materiel.couleur", "Couleur")}</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label={tr("materiel.choisir_la_couleur", "Choisir la couleur")}
              value={colorValid ? couleur.toLowerCase() : DEFAULT_COULEUR}
              onChange={(e) => setCouleur(e.target.value)}
              className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-border bg-surface-2 p-1"
            />
            <Input
              id="categorie-couleur"
              value={couleur}
              onChange={(e) => setCouleur(e.target.value.trim())}
              maxLength={7}
              invalid={!!errors.couleur}
              aria-describedby={errors.couleur ? "categorie-couleur-error" : undefined}
              className="font-mono uppercase"
              placeholder="#3498DB"
            />
          </div>
          {errors.couleur && <p id="categorie-couleur-error" role="alert" className="text-xs text-danger">{errors.couleur.join(" ")}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr("materiel.ordre_d_affichage", "Ordre d’affichage")} error={errors.ordre} hint={tr("materiel.les_plus_petits_en_premier", "Les plus petits en premier.")}>
          <Input type="number" inputMode="numeric" min={0} step={1} value={ordre} onChange={(e) => setOrdre(e.target.value)} />
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-fg">{tr("materiel.statut", "Statut")}</span>
          <label className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface-2 px-3 text-sm text-fg hover:border-border-strong">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-4 accent-accent" />
            {tr("materiel.categorie_active", "Catégorie active")}</label>
          {errors.est_active && <p role="alert" className="text-xs text-danger">{errors.est_active.join(" ")}</p>}
        </div>
      </div>

      {errors.non_field_errors && <p role="alert" className="text-sm text-danger">{errors.non_field_errors.join(" ")}</p>}
    </form>
  );
}
