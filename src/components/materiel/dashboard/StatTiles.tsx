"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { AlertOctagon, CheckCircle2, Package, RefreshCw, Truck, Wrench } from "lucide-react";
import { Skeleton } from "@/components/materiel/ui";
import type { EquipementEtat } from "@/lib/materiel/api";
import { cn } from "@/lib/materiel/cn";
import { fmtNumber, trn } from "@/lib/materiel/format";
import { useEquipements } from "@/lib/materiel/queries";
import { combine, type QueryState } from "./Panel";
import { tr } from "@/lib/i18n-core";

const count = (etat?: EquipementEtat) => ({ ...(etat ? { etat } : {}), page: 1 });

/** Compteurs du parc : une requête paginée (page 1) par état, on ne lit que `count`. */
export function StatTiles() {
  const total = useEquipements(count());
  const dispo = useEquipements(count("disponible"));
  const reserve = useEquipements(count("reserve"));
  const mission = useEquipements(count("en_mission"));
  const maint = useEquipements(count("en_maintenance"));
  const hs = useEquipements(count("hors_service"));

  const sorties = combine(reserve, mission);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
      <Tile label={tr("materiel.total_equipements", "Total équipements")} icon={<Package size={18} />} href="/admin/materiel" q={total} value={total.data?.count} className="col-span-2 sm:col-span-1" />
      <Tile label={tr("materiel.disponibles", "Disponibles")} icon={<CheckCircle2 size={18} />} tone="text-success" href="/admin/materiel?tab=equipements&etat=disponible" q={dispo} value={dispo.data?.count} total={total.data?.count} />
      <Tile
        label={tr("materiel.reserves_en_mission", "Réservés / en mission")}
        icon={<Truck size={18} />}
        tone="text-accent-fg"
        href="/admin/materiel?tab=equipements&etat=en_mission"
        q={sorties}
        value={reserve.data && mission.data ? reserve.data.count + mission.data.count : undefined}
        hint={reserve.data && mission.data ? `${trn(reserve.data.count, "materiel.n_reserves", "{n} réservé", "{n} réservés")} · ${trn(mission.data.count, "materiel.n_sortis", "{n} sorti", "{n} sortis")}` : undefined}
      />
      <Tile label={tr("materiel.en_maintenance", "En maintenance")} icon={<Wrench size={18} />} tone="text-warning" href="/admin/materiel?tab=equipements&etat=en_maintenance" q={maint} value={maint.data?.count} total={total.data?.count} />
      <Tile label={tr("materiel.hors_service", "Hors service")} icon={<AlertOctagon size={18} />} tone="text-danger" href="/admin/materiel?tab=equipements&etat=hors_service" q={hs} value={hs.data?.count} total={total.data?.count} />
    </div>
  );
}

function Tile({ label, icon, tone, href, q, value, total, hint, className }: {
  label: string; icon: ReactNode; tone?: string; href: string; q: QueryState; value: number | undefined; total?: number; hint?: string; className?: string;
}) {
  const box = "rounded-2xl border border-line bg-white/90 p-4 shadow-xs";
  const head = (
    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-soft">
      <span>{label}</span>
      <span aria-hidden className={tone ?? "text-fg-subtle"}>{icon}</span>
    </div>
  );

  if (q.isError) {
    return (
      <div className={cn(box, className)} role="alert">
        {head}
        <div className="mt-2 font-display text-3xl font-bold text-soft">—</div>
        <button
          type="button"
          onClick={() => q.refetch()}
          disabled={q.isFetching}
          className="mt-1 inline-flex items-center gap-1 rounded text-xs text-danger hover:underline disabled:opacity-60"
        >
          <RefreshCw size={12} aria-hidden className={q.isFetching ? "animate-spin" : ""} /> {tr("materiel.erreur_reessayer", "Erreur · Réessayer")}</button>
      </div>
    );
  }

  const pct = value !== undefined && total ? Math.round((value / total) * 100) : undefined;
  return (
    <Link href={href} className={cn(box, "block transition-colors hover:border-accent/40 hover:bg-white", className)}>
      {head}
      <div className="mt-2 font-display text-3xl font-bold tabular-nums text-accent-dark">
        {value === undefined ? <Skeleton className="h-8 w-14" /> : fmtNumber(value)}
      </div>
      <div className="mt-1 min-h-4 text-[11px] text-soft">
        {hint ?? (pct !== undefined ? tr("materiel.x_du_parc", { pct }, "{pct} % du parc") : "")}
      </div>
    </Link>
  );
}
