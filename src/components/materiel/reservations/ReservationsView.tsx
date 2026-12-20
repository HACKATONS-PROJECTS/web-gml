"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, Plus, Search } from "lucide-react";
import {
  Card, DataTable, EmptyState, ErrorState, Input, PageHeader, Pagination, Select, buttonClasses,
} from "@/components/materiel/ui";
import { getErrorMessage } from "@/lib/materiel/api";
import type { Reservation, ReservationStatut } from "@/lib/materiel/api/materiel";
import { cn } from "@/lib/materiel/cn";
import { PERM } from "@/lib/materiel/permissions";
import { useMyReservations, usePermissions, useReservations } from "@/lib/materiel/queries";
import { options } from "@/lib/materiel/status";
import { useDebounced } from "@/lib/materiel/useDebounced";
import { reservationColumns } from "./columns";
import { tr } from "@/lib/i18n-core";

type Tab = "mine" | "all";

const STATUT_OPTIONS = options("reservation");

export function ReservationsView() {
  const { can, isPending } = usePermissions();
  const canValidate = can(PERM.VALIDATE_RESERVATION);
  const canReserve = can(PERM.RESERVE);
  const [tab, setTab] = useState<Tab>("mine");
  const active: Tab = canValidate ? tab : "mine";

  return (
    <>
      <PageHeader
        title={tr("materiel.reservations", "Réservations")}
        description={tr("materiel.demandes_validations_sorties_et", "Demandes, validations, sorties et retours de matériel.")}
        actions={
          canReserve && (
            <Link href="/materiel/reservations/nouvelle" className={buttonClasses("primary", "md")}>
              <Plus size={16} aria-hidden /> {tr("materiel.nouvelle_reservation", "Nouvelle réservation")}</Link>
          )
        }
      />

      {!isPending && canValidate && (
        <div role="tablist" aria-label={tr("materiel.vues_des_reservations", "Vues des réservations")} className="mb-4 inline-flex rounded-lg border border-border bg-surface p-1">
          {([
            ["mine", tr("materiel.mes_reservations", "Mes réservations")],
            ["all", tr("materiel.a_traiter_toutes", "À traiter / Toutes")],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`tab-${key}`}
              aria-selected={active === key}
              aria-controls={`panel-${key}`}
              onClick={() => setTab(key)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                active === key ? "bg-surface-3 text-fg" : "text-fg-muted hover:text-fg",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div role={canValidate ? "tabpanel" : undefined} id={`panel-${active}`} aria-labelledby={canValidate ? `tab-${active}` : undefined}>
        {active === "mine" ? <MyReservations canReserve={canReserve} /> : <AllReservations />}
      </div>
    </>
  );
}

function Filters({
  search, onSearch, statut, onStatut, statutPlaceholder = tr("materiel.tous_les_statuts", "Tous les statuts"),
}: {
  search: string;
  onSearch: (v: string) => void;
  statut: string;
  onStatut: (v: string) => void;
  statutPlaceholder?: string;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
        <Input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={tr("materiel.rechercher_equipement_reference", "Rechercher (équipement, référence, demandeur, motif)…")}
          aria-label={tr("materiel.rechercher_une_reservation", "Rechercher une réservation")}
          className="pl-9"
        />
      </div>
      <div className="sm:w-56">
        <Select
          value={statut}
          onChange={(e) => onStatut(e.target.value)}
          options={STATUT_OPTIONS}
          placeholder={statutPlaceholder}
          aria-label={tr("materiel.filtrer_par_statut", "Filtrer par statut")}
        />
      </div>
    </div>
  );
}

function MyReservations({ canReserve }: { canReserve: boolean }) {
  const router = useRouter();
  const q = useMyReservations();
  const [search, setSearch] = useState("");
  const [statut, setStatut] = useState("");
  const columns = useMemo(() => reservationColumns({ showDemandeur: false }), []);

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (q.data ?? []).filter(
      (r) =>
        (!statut || r.statut === statut) &&
        (!s || [r.equipement_nom, r.equipement_reference, r.motif, r.mission_reference].some((v) => v?.toLowerCase().includes(s))),
    );
  }, [q.data, search, statut]);

  const filtered = !!search.trim() || !!statut;

  return (
    <Card padded={false}>
      <Filters search={search} onSearch={setSearch} statut={statut} onStatut={setStatut} />
      {q.isError ? (
        <div className="p-4">
          <ErrorState message={getErrorMessage(q.error)} onRetry={q.refetch} retrying={q.isFetching} />
        </div>
      ) : (
        <DataTable<Reservation>
          caption={tr("materiel.mes_reservations", "Mes réservations")}
          columns={columns}
          rows={q.data ? rows : undefined}
          rowKey={(r) => r.id_reservation}
          loading={q.isPending}
          onRowClick={(r) => router.push(`/materiel/reservations/${r.id_reservation}`)}
          empty={
            filtered ? (
              <EmptyState title={tr("materiel.aucun_resultat", "Aucun résultat")} description={tr("materiel.aucune_de_vos_reservations_ne", "Aucune de vos réservations ne correspond à ces filtres.")} />
            ) : (
              <EmptyState
                icon={<CalendarClock size={22} />}
                title={tr("materiel.aucune_reservation", "Aucune réservation")}
                description={tr("materiel.vous_n_avez_encore_reserve_aucun", "Vous n’avez encore réservé aucun matériel.")}
                action={
                  canReserve && (
                    <Link href="/materiel/reservations/nouvelle" className={buttonClasses("primary", "sm")}>
                      <Plus size={14} aria-hidden /> {tr("materiel.reserver_du_materiel", "Réserver du matériel")}</Link>
                  )
                }
              />
            )
          }
        />
      )}
    </Card>
  );
}

function AllReservations() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statut, setStatut] = useState<ReservationStatut | "">("demandee");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search.trim());
  const q = useReservations({ statut, search: debounced || undefined, page });
  const columns = useMemo(() => reservationColumns(), []);

  return (
    <Card padded={false}>
      <Filters
        search={search}
        onSearch={(v) => { setSearch(v); setPage(1); }}
        statut={statut}
        onStatut={(v) => { setStatut(v as ReservationStatut | ""); setPage(1); }}
      />
      {q.isError ? (
        <div className="p-4">
          <ErrorState message={getErrorMessage(q.error)} onRetry={q.refetch} retrying={q.isFetching} />
        </div>
      ) : (
        <>
          <DataTable<Reservation>
            caption={tr("materiel.toutes_les_reservations", "Toutes les réservations")}
            columns={columns}
            rows={q.data?.results}
            rowKey={(r) => r.id_reservation}
            loading={q.isFetching}
            onRowClick={(r) => router.push(`/materiel/reservations/${r.id_reservation}`)}
            empty={
              statut === "demandee" && !debounced ? (
                <EmptyState icon={<CalendarClock size={22} />} title={tr("materiel.rien_a_traiter", "Rien à traiter")} description={tr("materiel.aucune_demande_de_reservation_en", "Aucune demande de réservation en attente de validation.")} />
              ) : (
                <EmptyState title={tr("materiel.aucun_resultat", "Aucun résultat")} description={tr("materiel.aucune_reservation_ne_correspond_a", "Aucune réservation ne correspond à ces filtres.")} />
              )
            }
          />
          {q.data && <Pagination page={page} count={q.data.count} onPageChange={setPage} className="border-t border-border" />}
        </>
      )}
    </Card>
  );
}
