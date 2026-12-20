"use client";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/materiel/cn";
import { PAGE_SIZE } from "@/lib/materiel/api/client";
import { Button } from "./Button";
import { EmptyState } from "./EmptyState";
import { Skeleton } from "./Spinner";
import { tr } from "@/lib/i18n-core";

export type Column<T> = {
  /** Identifiant unique de la colonne. */
  key: string;
  header: ReactNode;
  /** Rendu de la cellule (par défaut : row[key]). */
  cell?: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
  /** Masque la colonne sous md (écrans étroits). */
  hideOnMobile?: boolean;
};

export type DataTableProps<T> = {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  loading?: boolean;
  /** Contenu affiché quand rows est vide (défaut : « Aucun élément »). */
  empty?: ReactNode;
  onRowClick?: (row: T) => void;
  /** Légende accessible du tableau (lue par les lecteurs d'écran). */
  caption?: string;
  className?: string;
};

const ALIGN = { left: "text-left", right: "text-right", center: "text-center" };

/** Tableau simple : colonnes, chargement (squelettes), état vide, ligne cliquable. */
export function DataTable<T>({ columns, rows, rowKey, loading, empty, onRowClick, caption, className }: DataTableProps<T>) {
  const showSkeleton = loading && !rows?.length;
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full border-collapse text-xs">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-line bg-paper/60">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn(
                  "whitespace-nowrap px-3.5 py-3 text-xs font-semibold text-soft",
                  ALIGN[c.align ?? "left"],
                  c.hideOnMobile && "hidden md:table-cell",
                  c.className,
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody aria-busy={loading || undefined} className={cn(loading && rows?.length ? "opacity-60 transition-opacity" : undefined)}>
          {showSkeleton &&
            Array.from({ length: 5 }, (_, i) => (
              <tr key={`sk-${i}`} className="border-b border-line/70">
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-3.5 py-3.5", c.hideOnMobile && "hidden md:table-cell")}>
                    <Skeleton className="h-4 w-full max-w-40" />
                  </td>
                ))}
              </tr>
            ))}
          {!showSkeleton && rows?.length === 0 && (
            <tr>
              <td colSpan={columns.length}>{empty ?? <EmptyState title={tr("materiel.aucun_element", "Aucun élément")} />}</td>
            </tr>
          )}
          {!showSkeleton &&
            rows?.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn("border-b border-line/70 last:border-0 transition-colors", onRowClick && "cursor-pointer hover:bg-sand/30")}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-3.5 py-3.5 align-middle text-ink", ALIGN[c.align ?? "left"], c.hideOnMobile && "hidden md:table-cell", c.className)}>
                    {c.cell ? c.cell(row) : String((row as Record<string, unknown>)[c.key] ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

export type PaginationProps = {
  page: number;
  /** `count` de la réponse DRF. */
  count: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
  className?: string;
};

/** Pagination « Précédent / Suivant » pour une liste DRF (PAGE_SIZE = 20). */
export function Pagination({ page, count, onPageChange, pageSize = PAGE_SIZE, className }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (count <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(count, page * pageSize);
  return (
    <nav aria-label={tr("materiel.pagination", "Pagination")} className={cn("flex items-center justify-between gap-3 px-4 py-3 text-xs text-soft", className)}>
      <span className="tabular-nums">{tr("materiel.x_x_sur_x", { from, to, count }, "{from}–{to} sur {count}")}</span>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="secondary" onClick={() => onPageChange(page - 1)} disabled={page <= 1} icon={<ChevronLeft size={14} aria-hidden />}>
          {tr("materiel.precedent", "Précédent")}</Button>
        <span className="tabular-nums" aria-current="page">{page} / {pages}</span>
        <Button size="sm" variant="secondary" onClick={() => onPageChange(page + 1)} disabled={page >= pages}>
          {tr("materiel.suivant", "Suivant")}{" "}<ChevronRight size={14} aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
