import { statusMeta, type StatusKind } from "@/lib/materiel/status";
import { Badge } from "./Badge";

/**
 * Statut du module → libellé FR + couleur (src/lib/status.ts).
 * kind : equipement | reservation | maintenance | maintenanceType | transfert | checklistType | checklistEtat
 * ex. <StatusBadge kind="reservation" value={r.statut} />
 */
export function StatusBadge({ kind, value, className }: { kind: StatusKind; value: string | null | undefined; className?: string }) {
  const { label, tone } = statusMeta(kind, value);
  return <Badge tone={tone} dot className={className}>{label}</Badge>;
}
