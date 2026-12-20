"use client";
import { useState, type ReactNode } from "react";
import { ArrowRight, CalendarRange, History, Truck, Wrench } from "lucide-react";
import { Badge, Card, EmptyState, ErrorState, Skeleton, StatusBadge } from "@/components/materiel/ui";
import { cn } from "@/lib/materiel/cn";
import { getErrorMessage } from "@/lib/materiel/api";
import { useEquipementHistory } from "@/lib/materiel/queries";
import { fmtDate, fmtDateTime, fmtFCFA, fmtPeriod } from "@/lib/materiel/format";
import { tr } from "@/lib/i18n-core";

type Tab = "reservations" | "maintenances" | "transferts";

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: "reservations", get label() { return tr("materiel.reservations", "Réservations"); }, icon: <CalendarRange size={14} aria-hidden /> },
  { id: "maintenances", get label() { return tr("materiel.maintenances", "Maintenances"); }, icon: <Wrench size={14} aria-hidden /> },
  { id: "transferts", get label() { return tr("materiel.transferts", "Transferts"); }, icon: <Truck size={14} aria-hidden /> },
];

function Row({ title, meta, status }: { title: ReactNode; meta: ReactNode; status: ReactNode }) {
  return (
    <li className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="text-sm font-medium text-fg">{title}</div>
        <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-fg-muted">{meta}</div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-1.5">{status}</div>
    </li>
  );
}

