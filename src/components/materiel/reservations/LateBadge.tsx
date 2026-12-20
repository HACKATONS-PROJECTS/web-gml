"use client";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/materiel/ui";
import { tr } from "@/lib/i18n-core";

/** Badge « En retard » (réservation validée ou en cours dont la date de fin est dépassée). */
export function LateBadge({ late }: { late: boolean }) {
  if (!late) return null;
  return (
    <Badge tone="danger">
      <AlertTriangle size={12} aria-hidden /> {tr("materiel.en_retard", "En retard")}
    </Badge>
  );
}
