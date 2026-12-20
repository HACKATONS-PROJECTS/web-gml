"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { Download, FileSpreadsheet, FileText, FileType2, RotateCcw } from "lucide-react";
import { Button, Card, Field, Input, Select, Skeleton, useToast } from "@/components/materiel/ui";
import { getErrorMessage, type EquipementEtat, type InventoryFormat } from "@/lib/materiel/api";
import { cn } from "@/lib/materiel/cn";
import { fmtNumber } from "@/lib/materiel/format";
import { options } from "@/lib/materiel/status";
import { useCategories, useDownloadInventory, useEquipements, usePermissions, useSites } from "@/lib/materiel/queries";
import { useDebounced } from "@/lib/materiel/useDebounced";
import { tr } from "@/lib/i18n-core";

const FORMATS: { value: InventoryFormat; label: string; ext: string; description: string; icon: ReactNode }[] = [
  { value: "pdf", label: "PDF", ext: ".pdf", get description() { return tr("materiel.document_mis_en_page_pret_a_imprimer", "Document mis en page, prêt à imprimer."); }, icon: <FileText size={22} aria-hidden /> },
  { value: "excel", get label() { return tr("materiel.excel", "Excel"); }, ext: ".xlsx", get description() { return tr("materiel.classeur_pour_trier_filtrer_calculer", "Classeur pour trier, filtrer, calculer."); }, icon: <FileSpreadsheet size={22} aria-hidden /> },
  { value: "csv", label: "CSV", ext: ".csv", get description() { return tr("materiel.donnees_brutes_pour_import_dans_un", "Données brutes pour import dans un autre outil."); }, icon: <FileType2 size={22} aria-hidden /> },
];

