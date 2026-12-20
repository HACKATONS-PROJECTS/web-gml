import { getDateLocale, tr } from "@/lib/i18n-core";
import type { EvenementItem, EvenementType } from "@/lib/api/calendar";
import type { Tache } from "@/lib/api/taches";

// Une couleur par type d'activité (cahier des charges : missions, projets, réunions, formations, publications…)
export const EVENT_TYPES: Record<EvenementType, { label: string; chip: string; dot: string }> = {
  reunion: { get label() { return tr("labels.eventTypes.reunion"); }, chip: "bg-sky-50 text-sky-900 ring-sky-200", dot: "bg-sky-500" },
  mission: { get label() { return tr("labels.eventTypes.mission"); }, chip: "bg-emerald-50 text-emerald-900 ring-emerald-200", dot: "bg-emerald-500" },
  projet: { get label() { return tr("labels.eventTypes.projet"); }, chip: "bg-indigo-50 text-indigo-900 ring-indigo-200", dot: "bg-indigo-500" },
  formation: { get label() { return tr("labels.eventTypes.formation"); }, chip: "bg-violet-50 text-violet-900 ring-violet-200", dot: "bg-violet-500" },
  atelier: { get label() { return tr("labels.eventTypes.atelier"); }, chip: "bg-violet-50 text-violet-900 ring-violet-200", dot: "bg-violet-500" },
  evenement_interne: { get label() { return tr("labels.eventTypes.evenement_interne"); }, chip: "bg-rose-50 text-rose-900 ring-rose-200", dot: "bg-rose-500" },
  conge: { get label() { return tr("labels.eventTypes.conge"); }, chip: "bg-stone-100 text-stone-700 ring-stone-200", dot: "bg-stone-400" },
  autre: { get label() { return tr("labels.eventTypes.autre"); }, chip: "bg-teal-50 text-teal-900 ring-teal-200", dot: "bg-teal-500" },
};
export const eventType = (t: string) => EVENT_TYPES[t as EvenementType] ?? EVENT_TYPES.autre;

// Calques affichables ensemble (« Mes échéances » : les tâches, qui ne sont pas des activités)
export type LayerId = "mission" | "projet" | "reunion" | "formation" | "interne" | "conge" | "taches";
export const LAYERS: { id: LayerId; label: string; types: EvenementType[] }[] = [
  { id: "mission", get label() { return tr("labels.layers.mission"); }, types: ["mission"] },
  { id: "projet", get label() { return tr("labels.layers.projet"); }, types: ["projet"] },
  { id: "reunion", get label() { return tr("labels.layers.reunion"); }, types: ["reunion"] },
  { id: "formation", get label() { return tr("labels.layers.formation"); }, types: ["formation", "atelier"] },
  { id: "interne", get label() { return tr("labels.layers.interne"); }, types: ["evenement_interne", "autre"] },
  { id: "conge", get label() { return tr("labels.layers.conge"); }, types: ["conge"] },
  { id: "taches", get label() { return tr("labels.layers.taches"); }, types: [] },
];
export const layerOf = (t: string): LayerId => LAYERS.find((l) => l.types.includes(t as EvenementType))?.id ?? "interne";

// ── Dates (semaine du lundi au dimanche, heure locale) ──
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const startOfWeek = (d: Date) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));
export const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
export const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Grille du mois : 6 semaines complètes à partir du lundi qui précède le 1er. */
export const monthGrid = (d: Date) => {
  const first = startOfWeek(startOfMonth(d));
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
};

/** Jours couverts par un événement (un événement sur plusieurs jours apparaît chaque jour). */
export function eventDays(startIso: string, endIso: string) {
  const days: Date[] = [];
  const end = startOfDay(new Date(endIso));
  for (let d = startOfDay(new Date(startIso)); d <= end && days.length < 62; d = addDays(d, 1)) days.push(d);
  return days;
}

export const fmtTime = (iso: string) => {
  const s = new Date(iso).toLocaleTimeString(getDateLocale(), { hour: "2-digit", minute: "2-digit" });
  return getDateLocale() === "fr-FR" ? s.replace(":", "h") : s;
};
export const fmtDayLong = (d: Date) => {
  const s = d.toLocaleDateString(getDateLocale(), { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
/** Jours abrégés du lundi au dimanche, dans la langue courante. */
export const weekdays = () => tr("labels.weekdaysShort").split(",");

// ── Organisation de l'affichage ──

/** Activité sur plusieurs jours (mission, projet, formation…) : affichée en bandeau plutôt que répétée chaque jour. */
export const isSpan = (e: EvenementItem) => !sameDay(new Date(e.date_debut), new Date(e.date_fin));

export interface Band {
  e: EvenementItem;
  /** Colonnes occupées dans la semaine (0 = lundi) */
  from: number;
  to: number;
  /** Le bandeau commence avant / continue après cette semaine */
  before: boolean;
  after: boolean;
  lane: number;
}

/** Bandeaux d'une semaine, rangés en lignes sans chevauchement (les plus longs d'abord). */
export function weekBands(weekStart: Date, spans: EvenementItem[]): Band[] {
  const weekEnd = addDays(weekStart, 6);
  const bands = spans
    .map((e) => {
      const s = startOfDay(new Date(e.date_debut));
      const f = startOfDay(new Date(e.date_fin));
      if (f < weekStart || s > weekEnd) return null;
      const from = s < weekStart ? 0 : Math.round((s.getTime() - weekStart.getTime()) / 86_400_000);
      const to = f > weekEnd ? 6 : Math.round((f.getTime() - weekStart.getTime()) / 86_400_000);
      return { e, from, to, before: s < weekStart, after: f > weekEnd, lane: 0 };
    })
    .filter((b): b is Band => b !== null)
    .sort((a, b) => a.from - b.from || b.to - b.from - (a.to - a.from));
  const lanes: number[] = []; // dernière colonne occupée par ligne
  for (const b of bands) {
    let lane = lanes.findIndex((last) => last < b.from);
    if (lane === -1) lane = lanes.length;
    lanes[lane] = b.to;
    b.lane = lane;
  }
  return bands;
}

/** Tâche en retard : échéance passée et pas encore validée. */
export const isOverdue = (t: Tache, now: Date) => t.statut !== "terminee" && !!t.echeance && new Date(t.echeance) < now;
