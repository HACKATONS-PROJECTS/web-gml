"use client";
import Link from "next/link";
import { ArrowRight, CalendarPlus, PackagePlus, TriangleAlert } from "lucide-react";
import { PERM } from "@/lib/materiel/permissions";
import { usePermissions } from "@/lib/materiel/queries";
import { ActiveMaintenances, MaintenanceDue, MyUpcomingReservations, OverdueReservations, PendingReservations, TransfersInTransit } from "./Blocks";
import { StatTiles } from "./StatTiles";
import { tr } from "@/lib/i18n-core";

/** Section « Tableau de bord du matériel » de la vue d'ensemble admin : indicateurs du parc et files de travail. */
export function Dashboard() {
  const { me, can } = usePermissions();
  const canReserve = can(PERM.RESERVE);
  const canManage = can(PERM.MANAGE);
  const canValidate = can(PERM.VALIDATE_RESERVATION);
  const canTransfers = can(PERM.TRANSFERS);

  return (
    <section className="space-y-4" aria-label={tr("materiel.tableau_de_bord_materiel", "Tableau de bord du matériel")}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="kicker">{tr("materiel.materiel_et_parc", "Matériel & parc")}</div>
          <h2 className="font-display text-xl font-bold text-ink">{tr("materiel.tableau_de_bord", "Tableau de bord")}</h2>
          <p className="mt-1 text-xs text-soft">
            {me?.prenom
              ? tr("materiel.apercu_parc_avec_nom", { prenom: me.prenom }, "Bonjour {prenom} — vue d’ensemble du parc matériel : disponibilités, réservations et maintenances.")
              : tr("materiel.apercu_parc", "Vue d’ensemble du parc matériel : disponibilités, réservations et maintenances.")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canReserve && (
            <Link href="/materiel" className="btn btn-primary text-xs">
              <CalendarPlus size={15} aria-hidden /> {tr("materiel.nouvelle_reservation", "Nouvelle réservation")}
            </Link>
          )}
          {canManage && (
            <Link href="/admin/materiel?nouveau=1" className="btn-ghost !w-auto text-xs">
              <PackagePlus size={15} aria-hidden /> {tr("materiel.ajouter_un_equipement", "Ajouter un équipement")}
            </Link>
          )}
          {canManage && (
            <Link href="/admin/materiel?tab=maintenances" className="btn-ghost !w-auto text-xs">
              <TriangleAlert size={15} aria-hidden /> {tr("materiel.signaler_une_panne", "Signaler une panne")}
            </Link>
          )}
          <Link href="/admin/materiel" className="btn-ghost !w-auto text-xs">
            {tr("materiel.gerer_le_materiel", "Gérer le matériel")} <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
      </div>

      <StatTiles />

      <div className="grid gap-4 lg:grid-cols-2">
        {canValidate && <PendingReservations />}
        <OverdueReservations />
        {canReserve && <MyUpcomingReservations />}
        <ActiveMaintenances />
        <MaintenanceDue />
        {canTransfers && <TransfersInTransit />}
      </div>
    </section>
  );
}
