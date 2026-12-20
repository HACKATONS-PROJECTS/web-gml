import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Boutons à droite (ex. « Nouvel équipement »). */
  actions?: ReactNode;
  /** Lien retour (ex. { href: "/admin/materiel", label: "Équipements" }). */
  back?: { href: string; label: string };
};

/** En-tête de page : porte le seul <h1> de la page. */
export function PageHeader({ title, description, actions, back }: PageHeaderProps) {
  return (
    <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-soft hover:text-accent-dark">
            <ArrowLeft size={14} aria-hidden /> {back.label}
          </Link>
        )}
        <h1 className="font-display text-xl font-bold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 text-xs text-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
