import { getDateLocale, tr } from "@/lib/i18n-core";
// Format fixe jj/mm/aaaa (évite les écarts d'hydratation liés à la locale du serveur).
export const fmtDate = (iso: string | null | undefined) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "—");

/** « il y a 5 min », « hier »… (calculé côté navigateur, à n'utiliser que dans du contenu rendu après interaction). */
export function fmtRelative(iso: string): string {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(getDateLocale(), { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unit, secs] of steps) if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
  return tr("labels.time.justNow");
}
