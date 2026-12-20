"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Package, Plus, Search, X } from "lucide-react";
import { trn } from "@/lib/materiel/format";
import {
  Button, buttonClasses, Card, DataTable, EmptyState, ErrorState, Input, PageHeader, Pagination, Select, StatusBadge,
  type Column,
} from "@/components/materiel/ui";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { getErrorMessage, type EquipementEtat, type EquipementListItem } from "@/lib/materiel/api";
import { useCategories, useEquipements, usePermissions, useSites } from "@/lib/materiel/queries";
import { PERM } from "@/lib/materiel/permissions";
import { options } from "@/lib/materiel/status";
import { EquipementThumb, MaintenanceAlert, mainPhoto, orDash } from "./shared";
import { tr } from "@/lib/i18n-core";

const ORDERING = [
  { value: "", get label() { return tr("materiel.plus_recents", "Plus récents"); } },
  { value: "date_modification", get label() { return tr("materiel.plus_anciens", "Plus anciens"); } },
  { value: "nom", get label() { return tr("materiel.nom_a_z", "Nom (A → Z)"); } },
  { value: "-nom", get label() { return tr("materiel.nom_z_a", "Nom (Z → A)"); } },
  { value: "etat", get label() { return tr("materiel.etat_a_z", "État (A → Z)"); } },
  { value: "-etat", get label() { return tr("materiel.etat_z_a", "État (Z → A)"); } },
];
const ETATS = new Set(options("equipement").map((o) => o.value));
const SEARCH_DELAY = 300;

