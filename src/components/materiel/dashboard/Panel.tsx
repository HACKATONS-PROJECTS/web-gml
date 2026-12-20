"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { Badge, Card, EmptyState, ErrorState, Skeleton } from "@/components/materiel/ui";
import { getErrorMessage } from "@/lib/materiel/api";
import type { Tone } from "@/lib/materiel/status";
import { tr } from "@/lib/i18n-core";

/** État minimal d'une requête (compatible UseQueryResult). */
export type QueryState = {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: () => unknown;
};

/** Combine plusieurs requêtes en un seul état de bloc. */
export function combine(...qs: QueryState[]): QueryState {
  const failed = qs.find((q) => q.isError);
  return {
    isPending: qs.some((q) => q.isPending),
    isError: !!failed,
    isFetching: qs.some((q) => q.isFetching),
    error: failed?.error ?? null,
    refetch: () => Promise.all(qs.filter((q) => q.isError).map((q) => q.refetch())),
  };
}

/** Bloc du tableau de bord : chargement / erreur / vide gérés indépendamment des autres blocs. */
export function Panel({
  title, icon, count, countTone = "neutral", href, hrefLabel = tr("materiel.tout_voir", "Tout voir"), query, isEmpty, emptyTitle, emptyDescription, children, className,
}: {
  title: string;
  icon: ReactNode;
  count?: number;
  countTone?: Tone;
  href?: string;
  hrefLabel?: string;
  query: QueryState;
  isEmpty: boolean;
  emptyTitle: string;
  emptyDescription?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card
      padded={false}
      className={className}
      title={
        <span className="flex items-center gap-2">
          <span aria-hidden className="text-fg-subtle">{icon}</span>
          {title}
          {count !== undefined && !query.isPending && !query.isError && count > 0 && <Badge tone={countTone}>{count}</Badge>}
        </span>
      }
      actions={
        href && (
          <Link href={href} className="inline-flex items-center gap-1 rounded text-xs font-semibold text-accent-dark hover:underline">
            {hrefLabel} <ArrowRight size={14} aria-hidden />
          </Link>
        )
      }
    >
      {query.isPending ? (
        <div className="space-y-3 p-5" aria-busy>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-4/5" />
        </div>
      ) : query.isError ? (
        <div className="p-5">
          <ErrorState message={getErrorMessage(query.error)} onRetry={() => query.refetch()} retrying={query.isFetching} />
        </div>
      ) : isEmpty ? (
        <EmptyState className="py-8" title={emptyTitle} description={emptyDescription} />
      ) : (
        <ul className="divide-y divide-line">{children}</ul>
      )}
    </Card>
  );
}

/** Ligne cliquable d'un bloc. */
export function PanelRow({ href, title, subtitle, aside }: { href: string; title: ReactNode; subtitle?: ReactNode; aside?: ReactNode }) {
  return (
    <li>
      <Link href={href} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-sand/30 focus-visible:bg-sand/30">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-ink">{title}</p>
          {subtitle && <p className="mt-0.5 truncate text-[11px] text-soft">{subtitle}</p>}
        </div>
        {aside && <div className="flex shrink-0 flex-col items-end gap-1 text-right">{aside}</div>}
        <ChevronRight size={16} aria-hidden className="shrink-0 text-fg-subtle transition-transform group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}
