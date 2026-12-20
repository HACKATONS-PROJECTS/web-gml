"use client";
import { getDateLocale } from "@/lib/i18n-core";
import React from "react";
import { Award, Trophy, Sparkles, Flame, Target, Compass, Star, Shield } from "lucide-react";
import { STATUT_LABELS, type StatutContenu } from "@/lib/api/gamification";

/** Éléments partagés par l'espace joueur (/animation) et l'administration (/admin/animation). */

export const BADGE_ICONS = ["Award", "Trophy", "Sparkles", "Flame", "Target", "Compass", "Star", "Shield"] as const;

export function getBadgeIcon(iconName: string, size = 20) {
  switch (iconName?.toLowerCase()) {
    case "trophy":
      return <Trophy size={size} />;
    case "sparkles":
      return <Sparkles size={size} />;
    case "flame":
      return <Flame size={size} />;
    case "target":
      return <Target size={size} />;
    case "compass":
      return <Compass size={size} />;
    case "star":
      return <Star size={size} />;
    case "shield":
      return <Shield size={size} />;
    case "award":
    default:
      return <Award size={size} />;
  }
}

const STATUT_CLASSES: Record<StatutContenu, string> = {
  brouillon: "bg-stone-100 text-stone-700",
  en_attente: "bg-sky-50 text-sky-800",
  valide: "bg-emerald-50 text-emerald-800",
  rejete: "bg-rose-50 text-rose-700",
};

export function StatutTag({ statut }: { statut: StatutContenu }) {
  return <span className={`tag ${STATUT_CLASSES[statut] ?? STATUT_CLASSES.brouillon}`}>{STATUT_LABELS[statut] ?? statut}</span>;
}

/** Message en ligne (erreur ou confirmation) : remplace les alert() du module. */
export function InlineMessage({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: React.ReactNode }) {
  if (!children) return null;
  const cls =
    tone === "error"
      ? "border-rose-200 bg-rose-50 text-rose-700"
      : tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : "border-line bg-paper/70 text-soft";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded border p-2.5 text-xs ${cls}`}>
      {children}
    </p>
  );
}

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon: React.ReactNode;
  count?: number;
}

export function TabBar<T extends string>({ tabs, active, onChange }: { tabs: TabItem<T>[]; active: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="flex gap-2 overflow-x-auto border-b border-line pb-1 scrollbar-none">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={active === t.id}
          onClick={() => onChange(t.id)}
          className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-2 pb-3 text-sm font-medium transition-colors ${
            active === t.id ? "border-ink font-semibold text-ink" : "border-transparent text-soft hover:text-ink"
          }`}
        >
          {t.icon} {t.label}
          {t.count !== undefined && ` (${t.count})`}
        </button>
      ))}
    </div>
  );
}

export const labelCls = "mb-1 block text-[13px] font-semibold text-ink";

/** <input type="datetime-local"> travaille en heure locale sans fuseau ; l'API en ISO. */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

export function formatDate(iso: string | null | undefined) {
  return iso ? new Date(iso).toLocaleDateString(getDateLocale(), { day: "numeric", month: "short", year: "numeric" }) : "";
}
