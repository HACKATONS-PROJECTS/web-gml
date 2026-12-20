// Cœur i18n sans dépendance React : utilisable dans lib/ et côté serveur.
import fr from "@/locales/fr.json";
import en from "@/locales/en.json";

export type Locale = "fr" | "en";

export const LOCALES: { code: Locale; label: string; flag: string }[] = [
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "en", label: "English", flag: "🇬🇧" },
];

export const DEFAULT_LOCALE: Locale = "fr";
export const STORAGE_KEY = "dokoti_lang";

export type TranslationDictionary = typeof fr;

export const dictionaries: Record<Locale, TranslationDictionary> = {
  fr,
  en,
};

export function getNestedValue(obj: any, path: string): string | undefined {
  if (!obj || typeof obj !== "object") return undefined;
  const parts = path.split(".");
  let current = obj;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return typeof current === "string" ? current : undefined;
}

export function interpolate(text: string, params?: Record<string, string | number | null | undefined>): string {
  if (!params) return text;
  return text.replace(/\{\{\s*(\w+)\s*\}\}|\{\s*(\w+)\s*\}/g, (match, key1, key2) => {
    const key = key1 || key2;
    const val = params[key];
    return val != null ? String(val) : match;
  });
}

// Langue courante au niveau module : permet de traduire / formater hors des composants
// (fonctions utilitaires de lib/). Mise à jour en même temps que l'état du provider,
// donc les composants qui se re-rendent au changement de langue lisent la bonne valeur.
let currentLocale: Locale = DEFAULT_LOCALE;

/** Appelé par le LanguageProvider à chaque changement de langue. */
export function setCurrentLocale(locale: Locale) {
  currentLocale = locale;
}

export function getLocale(): Locale {
  return currentLocale;
}

/** Locale BCP 47 pour Intl / toLocaleDateString. */
export function getDateLocale(locale: Locale = currentLocale): string {
  return locale === "en" ? "en-US" : "fr-FR";
}

/** Traduction hors React (utilitaires, constantes). Même signature que `t`. */
export function tr(
  key: string,
  paramsOrFallback?: Record<string, string | number | null | undefined> | string,
  fallback?: string
): string {
  let params: Record<string, string | number | null | undefined> | undefined;
  let defaultText: string | undefined;
  if (typeof paramsOrFallback === "string") defaultText = paramsOrFallback;
  else if (typeof paramsOrFallback === "object") {
    params = paramsOrFallback;
    defaultText = fallback;
  }
  let resolved = getNestedValue(dictionaries[currentLocale], key);
  if (resolved === undefined && currentLocale !== DEFAULT_LOCALE) resolved = getNestedValue(dictionaries[DEFAULT_LOCALE], key);
  return interpolate(resolved ?? defaultText ?? key, params);
}