/** Historique (20 derniers de chaque type) en onglets. */
export function EquipementHistory({ id }: { id: string }) {
  const h = useEquipementHistory(id);
  const [tab, setTab] = useState<Tab>("reservations");
  const counts: Record<Tab, number | undefined> = {
    reservations: h.data?.reservations.length,
    maintenances: h.data?.maintenances.length,
    transferts: h.data?.transferts.length,
  };

  let body: ReactNode;
  if (h.isPending) {
    body = (
      <div className="space-y-3 p-5" aria-busy>
        {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}
      </div>
    );
  } else if (h.isError) {
    body = <div className="p-5"><ErrorState message={getErrorMessage(h.error)} onRetry={() => h.refetch()} retrying={h.isFetching} /></div>;
  } else if (tab === "reservations") {
    const rows = h.data.reservations;
    body = rows.length ? (
      <ul className="divide-y divide-border/60">
        {rows.map((r) => (
          <Row
            key={r.id_reservation}
            title={fmtPeriod(r.date_debut, r.date_fin)}
            meta={
              <>
                <span>{tr("materiel.demandeur_x", { v: r.demandeur_nom || "—" }, "Demandeur : {v}")}</span>
                {r.mission_reference && <span>{tr("materiel.mission_x", { mission_reference: r.mission_reference }, "Mission : {mission_reference}")}</span>}
                {r.date_sortie_reelle && <span>{tr("materiel.sortie_x", { date_sortie_reelle: fmtDateTime(r.date_sortie_reelle) }, "Sortie : {date_sortie_reelle}")}</span>}
                {r.date_retour_reelle && <span>{tr("materiel.retour_x", { date_retour_reelle: fmtDateTime(r.date_retour_reelle) }, "Retour : {date_retour_reelle}")}</span>}
                {r.motif && <span className="truncate">« {r.motif} »</span>}
              </>
            }
            status={
              <>
                {r.est_en_retard && <Badge tone="danger">{tr("materiel.en_retard", "En retard")}</Badge>}
                <StatusBadge kind="reservation" value={r.statut} />
              </>
            }
          />
        ))}
      </ul>
    ) : (
      <EmptyState icon={<CalendarRange size={22} />} title={tr("materiel.aucune_reservation", "Aucune réservation")} description={tr("materiel.cet_equipement_n_a_pas_encore_ete", "Cet équipement n’a pas encore été réservé.")} />
    );
  } else if (tab === "maintenances") {
    const rows = h.data.maintenances;
    body = rows.length ? (
      <ul className="divide-y divide-border/60">
        {rows.map((m) => (
          <Row
            key={m.id_maintenance}
            title={m.description_panne || "Maintenance"}
            meta={
              <>
                <span>{tr("materiel.signalee_le_x", { date_signalement: fmtDate(m.date_signalement) }, "Signalée le {date_signalement}")}</span>
                {m.signale_par_nom && <span>{tr("materiel.par_x", { signale_par_nom: m.signale_par_nom }, "par {signale_par_nom}")}</span>}
                {m.date_fin_traitement && <span>{tr("materiel.terminee_le_x", { date_fin_traitement: fmtDate(m.date_fin_traitement) }, "Terminée le {date_fin_traitement}")}</span>}
                {m.prestataire && <span>{tr("materiel.prestataire_x", { prestataire: m.prestataire }, "Prestataire : {prestataire}")}</span>}
                {m.cout && <span>{tr("materiel.cout_x", { cout: fmtFCFA(m.cout) }, "Coût : {cout}")}</span>}
              </>
            }
            status={
              <>
                <StatusBadge kind="maintenanceType" value={m.type_maintenance} />
                <StatusBadge kind="maintenance" value={m.statut} />
              </>
            }
          />
        ))}
      </ul>
    ) : (
      <EmptyState icon={<Wrench size={22} />} title={tr("materiel.aucune_maintenance", "Aucune maintenance")} description={tr("materiel.aucune_intervention_enregistree", "Aucune intervention enregistrée.")} />
    );
  } else {
    const rows = h.data.transferts;
    body = rows.length ? (
      <ul className="divide-y divide-border/60">
        {rows.map((t) => (
          <Row
            key={t.id_transfert}
            title={
              <span className="inline-flex flex-wrap items-center gap-1.5">
                {t.site_origine_nom || "—"} <ArrowRight size={14} aria-label={tr("materiel.vers", "vers")} className="text-fg-subtle" /> {t.site_destination_nom || "—"}
              </span>
            }
            meta={
              <>
                <span>{tr("materiel.demande_le_x", { date_demande: fmtDate(t.date_demande) }, "Demandé le {date_demande}")}</span>
                {t.demandeur_nom && <span>{tr("materiel.par_x_2", { demandeur_nom: t.demandeur_nom }, "par {demandeur_nom}")}</span>}
                {t.date_transit && <span>{tr("materiel.expedie_le_x", { date_transit: fmtDate(t.date_transit) }, "Expédié le {date_transit}")}</span>}
                {t.date_reception && <span>{tr("materiel.recu_le_x", { date_reception: fmtDate(t.date_reception) }, "Reçu le {date_reception}")}</span>}
                {t.motif && <span className="truncate">« {t.motif} »</span>}
              </>
            }
            status={<StatusBadge kind="transfert" value={t.statut} />}
          />
        ))}
      </ul>
    ) : (
      <EmptyState icon={<Truck size={22} />} title={tr("materiel.aucun_transfert", "Aucun transfert")} description={tr("materiel.cet_equipement_n_a_jamais_change_de", "Cet équipement n’a jamais changé de site.")} />
    );
  }

  return (
    <Card
      padded={false}
      title={<span className="inline-flex items-center gap-2"><History size={16} aria-hidden /> {tr("materiel.historique", "Historique")}</span>}
      description={tr("materiel.les_20_derniers_mouvements_de_chaque", "Les 20 derniers mouvements de chaque type.")}
    >
      <div role="tablist" aria-label={tr("materiel.type_d_historique", "Type d’historique")} className="flex gap-1 overflow-x-auto border-b border-border px-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`hist-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="hist-panel"
            onClick={() => setTab(t.id)}
            className={cn(
              "-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm transition-colors",
              tab === t.id ? "border-accent-fg font-medium text-fg" : "border-transparent text-fg-muted hover:text-fg",
            )}
          >
            {t.icon}
            {t.label}
            {counts[t.id] !== undefined && <span className="rounded-full bg-surface-2 px-1.5 text-xs tabular-nums text-fg-subtle">{counts[t.id]}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="hist-panel" aria-labelledby={`hist-tab-${tab}`}>
        {body}
      </div>
    </Card>
  );
}