export function InventoryReportForm() {
  const { can } = usePermissions();
  const canSites = can("organization.view");
  const toast = useToast();
  const download = useDownloadInventory();

  const [format, setFormat] = useState<InventoryFormat>("pdf");
  const [site, setSite] = useState("");
  const [categorie, setCategorie] = useState("");
  const [etat, setEtat] = useState<EquipementEtat | "">("");
  const [marque, setMarque] = useState("");

  const sites = useSites({ enabled: canSites });
  const categories = useCategories();

  const debouncedMarque = useDebounced(marque.trim(), 400);
  const filters = { site, categorie, etat, marque: debouncedMarque };
  const preview = useEquipements({ ...filters, page: 1 });
  const hasFilters = !!(site || categorie || etat || marque.trim());

  const reset = () => { setSite(""); setCategorie(""); setEtat(""); setMarque(""); };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    download.mutate(
      { output_format: format, site, categorie, etat, marque: marque.trim() },
      {
        onSuccess: (filename) => toast.success(tr("materiel.rapport_telecharge", "Rapport téléchargé"), filename),
        onError: (err) => toast.error(tr("materiel.telechargement_impossible", "Téléchargement impossible"), getErrorMessage(err)),
      },
    );
  };

  const fmt = FORMATS.find((f) => f.value === format)!;

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6">
        <Card title={tr("materiel.format", "Format")} description={tr("materiel.choisissez_le_type_de_fichier_a", "Choisissez le type de fichier à générer.")}>
          <fieldset>
            <legend className="sr-only">{tr("materiel.format_du_rapport", "Format du rapport")}</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {FORMATS.map((f) => {
                const checked = format === f.value;
                return (
                  <label
                    key={f.value}
                    className={cn(
                      "relative flex cursor-pointer flex-col gap-2 rounded-lg border p-4 transition-colors",
                      "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-fg",
                      checked ? "border-accent-fg bg-accent-soft" : "border-border bg-surface-2 hover:border-border-strong",
                    )}
                  >
                    <input
                      type="radio"
                      name="output_format"
                      value={f.value}
                      checked={checked}
                      onChange={() => setFormat(f.value)}
                      className="sr-only"
                    />
                    <span className={cn("flex items-center justify-between", checked ? "text-accent-fg" : "text-fg-muted")}>
                      {f.icon}
                      <span
                        aria-hidden
                        className={cn("size-4 rounded-full border-2", checked ? "border-accent-fg bg-accent-fg shadow-[inset_0_0_0_2px_var(--color-surface-2)]" : "border-border-strong")}
                      />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-fg">{f.label} <span className="font-normal text-fg-subtle">{f.ext}</span></span>
                      <span className="mt-0.5 block text-xs text-fg-muted">{f.description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </Card>

        <Card
          title={tr("materiel.filtres", "Filtres")}
          description={tr("materiel.laissez_vide_pour_inclure_tout_l", "Laissez vide pour inclure tout l’inventaire visible.")}
          actions={hasFilters && <Button size="sm" variant="ghost" icon={<RotateCcw size={14} aria-hidden />} onClick={reset}>{tr("materiel.reinitialiser", "Réinitialiser")}</Button>}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {canSites && (
              <Field label={tr("materiel.site", "Site")} error={sites.isError ? getErrorMessage(sites.error) : undefined}>
                <Select
                  value={site}
                  onChange={(e) => setSite(e.target.value)}
                  disabled={sites.isPending}
                  placeholder={sites.isPending ? tr("materiel.chargement", "Chargement…") : tr("materiel.tous_les_sites", "Tous les sites")}
                  options={(sites.data ?? []).map((s) => ({ value: s.id_site, label: s.est_siege ? tr("materiel.x_siege", { nom: s.nom }, "{nom} (siège)") : s.nom }))}
                />
              </Field>
            )}
            <Field label={tr("materiel.categorie", "Catégorie")} error={categories.isError ? getErrorMessage(categories.error) : undefined}>
              <Select
                value={categorie}
                onChange={(e) => setCategorie(e.target.value)}
                disabled={categories.isPending}
                placeholder={categories.isPending ? tr("materiel.chargement", "Chargement…") : tr("materiel.toutes_les_categories", "Toutes les catégories")}
                options={(categories.data ?? []).map((c) => ({ value: c.id_categorie, label: c.icone ? `${c.icone} ${c.nom}` : c.nom }))}
              />
            </Field>
            <Field label={tr("materiel.etat", "État")}>
              <Select value={etat} onChange={(e) => setEtat(e.target.value as EquipementEtat | "")} placeholder={tr("materiel.tous_les_etats", "Tous les états")} options={options("equipement")} />
            </Field>
            <Field label={tr("materiel.marque", "Marque")} hint={tr("materiel.correspondance_partielle_ex_sony", "Correspondance partielle (ex. « Sony »).")}>
              <Input value={marque} onChange={(e) => setMarque(e.target.value)} placeholder={tr("materiel.toutes_les_marques", "Toutes les marques")} maxLength={100} />
            </Field>
          </div>
        </Card>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <Card title={tr("materiel.resume", "Résumé")}>
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-fg-muted">{tr("materiel.format", "Format")}</dt>
              <dd className="font-medium text-fg">{fmt.label} ({fmt.ext})</dd>
            </div>
            <div className="flex items-start justify-between gap-2">
              <dt className="text-fg-muted">{tr("materiel.equipements", "Équipements")}</dt>
              <dd className="text-right" aria-live="polite">
                {preview.isPending ? (
                  <Skeleton className="h-5 w-12" />
                ) : preview.isError ? (
                  <span className="text-fg-subtle">{tr("materiel.apercu_indisponible", "Aperçu indisponible")}</span>
                ) : (
                  <span className={cn("font-semibold tabular-nums text-fg", preview.isFetching && "opacity-60")}>
                    {fmtNumber(preview.data.count)}
                  </span>
                )}
              </dd>
            </div>
          </dl>
          {debouncedMarque && (
            <p className="mt-3 text-xs text-fg-subtle">
              {tr("materiel.l_apercu_compte_la_marque_exacte_le", "L’aperçu compte la marque exacte ; le rapport inclut aussi les correspondances partielles.")}</p>
          )}
          {preview.data?.count === 0 && !preview.isFetching && (
            <p className="mt-3 text-xs text-warning">{tr("materiel.aucun_equipement_ne_correspond_le", "Aucun équipement ne correspond : le rapport sera vide.")}</p>
          )}
          <Button type="submit" size="lg" className="mt-5 w-full" loading={download.isPending} icon={<Download size={18} aria-hidden />}>
            {download.isPending ? tr("materiel.generation", "Génération…") : tr("materiel.telecharger", "Télécharger")}
          </Button>
          <p className="mt-2 text-center text-xs text-fg-subtle">{tr("materiel.la_generation_peut_prendre_quelques", "La génération peut prendre quelques secondes.")}</p>
        </Card>
      </aside>
    </form>
  );
}
