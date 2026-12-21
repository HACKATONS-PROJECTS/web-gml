"use client";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { tr } from "@/lib/i18n-core";

/** Taille d'une page dans les tableaux (identique au PAGE_SIZE de l'API : 20). */
export const TABLE_PAGE_SIZE = 20;

/**
 * Pagination d'affichage d'une liste déjà chargée en entier. `resetKey` : valeur qui change quand les filtres changent
 * (on revient alors à la page 1). Les totaux affichés viennent de la liste complète, jamais d'une page tronquée.
 */
export function usePaged<T>(items: T[], resetKey = "", pageSize = TABLE_PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const [prevKey, setPrevKey] = useState(resetKey);
  if (prevKey !== resetKey) {
    setPrevKey(resetKey);
    setPage(1);
  }
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pages);
  const pageItems = useMemo(() => items.slice((current - 1) * pageSize, current * pageSize), [items, current, pageSize]);
  return { pageItems, page: current, pages, total: items.length, pageSize, setPage };
}

type Props = { page: number; pages: number; total: number; pageSize?: number; onChange: (page: number) => void; className?: string };

/** Barre « 1–20 sur 134 · Précédent · Page 1 / 7 · Suivant » (masquée quand tout tient sur une page). */
export function TablePager({ page, pages, total, pageSize = TABLE_PAGE_SIZE, onChange, className = "" }: Props) {
  if (total <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav aria-label={tr("common.pager.label")} className={`flex flex-wrap items-center justify-between gap-3 border-t border-line px-3.5 py-3 text-xs text-soft ${className}`}>
      <span className="tabular-nums" aria-live="polite">{tr("common.pager.range", { from, to, total })}</span>
      <div className="flex items-center gap-2">
        <button type="button" className="btn-ghost !w-auto !min-h-8 !px-3 text-xs" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft size={14} aria-hidden /> {tr("common.pager.previous")}
        </button>
        <span className="tabular-nums" aria-current="page">{tr("common.pager.page", { page, pages })}</span>
        <button type="button" className="btn-ghost !w-auto !min-h-8 !px-3 text-xs" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          {tr("common.pager.next")} <ChevronRight size={14} aria-hidden />
        </button>
      </div>
    </nav>
  );
}

/** Numéro de page d'une liste paginée côté serveur ; revient à 1 quand `resetKey` (filtres) change. */
export function usePageState(resetKey = "") {
  const [page, setPage] = useState(1);
  const [prevKey, setPrevKey] = useState(resetKey);
  if (prevKey !== resetKey) {
    setPrevKey(resetKey);
    setPage(1);
  }
  return [page, setPage] as const;
}
