"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ArrowRight, Plus, RotateCcw, Truck } from "lucide-react";
import {
  Button,
  buttonClasses,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  Pagination,
  Select,
  StatusBadge,
  type Column,
} from "@/components/materiel/ui";
import { getErrorMessage } from "@/lib/materiel/api";
import type { Transfert, TransfertStatut } from "@/lib/materiel/api/materiel";
import { fmtDateTime } from "@/lib/materiel/format";
import { PERM } from "@/lib/materiel/permissions";
import { options } from "@/lib/materiel/status";
import { usePermissions, useSites, useTransferts } from "@/lib/materiel/queries";
import { TransfertActions } from "./TransfertActions";
import { tr } from "@/lib/i18n-core";

type Filters = { statut: TransfertStatut | ""; site_origine: string; site_destination: string };
const EMPTY: Filters = { statut: "", site_origine: "", site_destination: "" };

export function Route({ t }: { t: Pick<Transfert, "site_origine_nom" | "site_destination_nom"> }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className="text-fg">{t.site_origine_nom ?? "—"}</span>
      <ArrowRight size={14} aria-label={tr("materiel.vers", "vers")} className="shrink-0 text-fg-subtle" />
      <span className="text-fg">{t.site_destination_nom ?? "—"}</span>
    </span>
  );
}

