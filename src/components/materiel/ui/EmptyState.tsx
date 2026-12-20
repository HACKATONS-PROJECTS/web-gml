import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { cn } from "@/lib/materiel/cn";
import { Button } from "./Button";
import { tr } from "@/lib/i18n-core";

export type EmptyStateProps = { icon?: ReactNode; title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string };

/** État vide (liste sans résultat, page à venir…). */
export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <div aria-hidden className="mb-3 rounded-full bg-paper p-3 text-soft">{icon ?? <Inbox size={22} />}</div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-md text-xs text-soft">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Erreur de chargement avec bouton « Réessayer » (ex. <ErrorState message={getErrorMessage(q.error)} onRetry={q.refetch} />). */
export function ErrorState({ message, onRetry, retrying, className }: { message: ReactNode; onRetry?: () => void; retrying?: boolean; className?: string }) {
  return (
    <div role="alert" className={cn("flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft px-4 py-3 text-xs text-danger", className)}>
      <span className="flex items-center gap-2"><AlertTriangle size={16} aria-hidden /> {message}</span>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={() => onRetry()} disabled={retrying} icon={<RefreshCw size={14} aria-hidden className={retrying ? "animate-spin" : ""} />}>
          {tr("materiel.reessayer", "Réessayer")}</Button>
      )}
    </div>
  );
}
