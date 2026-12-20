import { cn } from "@/lib/materiel/cn";
import { tr } from "@/lib/i18n-core";

/** Indicateur de chargement. `label` est lu par les lecteurs d'écran. */
export function Spinner({ size = 16, className, label = tr("materiel.chargement", "Chargement…") }: { size?: number; className?: string; label?: string }) {
  return (
    <span role="status" className={cn("inline-flex items-center", className)}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="animate-spin" aria-hidden>
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Bloc gris animé en attendant le contenu. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-surface-3", className ?? "h-4 w-full")} />;
}
