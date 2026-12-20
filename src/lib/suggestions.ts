import { tr } from "@/lib/i18n-core";
import type { SuggestionStatut } from "@/lib/api/suggestions";

// Statuts présentés au personnel : on dit ce qu'il advient de chaque remontée (retour obligatoire du cahier des charges)
export const SUGGESTION_STATUS: Record<SuggestionStatut, { label: string; chip: string; done: boolean }> = {
  nouvelle: { get label() { return tr("labels.suggestionStatus.nouvelle"); }, chip: "bg-sky-50 text-sky-800 ring-sky-200", done: false },
  en_etude: { get label() { return tr("labels.suggestionStatus.en_etude"); }, chip: "bg-amber-50 text-accent-dark ring-amber-200", done: false },
  acceptee: { get label() { return tr("labels.suggestionStatus.acceptee"); }, chip: "bg-emerald-50 text-emerald-800 ring-emerald-200", done: true },
  realisee: { get label() { return tr("labels.suggestionStatus.realisee"); }, chip: "bg-emerald-100 text-emerald-900 ring-emerald-300", done: true },
  refusee: { get label() { return tr("labels.suggestionStatus.refusee"); }, chip: "bg-stone-100 text-stone-700 ring-stone-200", done: true },
};
export const suggestionStatus = (s: string) => SUGGESTION_STATUS[s as SuggestionStatut] ?? SUGGESTION_STATUS.nouvelle;
export const PROCESS_CHOICES: SuggestionStatut[] = ["en_etude", "acceptee", "realisee", "refusee"];

/** Le nom affiché : jamais l'identité d'une suggestion anonyme (l'API préfixe aussi un emoji qu'on retire). */
export const authorLabel = (s: { est_anonyme: boolean; auteur_nom: string }) =>
  s.est_anonyme ? tr("labels.anonymous") : s.auteur_nom.replace(/^\p{Extended_Pictographic}\s*/u, "") || "—";