export function TransfertsList({ initialStatut = "" }: { initialStatut?: TransfertStatut | "" }) {
  const router = useRouter();
  const { can } = usePermissions();
  const canSites = can("organization.view");
  const canValidate = can(PERM.VALIDATE_RESERVATION);

  const [filters, setFilters] = useState<Filters>({ ...EMPTY, statut: initialStatut });
  const [page, setPage] = useState(1);
  const setFilter = <K extends keyof Filters>(k: K, v: Filters[K]) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };
  const hasFilters = filters.statut !== "" || filters.site_origine !== "" || filters.site_destination !== "";

  const sites = useSites({ enabled: canSites });
  const list = useTransferts({ ...filters, page });
  const enTransit = useTransferts({ statut: "en_transit" });

  const siteOptions = (sites.data ?? []).map((s) => ({ value: s.id_site, label: s.est_siege ? tr("materiel.x_siege", { nom: s.nom }, "{nom} (siège)") : s.nom }));

  const columns: Column<Transfert>[] = [
    {
      key: "equipement",
      header: tr("materiel.equipement", "Équipement"),
      cell: (t) => (
        <Link
          href={`/admin/materiel/${t.equipement}`}
          onClick={(e) => e.stopPropagation()}
          className="font-medium text-fg hover:text-accent-fg hover:underline"
        >
          {t.equipement_nom}
        </Link>
      ),
    },
    { key: "route", header: tr("materiel.origine_destination", "Origine → destination"), cell: (t) => <Route t={t} /> },
    { key: "demandeur", header: tr("materiel.demandeur", "Demandeur"), cell: (t) => t.demandeur_nom || "—", hideOnMobile: true },
    { key: "statut", header: tr("materiel.statut", "Statut"), cell: (t) => <StatusBadge kind="transfert" value={t.statut} /> },
    { key: "date_demande", header: tr("materiel.demande_2", "Demande"), cell: (t) => <span className="whitespace-nowrap">{fmtDateTime(t.date_demande)}</span>, hideOnMobile: true },
    { key: "date_transit", header: tr("materiel.transit", "Transit"), cell: (t) => <span className="whitespace-nowrap">{fmtDateTime(t.date_transit)}</span>, hideOnMobile: true },
    { key: "date_reception", header: tr("materiel.reception_2", "Réception"), cell: (t) => <span className="whitespace-nowrap">{fmtDateTime(t.date_reception)}</span>, hideOnMobile: true },
    { key: "valide_par", header: tr("materiel.valide_par", "Validé par"), cell: (t) => t.valide_par_nom || "—", hideOnMobile: true },
  ];

  const pendingReception = enTransit.data?.results ?? [];
  const pendingCount = enTransit.data?.count ?? 0;

  return (
    <div className="space-y-6">
      {pendingCount > 0 && (
        <Card
          className="border-accent/40 bg-accent-soft/30"
          title={
            <span className="inline-flex items-center gap-2">
              <Truck size={16} aria-hidden className="text-accent-fg" />
              {pendingCount === 1 ? tr("materiel.1_transfert_en_transit_a_receptionner", "1 transfert en transit à réceptionner") : tr("materiel.x_transferts_en_transit_a_receptionner", { pendingCount }, "{pendingCount} transferts en transit à réceptionner")}
            </span>
          }
          description={canValidate ? tr("materiel.confirmez_la_reception_a_l_arrivee_du", "Confirmez la réception à l’arrivée du matériel : l’équipement changera de site.") : tr("materiel.ces_equipements_sont_en_route_vers", "Ces équipements sont en route vers leur site de destination.")}
          actions={
            pendingCount > pendingReception.length ? (
              <Button size="sm" variant="ghost" onClick={() => setFilter("statut", "en_transit")}>
                {tr("materiel.tout_voir", "Tout voir")}</Button>
            ) : undefined
          }
          padded={false}
        >
          <ul className="divide-y divide-border">
            {pendingReception.slice(0, 5).map((t) => (
              <li key={t.id_transfert} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0 space-y-0.5">
                  <Link href={`/admin/materiel/transferts/${t.id_transfert}`} className="block truncate text-sm font-medium text-fg hover:text-accent-fg hover:underline">
                    {t.equipement_nom}
                  </Link>
                  <div className="text-sm text-fg-muted">
                    <Route t={t} />
                    <span className="text-fg-subtle"> {tr("materiel.parti_le_x", { date_transit: fmtDateTime(t.date_transit) }, "· parti le {date_transit}")}</span>
                  </div>
                </div>
                <TransfertActions transfert={t} size="sm" />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card padded={false}>
        <div className="flex flex-wrap items-end gap-3 border-b border-border px-5 py-4">
          <label className="w-full space-y-1 sm:w-48">
            <span className="text-xs font-medium text-fg-muted">{tr("materiel.statut", "Statut")}</span>
            <Select
              value={filters.statut}
              onChange={(e) => setFilter("statut", e.target.value as TransfertStatut | "")}
              placeholder={tr("materiel.tous_les_statuts", "Tous les statuts")}
              options={options("transfert")}
            />
          </label>
          {canSites && (
            <>
              <label className="w-full space-y-1 sm:w-52">
                <span className="text-xs font-medium text-fg-muted">{tr("materiel.site_d_origine", "Site d’origine")}</span>
                <Select
                  value={filters.site_origine}
                  onChange={(e) => setFilter("site_origine", e.target.value)}
                  placeholder={sites.isPending ? tr("materiel.chargement", "Chargement…") : tr("materiel.tous_les_sites", "Tous les sites")}
                  options={siteOptions}
                  disabled={sites.isPending}
                />
              </label>
              <label className="w-full space-y-1 sm:w-52">
                <span className="text-xs font-medium text-fg-muted">{tr("materiel.site_de_destination", "Site de destination")}</span>
                <Select
                  value={filters.site_destination}
                  onChange={(e) => setFilter("site_destination", e.target.value)}
                  placeholder={sites.isPending ? tr("materiel.chargement", "Chargement…") : tr("materiel.tous_les_sites", "Tous les sites")}
                  options={siteOptions}
                  disabled={sites.isPending}
                />
              </label>
            </>
          )}
          {hasFilters && (
            <Button
              variant="ghost"
              size="md"
              icon={<RotateCcw size={14} aria-hidden />}
              onClick={() => {
                setFilters(EMPTY);
                setPage(1);
              }}
            >
              {tr("materiel.reinitialiser", "Réinitialiser")}</Button>
          )}
        </div>

        {list.isError && !list.data ? (
          <div className="p-5">
            <ErrorState message={getErrorMessage(list.error)} onRetry={() => list.refetch()} retrying={list.isFetching} />
          </div>
        ) : (
          <>
            <DataTable
              caption={tr("materiel.transferts_entre_sites", "Transferts entre sites")}
              columns={columns}
              rows={list.data?.results}
              rowKey={(t) => t.id_transfert}
              loading={list.isFetching}
              onRowClick={(t) => router.push(`/admin/materiel/transferts/${t.id_transfert}`)}
              empty={
                hasFilters ? (
                  <EmptyState icon={<ArrowLeftRight size={22} />} title={tr("materiel.aucun_transfert", "Aucun transfert")} description={tr("materiel.aucun_transfert_ne_correspond_a_ces", "Aucun transfert ne correspond à ces filtres.")} />
                ) : (
                  <EmptyState
                    icon={<ArrowLeftRight size={22} />}
                    title={tr("materiel.aucun_transfert_pour_le_moment", "Aucun transfert pour le moment")}
                    description={tr("materiel.les_mouvements_de_materiel_entre", "Les mouvements de matériel entre sites apparaîtront ici.")}
                    action={
                      <Link href="/admin/materiel/transferts/nouveau" className={buttonClasses("primary", "sm")}>
                        <Plus size={14} aria-hidden /> {tr("materiel.nouveau_transfert", "Nouveau transfert")}</Link>
                    }
                  />
                )
              }
            />
            {!!list.data?.count && (
              <div className="border-t border-border px-5 py-3">
                <Pagination page={page} count={list.data.count} onPageChange={setPage} />
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
