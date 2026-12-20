"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users2,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
  useToast,
} from "@/components/materiel/ui";
import { getErrorMessage, type Site } from "@/lib/materiel/api";
import { fmtNumber, trn } from "@/lib/materiel/format";
import { PERM } from "@/lib/materiel/permissions";
import { options } from "@/lib/materiel/status";
import { useAllSites, useDeleteSite, usePermissions } from "@/lib/materiel/queries";
import { SiteFormModal } from "./SiteFormModal";
import { tr } from "@/lib/i18n-core";

const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function SitesView() {
  const { can } = usePermissions();
  const canManage = can(PERM.ORGANIZATION_MANAGE);
  const q = useAllSites();
  const toast = useToast();
  const remove = useDeleteSite();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [siegeOnly, setSiegeOnly] = useState(false);
  const [editing, setEditing] = useState<Site | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Site | null>(null);

  const all = useMemo(() => q.data ?? [], [q.data]);

  const rows = useMemo(() => {
    const s = normalize(search.trim());
    return all.filter((site) => {
      if (typeFilter && site.type_site !== typeFilter) return false;
      if (siegeOnly && !site.est_siege) return false;
      if (!s) return true;
      const combined = `${site.nom} ${site.adresse ?? ""} ${site.role ?? ""} ${site.description ?? ""}`;
      return normalize(combined).includes(s);
    });
  }, [all, search, typeFilter, siegeOnly]);

  const siegeSite = all.find((s) => s.est_siege);
  const totalDepartements = all.reduce((sum, s) => sum + (s.nombre_departements ?? s.departements?.length ?? 0), 0);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (site: Site) => {
    setEditing(site);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    const nom = toDelete.nom;
    remove.mutate(toDelete.id_site, {
      onSuccess: () => {
        toast.success(tr("materiel.site_supprime", "Site supprimé"), nom);
        setToDelete(null);
      },
      onError: (e) => toast.error(tr("materiel.suppression_impossible", "Suppression impossible"), getErrorMessage(e)),
    });
  };

  const typeOptions = [
    { value: "", label: tr("materiel.tous_les_types", "Tous les types") },
    ...options("typeSite"),
  ];

  return (
    <>
      <PageHeader
        title={tr("materiel.sites", "Sites")}
        description={tr("materiel.gestion_des_sites_physiques_de_l", "Gestion des sites physiques de l'entreprise (siège, studios, agences et zones d'intervention).")}
        actions={
          canManage && (
            <Button icon={<Plus size={16} aria-hidden />} onClick={openCreate}>
              {tr("materiel.nouveau_site", "Nouveau site")}</Button>
          )
        }
      />

      {/* Résumé statistique */}
      {q.data && q.data.length > 0 && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <Card className="flex items-center gap-3 p-4">
            <span className="grid size-10 place-items-center rounded-lg bg-accent-soft text-accent-fg">
              <Building2 size={20} aria-hidden />
            </span>
            <div>
              <p className="text-xs font-medium text-fg-subtle">{tr("materiel.sites_repertories", "Sites répertoriés")}</p>
              <p className="text-xl font-semibold text-fg">{fmtNumber(all.length)}</p>
            </div>
          </Card>
          <Card className="flex items-center gap-3 p-4">
            <span className="grid size-10 place-items-center rounded-lg bg-info-soft text-info-fg">
              <Sparkles size={20} aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-fg-subtle">{tr("materiel.siege_social", "Siège social")}</p>
              <p className="truncate text-sm font-semibold text-fg" title={siegeSite?.nom}>
                {siegeSite ? siegeSite.nom : tr("materiel.non_defini", "Non défini")}
              </p>
            </div>
          </Card>
          <Card className="flex items-center gap-3 p-4">
            <span className="grid size-10 place-items-center rounded-lg bg-surface-3 text-fg">
              <Users2 size={20} aria-hidden />
            </span>
            <div>
              <p className="text-xs font-medium text-fg-subtle">{tr("materiel.departements_totaux", "Départements totaux")}</p>
              <p className="text-xl font-semibold text-fg">{fmtNumber(totalDepartements)}</p>
            </div>
          </Card>
        </div>
      )}

      {/* Barre de filtres */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search
            size={16}
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("materiel.rechercher_par_nom_ville_adresse", "Rechercher par nom, ville, adresse...")}
            aria-label={tr("materiel.rechercher_un_site", "Rechercher un site")}
            className="pl-9"
          />
        </div>

        <div className="sm:w-56">
          <Select
            aria-label={tr("materiel.filtrer_par_type_de_site", "Filtrer par type de site")}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            options={typeOptions}
          />
        </div>

        <button
          type="button"
          onClick={() => setSiegeOnly(!siegeOnly)}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
            siegeOnly
              ? "border-accent-fg bg-accent-soft text-accent-fg font-semibold"
              : "border-border bg-surface text-fg-muted hover:bg-surface-2 hover:text-fg"
          }`}
          aria-pressed={siegeOnly}
        >
          <Sparkles size={14} aria-hidden />
          {tr("materiel.siege_uniquement", "Siège uniquement")}</button>

        {q.data && (
          <p className="text-xs text-fg-muted sm:ml-auto" aria-live="polite">
            {trn(rows.length, "materiel.n_sites", "{n} site", "{n} sites")}</p>
        )}
      </div>

      {/* Affichage liste / état */}
      {q.isError && !q.data ? (
        <ErrorState
          message={getErrorMessage(q.error)}
          onRetry={() => q.refetch()}
          retrying={q.isFetching}
        />
      ) : q.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-card" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Building2 size={24} />}
          title={all.length === 0 ? tr("materiel.aucun_site_configure", "Aucun site configuré") : tr("materiel.aucun_resultat", "Aucun résultat")}
          description={
            all.length === 0
              ? tr("materiel.ajoutez_vos_premiers_sites_siege", "Ajoutez vos premiers sites (siège, agences, studios) pour y localiser le matériel.")
              : tr("materiel.aucun_site_ne_correspond_aux_criteres", "Aucun site ne correspond aux critères de recherche.")
          }
          action={
            all.length === 0 && canManage ? (
              <Button icon={<Plus size={16} aria-hidden />} onClick={openCreate}>
                {tr("materiel.creer_un_premier_site", "Créer un premier site")}</Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((site) => {
            const hasGps = site.localisation?.latitude && site.localisation?.longitude;
            const nbDept = site.nombre_departements ?? site.departements?.length ?? 0;

            return (
              <Card
                key={site.id_site}
                className="flex flex-col justify-between transition-shadow hover:shadow-sm"
              >
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/materiel/sites/${site.id_site}`}
                        className="group flex items-center gap-1.5"
                      >
                        <h3 className="truncate font-semibold text-fg group-hover:text-accent-fg transition-colors">
                          {site.nom}
                        </h3>
                      </Link>
                      {site.role && (
                        <p className="truncate text-xs text-fg-muted mt-0.5">{site.role}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {site.est_siege && (
                        <Badge tone="accent">
                          <Sparkles size={11} className="mr-1 inline" />
                          {tr("materiel.siege", "Siège")}</Badge>
                      )}
                      <StatusBadge kind="typeSite" value={site.type_site} />
                    </div>
                  </div>

                  {site.adresse ? (
                    <p className="line-clamp-2 text-xs text-fg-muted flex items-start gap-1.5">
                      <MapPin size={13} className="shrink-0 mt-0.5 text-fg-subtle" />
                      <span>{site.adresse}</span>
                    </p>
                  ) : (
                    <p className="text-xs text-fg-subtle italic">{tr("materiel.aucune_adresse_renseignee", "Aucune adresse renseignée")}</p>
                  )}

                  {site.description && (
                    <p className="line-clamp-2 text-xs text-fg-subtle">{site.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border-subtle text-xs text-fg-subtle">
                    <span className="rounded bg-surface-2 px-2 py-0.5 font-medium text-fg">
                      {trn(nbDept, "materiel.n_departements", "{n} département", "{n} départements")}</span>

                    {hasGps && (
                      <a
                        href={`https://www.google.com/maps?q=${site.localisation?.latitude},${site.localisation?.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-accent-fg hover:underline ml-auto"
                        title={tr("materiel.ouvrir_dans_google_maps", "Ouvrir dans Google Maps")}
                      >
                        <MapPin size={12} />
                        <span>{tr("materiel.gps", "GPS")}</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border bg-surface-2/40 px-4 py-2.5">
                  <Link
                    href={`/materiel/sites/${site.id_site}`}
                    className="text-xs font-medium text-accent-fg hover:underline"
                  >
                    {tr("materiel.voir_la_fiche", "Voir la fiche →")}</Link>

                  {canManage && (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(site)}
                        aria-label={`Modifier ${site.nom}`}
                        title={tr("materiel.modifier", "Modifier")}
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setToDelete(site)}
                        aria-label={`Supprimer ${site.nom}`}
                        title={tr("materiel.supprimer", "Supprimer")}
                        className="text-danger-fg hover:bg-danger-soft hover:text-danger-fg"
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Création / Édition */}
      <SiteFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        site={editing}
      />

      {/* Dialogue de suppression */}
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={remove.isPending}
        tone="danger"
        title={tr("materiel.supprimer_ce_site", "Supprimer ce site ?")}
        message={
          toDelete
            ? tr("materiel.etes_vous_sur_de_vouloir_supprimer_le", { nom: toDelete.nom }, "Êtes-vous sûr de vouloir supprimer le site « {nom} » ? Cette action est irréversible et peut impacter les équipements ou départements associés.")
            : ""
        }
        confirmLabel={tr("materiel.supprimer_definitivement", "Supprimer définitivement")}
      />
    </>
  );
}
