"use client";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlarmClock, CalendarCheck, CalendarClock, ClipboardCheck, Truck, Wrench } from "lucide-react";
import { Badge, StatusBadge } from "@/components/materiel/ui";
import { fetchAll, type Reservation } from "@/lib/materiel/api";
import { fmtDate, fmtDateTime, fmtNumber, fmtPeriod, fmtRelative, trn } from "@/lib/materiel/format";
import { qk, useEquipementsAll, useMaintenances, useMyReservations, useReservations, useTransferts } from "@/lib/materiel/queries";
import { combine, Panel, PanelRow } from "./Panel";
import { tr } from "@/lib/i18n-core";

const MAX = 5;
// ───────── Réservations à valider ─────────
export function PendingReservations() {
  const q = useReservations({ statut: "demandee" });
  const rows = q.data?.results ?? [];
  return (
    <Panel
      title={tr("materiel.a_valider", "À valider")}
      icon={<ClipboardCheck size={16} />}
      count={q.data?.count}
      countTone="warning"
      href="/admin/materiel?tab=reservations&statut=demandee"
      query={q}
      isEmpty={rows.length === 0}
      emptyTitle={tr("materiel.aucune_demande_en_attente", "Aucune demande en attente")}
      emptyDescription={tr("materiel.les_nouvelles_demandes_de_reservation", "Les nouvelles demandes de réservation apparaîtront ici.")}
    >
      {rows.slice(0, MAX).map((r) => (
        <PanelRow
          key={r.id_reservation}
          href={`/admin/materiel/reservations/${r.id_reservation}`}
          title={r.equipement_nom}
          subtitle={`${r.demandeur_nom ?? "—"} · ${fmtPeriod(r.date_debut, r.date_fin)}`}
          aside={<span className="text-xs text-fg-subtle">{fmtRelative(r.date_creation)}</span>}
        />
      ))}
    </Panel>
  );
}

// ───────── Réservations en retard ─────────
// Les retards ont une date_debut ancienne : avec le tri « -date_debut » ils peuvent être au-delà de la page 1,
// d'où un chargement de toutes les pages validee + en_cours (clé sous qk.reservations.all → invalidée par les actions).
const RES_URL = "/materiel_et_logistique/reservations";
export function OverdueReservations() {
  const q = useQuery({
    queryKey: [...qk.reservations.all, "dashboard", "en-retard"],
    queryFn: async () => {
      const [validees, enCours] = await Promise.all([
        fetchAll<Reservation>(RES_URL, { statut: "validee" }),
        fetchAll<Reservation>(RES_URL, { statut: "en_cours" }),
      ]);
      return [...validees, ...enCours].filter((r) => r.est_en_retard).sort((a, b) => a.date_fin.localeCompare(b.date_fin));
    },
  });
  const rows = q.data ?? [];
  return (
    <Panel
      title={tr("materiel.en_retard", "En retard")}
      icon={<AlarmClock size={16} />}
      count={rows.length}
      countTone="danger"
      href="/admin/materiel?tab=reservations"
      query={q}
      isEmpty={rows.length === 0}
      emptyTitle={tr("materiel.aucun_retard", "Aucun retard")}
      emptyDescription={tr("materiel.tous_les_retours_prevus_sont_a_l_heure", "Tous les retours prévus sont à l’heure.")}
    >
      {rows.slice(0, MAX).map((r) => (
        <PanelRow
          key={r.id_reservation}
          href={`/admin/materiel/reservations/${r.id_reservation}`}
          title={r.equipement_nom}
          subtitle={tr("materiel.x_retour_prevu_x", { v: r.demandeur_nom ?? "—", date_fin: fmtDateTime(r.date_fin) }, "{v} · retour prévu {date_fin}")}
          aside={
            <>
              <StatusBadge kind="reservation" value={r.statut} />
              <span className="text-xs text-danger">{fmtRelative(r.date_fin)}</span>
            </>
          }
        />
      ))}
    </Panel>
  );
}

// ───────── Mes réservations à venir ─────────
export function MyUpcomingReservations() {
  const q = useMyReservations();
  // Heure de référence figée au montage (le bloc est rendu côté client uniquement).
  const [now] = useState(() => new Date().toISOString());
  const rows = useMemo(
    () =>
      (q.data ?? [])
        .filter((r) => ["demandee", "validee", "en_cours"].includes(r.statut) && r.date_fin >= now)
        .sort((a, b) => a.date_debut.localeCompare(b.date_debut)),
    [q.data, now],
  );
  return (
    <Panel
      title={tr("materiel.mes_reservations_a_venir", "Mes réservations à venir")}
      icon={<CalendarCheck size={16} />}
      count={rows.length}
      countTone="info"
      href="/admin/materiel?tab=reservations"
      query={q}
      isEmpty={rows.length === 0}
      emptyTitle={tr("materiel.aucune_reservation_a_venir", "Aucune réservation à venir")}
      emptyDescription={tr("materiel.reservez_du_materiel_pour_vos", "Réservez du matériel pour vos prochaines missions.")}
    >
      {rows.slice(0, MAX).map((r) => (
        <PanelRow
          key={r.id_reservation}
          href={`/admin/materiel/reservations/${r.id_reservation}`}
          title={r.equipement_nom}
          subtitle={`${fmtPeriod(r.date_debut, r.date_fin)}${r.mission_reference ? ` · ${r.mission_reference}` : ""}`}
          aside={
            <>
              <StatusBadge kind="reservation" value={r.statut} />
              {r.est_en_retard && <Badge tone="danger">{tr("materiel.en_retard", "En retard")}</Badge>}
            </>
          }
        />
      ))}
    </Panel>
  );
}

