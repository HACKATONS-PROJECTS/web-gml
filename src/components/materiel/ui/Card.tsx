import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/materiel/cn";

export type CardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  title?: ReactNode;
  description?: ReactNode;
  /** Boutons à droite de l'en-tête. */
  actions?: ReactNode;
  /** false = pas de marge intérieure (ex. tableau pleine largeur). */
  padded?: boolean;
};

/** Surface encadrée, avec en-tête facultatif. */
export function Card({ title, description, actions, padded = true, className, children, ...rest }: CardProps) {
  return (
    <section className={cn("rounded-2xl border border-line bg-white/90 shadow-xs", className)} {...rest}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-soft">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={padded ? "p-5" : undefined}>{children}</div>
    </section>
  );
}

/** Indicateur chiffré (tableau de bord). */
export function StatCard({ label, value, hint, icon, className }: { label: ReactNode; value: ReactNode; hint?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl border border-line bg-white/90 p-4 shadow-xs", className)}>
      <div className="flex items-center justify-between gap-2 text-xs text-soft">
        <span>{label}</span>
        {icon && <span aria-hidden className="text-fg-subtle">{icon}</span>}
      </div>
      <div className="mt-2 font-display text-2xl font-bold tabular-nums text-accent-dark">{value}</div>
      {hint && <div className="mt-1 text-xs text-fg-subtle">{hint}</div>}
    </div>
  );
}
