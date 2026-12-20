"use client";
// Petits éléments partagés par la liste, la fiche et le formulaire des équipements.
import { AlertTriangle, CalendarClock, Package } from "lucide-react";
import { Badge } from "@/components/materiel/ui";
import { cn } from "@/lib/materiel/cn";
import type { EquipementListItem } from "@/lib/materiel/api";
import { tr } from "@/lib/i18n-core";

/** Seuil (jours) en dessous duquel la prochaine maintenance est signalée. */
export const MAINTENANCE_ALERT_DAYS = 7;

/** Image principale : photo, sinon première image de la galerie. */
export const mainPhoto = (e: Pick<EquipementListItem, "photo_url" | "images">) =>
  e.photo_url || e.images?.find((i) => i.image_url)?.image_url || null;

/** Miniature carrée avec repli sur une icône. */
export function EquipementThumb({ src, alt, size = 40, className }: { src: string | null; alt: string; size?: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-2 text-fg-subtle", className)}
      style={{ width: size, height: size }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- médias Django servis hors next/image (pas de remotePatterns)
        <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <Package size={Math.round(size * 0.45)} aria-hidden />
      )}
    </span>
  );
}

/** Alerte de maintenance proche (≤ 7 j) ou dépassée ; rien sinon. */
export function MaintenanceAlert({ jours, compact }: { jours: number | null | undefined; compact?: boolean }) {
  if (jours === null || jours === undefined || jours > MAINTENANCE_ALERT_DAYS) return null;
  if (jours < 0) {
    const n = Math.abs(jours);
    return (
      <Badge tone="danger">
        <AlertTriangle size={12} aria-hidden />
        {compact ? `Maint. +${n} j` : `Maintenance en retard de ${n} jour${n > 1 ? "s" : ""}`}
      </Badge>
    );
  }
  const label = jours === 0 ? tr("materiel.aujourd_hui_2", "aujourd’hui") : `dans ${jours} jour${jours > 1 ? "s" : ""}`;
  return (
    <Badge tone="warning">
      <CalendarClock size={12} aria-hidden />
      {compact ? (jours === 0 ? tr("materiel.maint_auj", "Maint. auj.") : `Maint. ${jours} j`) : `Maintenance ${label}`}
    </Badge>
  );
}

/** Valeur ou tiret. */
export const orDash = (v: string | null | undefined) => (v && v.trim() ? v : "—");
