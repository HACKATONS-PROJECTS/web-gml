"use client";
import { tr } from "@/lib/i18n-core";
import { AlertCircle, RefreshCw } from "lucide-react";
import type { UseQueryResult } from "@tanstack/react-query";
import { getErrorMessage } from "@/lib/api/client";
import DecoArches from "./DecoArches";

/** Gère les trois états d'une requête (chargement avec squelette, erreur avec « Réessayer », liste vide) ; sinon affiche les données. */
export default function QueryBoundary<T>({ query, children, empty }: { query: UseQueryResult<T>; children: (data: T) => React.ReactNode; empty?: string }) {
  if (query.isPending) {
    return (
      <div role="status" className="space-y-3 py-4">
        <span className="sr-only">{tr("common.loading")}</span>
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-12" style={{ opacity: 1 - i * 0.22 }} />)}
      </div>
    );
  }
  if (query.isError) {
    return (
      <div role="alert" className="my-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
        <span className="flex items-center gap-2"><AlertCircle size={16} aria-hidden /> {getErrorMessage(query.error)}</span>
        <button className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-red-300 bg-white px-3 font-semibold" onClick={() => query.refetch()} disabled={query.isFetching}>
          <RefreshCw size={14} className={query.isFetching ? "animate-spin" : ""} aria-hidden /> {tr("common.retry")}
        </button>
      </div>
    );
  }
  if (empty && Array.isArray(query.data) && query.data.length === 0)
    return (
      <div className="relative isolate py-8 text-center">
        <DecoArches className="left-1/2 top-2 -z-10 w-32 -translate-x-1/2 opacity-[0.16]" />
        <p className="pt-12 text-sm text-soft">{empty}</p>
      </div>
    );
  return <>{children(query.data)}</>;
}
