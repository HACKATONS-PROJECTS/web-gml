"use client";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Badge, StatusBadge, type Column } from "@/components/materiel/ui";
import type { Reservation } from "@/lib/materiel/api/materiel";
import { fmtPeriod } from "@/lib/materiel/format";
import { tr } from "@/lib/i18n-core";

/** Badge « En retard » (validée/en cours et date de fin dépassée). */
export function LateBadge({ late }: { late: boolean }) {
  if (!late) return null;
  return (
    <Badge tone="danger">
      <AlertTriangle size={12} aria-hidden /> {tr("materiel.en_retard", "En retard")}</Badge>
  );
}

/** Équipement + référence, lien vers la fiche (clic isolé du clic de ligne). */
export function EquipementCell({ r }: { r: Pick<Reservation, "equipement" | "equipement_nom" | "equipement_reference"> }) {
  return (
    <div className="min-w-0">
      <Link
        href={`/materiel/equipements/${r.equipement}`}
        onClick={(e) => e.stopPropagation()}
        className="font-medium text-fg hover:text-accent-fg hover:underline"
      >
        {r.equipement_nom}
      </Link>
      {r.equipement_reference && <div className="font-mono text-xs text-fg-subtle">{r.equipement_reference}</div>}
    </div>
  );
}

export function reservationColumns({ showDemandeur = true }: { showDemandeur?: boolean } = {}): Column<Reservation>[] {
  const cols: (Column<Reservation> | false)[] = [
    { key: "equipement", header: tr("materiel.equipement", "Équipement"), cell: (r) => <EquipementCell r={r} /> },
    showDemandeur && { key: "demandeur", header: tr("materiel.demandeur", "Demandeur"), hideOnMobile: true, cell: (r) => r.demandeur_nom || "—" },
    {
      key: "periode",
      header: tr("materiel.periode", "Période"),
      cell: (r) => <span className="whitespace-nowrap tabular-nums">{fmtPeriod(r.date_debut, r.date_fin)}</span>,
    },
    {
      key: "mission",
      header: tr("materiel.mission", "Mission"),
      hideOnMobile: true,
      cell: (r) => (r.mission_reference ? <span className="font-mono text-xs">{r.mission_reference}</span> : <span className="text-fg-subtle">—</span>),
    },
    {
      key: "statut",
      header: tr("materiel.statut", "Statut"),
      cell: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge kind="reservation" value={r.statut} />
          <LateBadge late={r.est_en_retard} />
        </div>
      ),
    },
  ];
  return cols.filter((c): c is Column<Reservation> => !!c);
}
