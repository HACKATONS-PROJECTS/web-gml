"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Plus,
  Search,
  Trash2,
  User,
} from "lucide-react";
import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Pagination,
  Select,
  StatusBadge,
  useToast,
  type Column,
} from "@/components/materiel/ui";
import {
  getErrorMessage,
  type Mission,
  type MissionFilters,
  type MissionStatut,
} from "@/lib/materiel/api";
import { fmtDateTime, fmtNumber } from "@/lib/materiel/format";
import { PERM } from "@/lib/materiel/permissions";
import { options } from "@/lib/materiel/status";
import {
  useDeleteMission,
  useMissionsList,
  usePermissions,
  useSites,
} from "@/lib/materiel/queries";
import { MissionFormModal } from "./MissionFormModal";
import { tr } from "@/lib/i18n-core";

const EMPTY_FILTERS: MissionFilters = {
  statut: "",
  type_prestation: "",
  site: "",
  search: "",
};

export function MissionsView() {
  const { can } = usePermissions();
  const canCreate = can(PERM.MISSIONS_CREATE);
  const canDelete = can(PERM.MISSIONS_DELETE);

  const toast = useToast();
  const remove = useDeleteMission();

  const [filters, setFilters] = useState<MissionFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Mission | null>(null);

  const sitesQuery = useSites();

  const setFilter = <K extends keyof MissionFilters>(k: K, v: MissionFilters[K]) => {
    setFilters((prev) => ({ ...prev, [k]: v }));
    setPage(1);
  };

  const listQuery = useMissionsList({ ...filters, page });

  const confirmDelete = () => {
    if (!toDelete) return;
    const ref = toDelete.reference;
    remove.mutate(toDelete.id_mission, {
      onSuccess: () => {
        toast.success(tr("materiel.mission_supprimee", "Mission supprimée"), ref);
        setToDelete(null);
      },
      onError: (e) => toast.error(tr("materiel.suppression_impossible", "Suppression impossible"), getErrorMessage(e)),
    });
  };

  const statusOptions = [
    { value: "", label: tr("materiel.tous_les_statuts", "Tous les statuts") },
    ...options("mission"),
  ];

  const prestationOptions = [
    { value: "", label: tr("materiel.toutes_les_prestations", "Toutes les prestations") },
    ...options("prestation"),
  ];

  const siteOptions = [
    { value: "", label: tr("materiel.tous_les_sites", "Tous les sites") },
    ...(sitesQuery.data ?? []).map((s) => ({
      value: s.id_site,
      label: s.est_siege ? tr("materiel.x_siege", { nom: s.nom }, "{nom} (siège)") : s.nom,
    })),
  ];

  const columns: Column<Mission>[] = [
    {
      key: "mission",
      header: tr("materiel.mission", "Mission"),
      cell: (m) => (
        <div className="min-w-0">
          <Link
            href={`/materiel/missions/${m.id_mission}`}
            className="font-medium text-fg hover:text-accent-fg hover:underline"
          >
            {m.titre}
          </Link>
          <p className="font-mono text-xs text-fg-subtle">{m.reference}</p>
        </div>
      ),
    },
    {
      key: "statut",
      header: tr("materiel.statut", "Statut"),
      cell: (m) => <StatusBadge kind="mission" value={m.statut} />,
    },
    {
      key: "prestation",
      header: tr("materiel.prestation", "Prestation"),
      cell: (m) => <StatusBadge kind="prestation" value={m.type_prestation} />,
    },
    {
      key: "dates",
      header: tr("materiel.dates", "Dates"),
      cell: (m) => (
        <div className="text-xs space-y-0.5">
          {m.date_debut ? (
            <p className="text-fg flex items-center gap-1">
              <Calendar size={12} className="text-fg-subtle" />
              <span>{fmtDateTime(m.date_debut)}</span>
            </p>
          ) : (
            <span className="text-fg-subtle">{tr("materiel.dates_non_fixees", "Dates non fixées")}</span>
          )}
          {m.date_fin && (
            <p className="text-fg-subtle text-[11px]">{tr("materiel.fin_x", { date_fin: fmtDateTime(m.date_fin) }, "Fin : {date_fin}")}</p>
          )}
        </div>
      ),
    },
    {
      key: "site",
      header: tr("materiel.site_lieu", "Site / Lieu"),
      cell: (m) =>
        m.site_nom ? (
          <span className="flex items-center gap-1 text-xs text-fg">
            <MapPin size={12} className="text-fg-subtle shrink-0" />
            <span className="truncate">{m.site_nom}</span>
          </span>
        ) : (
          <span className="text-xs text-fg-subtle">—</span>
        ),
    },
    {
      key: "client",
      header: tr("materiel.client_responsable", "Client / Responsable"),
      cell: (m) => (
        <div className="text-xs space-y-0.5">
          <p className="font-medium text-fg truncate">{m.client_nom || "—"}</p>
          {m.responsable_nom && (
            <p className="text-fg-subtle truncate flex items-center gap-1">
              <User size={11} />
              <span>{m.responsable_nom}</span>
            </p>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (m) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/materiel/missions/${m.id_mission}`}
            className="text-xs font-medium text-accent-fg hover:underline px-2 py-1"
          >
            {tr("materiel.consulter", "Consulter")}</Link>
          {canDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setToDelete(m)}
              aria-label={`Supprimer ${m.reference}`}
              title={tr("materiel.supprimer", "Supprimer")}
              className="text-danger-fg hover:bg-danger-soft hover:text-danger-fg"
            >
              <Trash2 size={13} />
            </Button>
          )}
        </div>
      ),
    },
  ];

  const total = listQuery.data?.count ?? 0;
  const rows = listQuery.data?.results ?? [];

  return (
    <>
      <PageHeader
        title={tr("materiel.missions", "Missions")}
        description={tr("materiel.planification_suivi_operationnel_et", "Planification, suivi opérationnel et couverture des missions audiovisuelles et techniques.")}
        actions={
          canCreate && (
            <Button
              icon={<Plus size={16} aria-hidden />}
              onClick={() => setCreateOpen(true)}
            >
              {tr("materiel.nouvelle_mission", "Nouvelle mission")}</Button>
          )
        }
      />

      {/* Résumé haut */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="flex items-center gap-3 p-4">
          <span className="grid size-10 place-items-center rounded-lg bg-accent-soft text-accent-fg">
            <Compass size={20} aria-hidden />
          </span>
          <div>
            <p className="text-xs font-medium text-fg-subtle">{tr("materiel.total_missions", "Total missions")}</p>
            <p className="text-xl font-semibold text-fg">{fmtNumber(total)}</p>
          </div>
        </Card>

        <Card className="flex items-center gap-3 p-4">
          <span className="grid size-10 place-items-center rounded-lg bg-info-soft text-info-fg">
            <Clock size={20} aria-hidden />
          </span>
          <div>
            <p className="text-xs font-medium text-fg-subtle">{tr("materiel.filtres_actifs", "Filtres actifs")}</p>
            <p className="text-sm font-semibold text-fg">
              {filters.statut ? options("mission").find((o) => o.value === filters.statut)?.label : tr("materiel.tous_statuts", "Tous statuts")}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-3 p-4">
          <span className="grid size-10 place-items-center rounded-lg bg-success-soft text-success-fg">
            <CheckCircle2 size={20} aria-hidden />
          </span>
          <div>
            <p className="text-xs font-medium text-fg-subtle">{tr("materiel.site_actif", "Site actif")}</p>
            <p className="truncate text-sm font-semibold text-fg">
              {filters.site ? sitesQuery.data?.find((s) => s.id_site === filters.site)?.nom : tr("materiel.tous_sites", "Tous sites")}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-3 p-4">
          <span className="grid size-10 place-items-center rounded-lg bg-surface-3 text-fg">
            <Calendar size={20} aria-hidden />
          </span>
          <div>
            <p className="text-xs font-medium text-fg-subtle">{tr("materiel.page_courante", "Page courante")}</p>
            <p className="text-xl font-semibold text-fg">{page}</p>
          </div>
        </Card>
      </div>

      {/* Barre de filtres */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search
            size={16}
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle"
          />
          <Input
            type="search"
            value={filters.search ?? ""}
            onChange={(e) => setFilter("search", e.target.value)}
            placeholder={tr("materiel.rechercher_par_titre_ref_client", "Rechercher par titre, ref, client...")}
            aria-label={tr("materiel.rechercher_une_mission", "Rechercher une mission")}
            className="pl-9"
          />
        </div>

        <div className="sm:w-48">
          <Select
            aria-label={tr("materiel.filtrer_par_statut", "Filtrer par statut")}
            value={filters.statut ?? ""}
            onChange={(e) => setFilter("statut", e.target.value as MissionStatut)}
            options={statusOptions}
          />
        </div>

        <div className="sm:w-48">
          <Select
            aria-label={tr("materiel.filtrer_par_prestation", "Filtrer par prestation")}
            value={filters.type_prestation ?? ""}
            onChange={(e) => setFilter("type_prestation", e.target.value)}
            options={prestationOptions}
          />
        </div>

        <div className="sm:w-48">
          <Select
            aria-label={tr("materiel.filtrer_par_site", "Filtrer par site")}
            value={filters.site ?? ""}
            onChange={(e) => setFilter("site", e.target.value)}
            options={siteOptions}
            disabled={sitesQuery.isPending}
          />
        </div>
      </div>

      {/* Liste / Tableau */}
      {listQuery.isError && !listQuery.data ? (
        <ErrorState
          message={getErrorMessage(listQuery.error)}
          onRetry={() => listQuery.refetch()}
          retrying={listQuery.isFetching}
        />
      ) : rows.length === 0 && !listQuery.isPending ? (
        <EmptyState
          icon={<Compass size={24} />}
          title={tr("materiel.aucune_mission_trouvee", "Aucune mission trouvée")}
          description={
            filters.search || filters.statut || filters.site || filters.type_prestation
              ? tr("materiel.aucune_mission_ne_correspond_aux", "Aucune mission ne correspond aux critères de recherche.")
              : tr("materiel.creez_votre_premiere_mission_pour", "Créez votre première mission pour planifier la couverture et réserver du matériel.")
          }
          action={
            canCreate && !filters.search && !filters.statut ? (
              <Button icon={<Plus size={16} aria-hidden />} onClick={() => setCreateOpen(true)}>
                {tr("materiel.creer_une_mission", "Créer une mission")}</Button>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(m) => m.id_mission}
            loading={listQuery.isPending}
          />
          <Pagination
            page={page}
            count={total}
            onPageChange={setPage}
          />
        </Card>
      )}

      {/* Modal Création */}
      <MissionFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        mission={null}
      />

      {/* Dialogue Suppression */}
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={remove.isPending}
        tone="danger"
        title={tr("materiel.supprimer_la_mission", "Supprimer la mission ?")}
        message={
          toDelete
            ? tr("materiel.etes_vous_certain_de_vouloir_2", { reference: toDelete.reference, titre: toDelete.titre }, "Êtes-vous certain de vouloir supprimer la mission « [{reference}] {titre} » ? Le matériel réservé sera automatiquement libéré.")
            : ""
        }
        confirmLabel={tr("materiel.supprimer_definitivement", "Supprimer définitivement")}
      />
    </>
  );
}