/** Liste filtrable de l'inventaire. Les filtres vivent dans l'URL (à placer sous <Suspense>). */
export function EquipementsList() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const { can } = usePermissions();
  const canSites = can("organization.view");

  const etatParam = sp.get("etat") ?? "";
  const etat = (ETATS.has(etatParam) ? etatParam : "") as EquipementEtat | "";
  const categorie = sp.get("categorie") ?? "";
  const site = canSites ? (sp.get("site") ?? "") : "";
  const ordering = sp.get("ordering") ?? "";
  const urlSearch = sp.get("search") ?? "";
  const page = Math.max(1, Number.parseInt(sp.get("page") ?? "1", 10) || 1);

  // Recherche : saisie locale, poussée dans l'URL après un court délai.
  const [q, setQ] = useState(urlSearch);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  if (urlSearch !== prevUrlSearch) {
    // L'URL a changé hors saisie (retour arrière, lien, réinitialisation) : on resynchronise le champ.
    setPrevUrlSearch(urlSearch);
    if (!q.trim().startsWith(urlSearch) || !urlSearch) setQ(urlSearch);
  }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Met à jour l'URL (lue au moment de l'appel). Tout changement de filtre revient à la page 1. */
  const setParams = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!("page" in patch)) next.delete("page");
    const s = next.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };

  const onSearch = (v: string) => {
    setQ(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setParams({ search: v.trim() || undefined }), SEARCH_DELAY);
  };

  const filters = { etat, categorie, site, ordering, search: urlSearch, page };
  const list = useEquipements(filters);
  const cats = useCategories();
  const sites = useSites({ enabled: canSites });

  const hasFilters = !!(etat || categorie || site || urlSearch || ordering);
  const reset = () => {
    clearTimeout(timer.current);
    setQ("");
    router.replace(pathname, { scroll: false });
  };

  const columns = useMemo<Column<EquipementListItem>[]>(
    () => [
      {
        key: "nom",
        header: tr("materiel.equipement", "Équipement"),
        cell: (e) => (
          <div className="flex min-w-0 items-center gap-3">
            <EquipementThumb src={mainPhoto(e)} alt="" />
            <div className="min-w-0">
              <Link
                href={`/materiel/equipements/${e.id_equipement}`}
                onClick={(ev) => ev.stopPropagation()}
                className="block truncate font-medium text-fg hover:text-accent-fg"
              >
                {e.nom}
              </Link>
              <div className="truncate text-xs text-fg-subtle tabular-nums">{e.reference}</div>
              <div className="mt-1 md:hidden">
                <MaintenanceAlert jours={e.prochaine_maintenance_jours} compact />
              </div>
            </div>
          </div>
        ),
      },
      { key: "categorie", header: tr("materiel.categorie", "Catégorie"), hideOnMobile: true, cell: (e) => <span className="text-fg-muted">{orDash(e.categorie_nom)}</span> },
      { key: "site", header: tr("materiel.site", "Site"), hideOnMobile: true, cell: (e) => <span className="text-fg-muted">{orDash(e.site_nom)}</span> },
      {
        key: "marque",
        header: tr("materiel.marque_modele", "Marque / modèle"),
        hideOnMobile: true,
        cell: (e) => <span className="text-fg-muted">{[e.marque, e.modele].filter(Boolean).join(" · ") || "—"}</span>,
      },
      {
        key: "etat",
        header: tr("materiel.etat", "État"),
        cell: (e) => (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge kind="equipement" value={e.etat} />
            <span className="hidden md:inline-flex">
              <MaintenanceAlert jours={e.prochaine_maintenance_jours} compact />
            </span>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <PageHeader
        title={tr("materiel.equipements", "Équipements")}
        description={tr("materiel.inventaire_du_materiel_par_categorie", "Inventaire du matériel par catégorie, site et état.")}
        actions={
          <RequirePerm perm={PERM.MANAGE}>
            <Link href="/materiel/equipements/nouveau" className={buttonClasses("primary")}>
              <Plus size={16} aria-hidden /> {tr("materiel.nouvel_equipement", "Nouvel équipement")}</Link>
          </RequirePerm>
        }
      />

      <Card padded={false}>
        <div role="search" className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
            <Input
              type="search"
              value={q}
              onChange={(e) => onSearch(e.target.value)}
              placeholder={tr("materiel.nom_reference_n_de_serie_marque", "Nom, référence, n° de série, marque…")}
              aria-label={tr("materiel.rechercher_un_equipement", "Rechercher un équipement")}
              className="pl-9"
            />
          </div>
          <Select
            aria-label={tr("materiel.filtrer_par_etat", "Filtrer par état")}
            value={etat}
            onChange={(e) => setParams({ etat: e.target.value || undefined })}
            placeholder={tr("materiel.tous_les_etats", "Tous les états")}
            options={options("equipement")}
          />
          <Select
            aria-label={tr("materiel.filtrer_par_categorie", "Filtrer par catégorie")}
            value={categorie}
            onChange={(e) => setParams({ categorie: e.target.value || undefined })}
            placeholder={cats.isPending ? tr("materiel.chargement", "Chargement…") : tr("materiel.toutes_les_categories", "Toutes les catégories")}
            options={(cats.data ?? []).map((c) => ({ value: c.id_categorie, label: c.nom }))}
          />
          <Select
            aria-label={tr("materiel.filtrer_par_site", "Filtrer par site")}
            value={site}
            onChange={(e) => setParams({ site: e.target.value || undefined })}
            disabled={!canSites}
            title={canSites ? undefined : tr("materiel.permission_organization_view_requise_2", "Permission « organization.view » requise")}
            placeholder={canSites ? (sites.isPending ? tr("materiel.chargement", "Chargement…") : tr("materiel.tous_les_sites", "Tous les sites")) : tr("materiel.tous_les_sites", "Tous les sites")}
            options={(sites.data ?? []).map((s) => ({ value: s.id_site, label: s.nom }))}
          />
          <Select
            aria-label={tr("materiel.trier", "Trier")}
            value={ordering}
            onChange={(e) => setParams({ ordering: e.target.value || undefined })}
            options={ORDERING}
          />
        </div>

        {(hasFilters || list.data) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3 text-sm text-fg-muted">
            <span aria-live="polite" className="tabular-nums">
              {list.data ? trn(list.data.count, "materiel.n_equipements", "{n} équipement", "{n} équipements") : " "}
            </span>
            {hasFilters && (
              <Button size="sm" variant="ghost" onClick={reset} icon={<X size={14} aria-hidden />}>
                {tr("materiel.reinitialiser_les_filtres", "Réinitialiser les filtres")}</Button>
            )}
          </div>
        )}

        {list.isError ? (
          <div className="p-4">
            <ErrorState message={getErrorMessage(list.error)} onRetry={() => list.refetch()} retrying={list.isFetching} />
          </div>
        ) : (
          <>
            <DataTable
              caption={tr("materiel.inventaire_des_equipements", "Inventaire des équipements")}
              columns={columns}
              rows={list.data?.results}
              rowKey={(e) => e.id_equipement}
              loading={list.isFetching}
              onRowClick={(e) => router.push(`/materiel/equipements/${e.id_equipement}`)}
              empty={
                hasFilters ? (
                  <EmptyState
                    icon={<Search size={22} />}
                    title={tr("materiel.aucun_equipement_ne_correspond", "Aucun équipement ne correspond")}
                    description={tr("materiel.modifiez_la_recherche_ou_les_filtres", "Modifiez la recherche ou les filtres.")}
                    action={<Button variant="secondary" onClick={reset}>{tr("materiel.reinitialiser_les_filtres", "Réinitialiser les filtres")}</Button>}
                  />
                ) : (
                  <EmptyState
                    icon={<Package size={22} />}
                    title={tr("materiel.aucun_equipement", "Aucun équipement")}
                    description={tr("materiel.l_inventaire_est_vide_pour_le_moment", "L’inventaire est vide pour le moment.")}
                    action={
                      <RequirePerm perm={PERM.MANAGE}>
                        <Link href="/materiel/equipements/nouveau" className={buttonClasses("primary")}>
                          <Plus size={16} aria-hidden /> {tr("materiel.ajouter_un_equipement", "Ajouter un équipement")}</Link>
                      </RequirePerm>
                    }
                  />
                )
              }
            />
            <Pagination page={page} count={list.data?.count ?? 0} onPageChange={(p) => setParams({ page: p > 1 ? String(p) : undefined })} />
          </>
        )}
      </Card>
    </>
  );
}
