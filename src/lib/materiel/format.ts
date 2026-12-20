// Formats dépendant de la langue courante (FR/EN). Fuseau fixé (Afrique/Douala) pour éviter les écarts serveur/navigateur à l'hydratation.
import { getDateLocale, getLocale, tr } from "@/lib/i18n-core";

const TZ = "Africa/Douala";

// Les formateurs Intl sont coûteux à créer : un par (type, langue).
const cache = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat>();
function dtf(kind: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const loc = getDateLocale();
  const k = `d:${kind}:${loc}`;
  let f = cache.get(k) as Intl.DateTimeFormat | undefined;
  if (!f) cache.set(k, (f = new Intl.DateTimeFormat(loc, { ...opts, timeZone: TZ })));
  return f;
}
function nf(kind: string, opts?: Intl.NumberFormatOptions): Intl.NumberFormat {
  const loc = getDateLocale();
  const k = `n:${kind}:${loc}`;
  let f = cache.get(k) as Intl.NumberFormat | undefined;
  if (!f) cache.set(k, (f = new Intl.NumberFormat(loc, opts)));
  return f;
}
const dateFmt = () => dtf("date", { day: "2-digit", month: "2-digit", year: "numeric" });
const dateLongFmt = () => dtf("long", { day: "numeric", month: "long", year: "numeric" });
const dateTimeFmt = () => dtf("datetime", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const moneyFmt = () => nf("money", { maximumFractionDigits: 0 });
const numberFmt = () => nf("number");

function parse(v: string | Date | null | undefined): Date | null {
  if (!v) return null;
  // « aaaa-mm-jj » seul : midi UTC pour ne jamais changer de jour selon le fuseau.
  const d = typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00Z`) : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** 17/11/2026 (FR) ou 11/17/2026 (EN) — « — » si vide. */
export const fmtDate = (v: string | Date | null | undefined) => (parse(v) ? dateFmt().format(parse(v)!) : "—");
/** 17 novembre 2026 */
export const fmtDateLong = (v: string | Date | null | undefined) => (parse(v) ? dateLongFmt().format(parse(v)!) : "—");
/** 17/11/2026 14:30 */
export const fmtDateTime = (v: string | Date | null | undefined) => (parse(v) ? dateTimeFmt().format(parse(v)!).replace(",", "") : "—");
/** « 17/11/2026 → 20/11/2026 » */
export const fmtPeriod = (a: string | null | undefined, b: string | null | undefined) => `${fmtDate(a)} → ${fmtDate(b)}`;

/** 125 000 FCFA — accepte les décimaux Django en chaîne. */
export function fmtFCFA(v: number | string | null | undefined): string {
  if (v === null || v === undefined || v === "") return "—";
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? `${moneyFmt().format(n)} FCFA` : "—";
}

export const fmtNumber = (v: number | null | undefined) => (v === null || v === undefined ? "—" : numberFmt().format(v));

/** « dans 3 jours », « il y a 2 h »… (à n'utiliser que côté client : dépend de l'heure courante). */
export function fmtRelative(v: string | Date): string {
  const d = parse(v);
  if (!d) return "—";
  const diff = (d.getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(getDateLocale(), { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unit, secs] of steps) if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
  return tr("materiel.a_l_instant", "à l’instant");
}

/** Convertit une valeur <input type="datetime-local"> (heure locale) en ISO pour l'API. */
export const localInputToIso = (v: string) => (v ? new Date(v).toISOString() : "");

/** Convertit un ISO en valeur pour <input type="datetime-local">. */
export function isoToLocalInput(iso: string | null | undefined): string {
  const d = parse(iso);
  if (!d) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Nom complet « Prénom Nom ». */
export const fullName = (u: { prenom?: string; nom?: string } | null | undefined) =>
  [u?.prenom, u?.nom].filter(Boolean).join(" ") || "—";

/** Pluriel selon la langue : en français 0 et 1 sont au singulier, en anglais seul 1 l'est. `{n}` = nombre formaté. */
export function trn(n: number, key: string, one: string, other: string, params: Record<string, string | number> = {}): string {
  const single = getLocale() === "en" ? n === 1 : n <= 1;
  return tr(`${key}_${single ? "one" : "other"}`, { n: fmtNumber(n), ...params }, single ? one : other);
}