// ───────── Maintenances signalées / en cours ─────────
export function ActiveMaintenances() {
  const signale = useMaintenances({ statut: "signale" });
  const enCours = useMaintenances({ statut: "en_cours" });
  const q = combine(signale, enCours);
  const rows = [...(enCours.data?.results ?? []), ...(signale.data?.results ?? [])];
  const nS = signale.data?.count ?? 0;
  const nC = enCours.data?.count ?? 0;
  return (
    <Panel
      title={tr("materiel.maintenances", "Maintenances")}
      icon={<Wrench size={16} />}
      count={nS + nC}
      countTone="warning"
      href="/admin/materiel?tab=maintenances"
      query={q}
      isEmpty={rows.length === 0}
      emptyTitle={tr("materiel.aucune_maintenance_active", "Aucune maintenance active")}
      emptyDescription={tr("materiel.aucune_panne_signalee_ni_intervention", "Aucune panne signalée ni intervention en cours.")}
    >
      <li className="flex flex-wrap gap-2 px-5 py-2.5 text-xs text-fg-muted">
        <span>{trn(nS, "materiel.n_signalees", "{n} signalée", "{n} signalées")}</span>·<span>{tr("materiel.x_en_cours", { nC: fmtNumber(nC) }, "{nC} en cours")}</span>
      </li>
      {rows.slice(0, MAX).map((m) => (
        <PanelRow
          key={m.id_maintenance}
          href={`/admin/materiel?tab=maintenances`}
          title={m.equipement_nom}
          subtitle={m.description_panne || tr("materiel.signalee_le_x", { date_signalement: fmtDate(m.date_signalement) }, "Signalée le {date_signalement}")}
          aside={
            <>
              <StatusBadge kind="maintenance" value={m.statut} />
              <StatusBadge kind="maintenanceType" value={m.type_maintenance} />
            </>
          }
        />
      ))}
    </Panel>
  );
}

// ───────── Maintenances prévues à échéance ─────────
const ECHEANCE_JOURS = 14;
export function MaintenanceDue() {
  const q = useEquipementsAll();
  const rows = useMemo(
    () =>
      (q.data ?? [])
        .filter((e) => e.etat !== "hors_service" && e.prochaine_maintenance_jours !== null && e.prochaine_maintenance_jours <= ECHEANCE_JOURS)
        .sort((a, b) => a.prochaine_maintenance_jours! - b.prochaine_maintenance_jours!),
    [q.data],
  );
  return (
    <Panel
      title={tr("materiel.maintenance_prevue", "Maintenance prévue")}
      icon={<CalendarClock size={16} />}
      count={rows.length}
      countTone="warning"
      href="/admin/materiel"
      query={q}
      isEmpty={rows.length === 0}
      emptyTitle={tr("materiel.rien_a_prevoir", "Rien à prévoir")}
      emptyDescription={tr("materiel.aucune_maintenance_planifiee_dans_les", { ECHEANCE_JOURS }, "Aucune maintenance planifiée dans les {ECHEANCE_JOURS} prochains jours.")}
    >
      {rows.slice(0, MAX).map((e) => {
        const j = e.prochaine_maintenance_jours!;
        return (
          <PanelRow
            key={e.id_equipement}
            href={`/admin/materiel/${e.id_equipement}`}
            title={e.nom}
            subtitle={tr("materiel.xx_prevue_le_x", { reference: e.reference, v: e.site_nom ? ` · ${e.site_nom}` : "", prochaine_maintenance: fmtDate(e.prochaine_maintenance) }, "{reference}{v} · prévue le {prochaine_maintenance}")}
            aside={
              j < 0 ? <Badge tone="danger">{trn(-j, "materiel.depassee_de_n_jours", "Dépassée de {n} jour", "Dépassée de {n} jours")}</Badge>
                : j === 0 ? <Badge tone="danger">{tr("materiel.aujourd_hui", "Aujourd’hui")}</Badge>
                  : <Badge tone={j <= 3 ? "warning" : "neutral"}>{trn(j, "materiel.dans_n_jours", "Dans {n} jour", "Dans {n} jours")}</Badge>
            }
          />
        );
      })}
    </Panel>
  );
}

// ───────── Transferts en transit ─────────
export function TransfersInTransit() {
  const q = useTransferts({ statut: "en_transit" });
  const rows = q.data?.results ?? [];
  return (
    <Panel
      title={tr("materiel.transferts_en_transit", "Transferts en transit")}
      icon={<Truck size={16} />}
      count={q.data?.count}
      countTone="accent"
      href="/admin/materiel?tab=transferts&statut=en_transit"
      query={q}
      isEmpty={rows.length === 0}
      emptyTitle={tr("materiel.aucun_transfert_en_transit", "Aucun transfert en transit")}
      emptyDescription={tr("materiel.les_equipements_en_cours_d", "Les équipements en cours d’acheminement entre sites apparaîtront ici.")}
    >
      {rows.slice(0, MAX).map((t) => (
        <PanelRow
          key={t.id_transfert}
          href={`/admin/materiel/transferts/${t.id_transfert}`}
          title={t.equipement_nom}
          subtitle={`${t.site_origine_nom ?? "—"} → ${t.site_destination_nom ?? "—"}`}
          aside={<span className="text-xs text-fg-subtle">{t.date_transit ? `parti ${fmtRelative(t.date_transit)}` : fmtDate(t.date_demande)}</span>}
        />
      ))}
    </Panel>
  );
}
