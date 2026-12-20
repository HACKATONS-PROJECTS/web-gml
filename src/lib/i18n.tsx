"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import {
  DEFAULT_LOCALE,
  STORAGE_KEY,
  dictionaries,
  getDateLocale,
  getNestedValue,
  interpolate,
  setCurrentLocale,
  type Locale,
} from "@/lib/i18n-core";

export { LOCALES, DEFAULT_LOCALE, getLocale, getDateLocale, tr, type Locale } from "@/lib/i18n-core";

interface LanguageContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: (key: string, paramsOrFallback?: Record<string, string | number | null | undefined> | string, fallback?: string) => string;
  /** Locale BCP 47 pour le formatage des dates/nombres. */
  dateLocale: string;
  isReady: boolean;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const [isReady, setIsReady] = useState(false);

  // Synchronisation avec localStorage côté client
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (saved && (saved === "fr" || saved === "en")) {
        setCurrentLocale(saved);
        setLocaleState(saved);
        document.documentElement.lang = saved;
      } else {
        const browserLang = navigator.language.slice(0, 2).toLowerCase();
        const initial = browserLang === "en" ? "en" : "fr";
        setCurrentLocale(initial);
        setLocaleState(initial);
        document.documentElement.lang = initial;
      }
    } catch {
      // Ignorer si localStorage n'est pas accessible
    } finally {
      setIsReady(true);
    }
  }, []);

  const setLocale = useCallback((newLocale: Locale) => {
    setCurrentLocale(newLocale);
    setLocaleState(newLocale);
    try {
      localStorage.setItem(STORAGE_KEY, newLocale);
      document.documentElement.lang = newLocale;
    } catch {
      // Ignorer
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "fr" ? "en" : "fr");
  }, [locale, setLocale]);

  const t = useCallback(
    (key: string, paramsOrFallback?: Record<string, string | number | null | undefined> | string, fallback?: string): string => {
      let params: Record<string, string | number | null | undefined> | undefined;
      let defaultText: string | undefined;

      if (typeof paramsOrFallback === "string") {
        defaultText = paramsOrFallback;
      } else if (typeof paramsOrFallback === "object") {
        params = paramsOrFallback;
        defaultText = fallback;
      }

      // 1. Chercher dans la langue courante
      let resolved = getNestedValue(dictionaries[locale], key);

      // 2. Si non trouvé, fallback vers la langue par défaut (fr)
      if (resolved === undefined && locale !== DEFAULT_LOCALE) {
        resolved = getNestedValue(dictionaries[DEFAULT_LOCALE], key);
      }

      // 3. Si toujours non trouvé, fallback vers fallback fourni ou clé brute
      if (resolved === undefined) {
        resolved = defaultText ?? key;
      }

      return interpolate(resolved, params);
    },
    [locale]
  );

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t,
      dateLocale: getDateLocale(locale),
      isReady,
    }),
    [locale, setLocale, toggleLocale, t, isReady]
  );

  // key={locale} : au changement de langue, l'arbre est remonté pour que tous les textes
  // (y compris ceux calculés hors React via tr() ou les libellés de lib/) soient recalculés.
  // Le cache React Query vit au-dessus de ce provider : les données ne sont pas rechargées.
  return (
    <LanguageContext.Provider value={value}>
      <React.Fragment key={locale}>{children}</React.Fragment>
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    // Fournit un fallback robuste si le composant est utilisé hors du Provider
    return {
      locale: DEFAULT_LOCALE,
      setLocale: () => {},
      toggleLocale: () => {},
      t: (key: string, paramsOrFallback?: Record<string, string | number | null | undefined> | string) => {
        if (typeof paramsOrFallback === "string") return paramsOrFallback;
        const resolved = getNestedValue(dictionaries[DEFAULT_LOCALE], key) ?? key;
        return interpolate(resolved, typeof paramsOrFallback === "object" ? paramsOrFallback : undefined);
      },
      dateLocale: getDateLocale(DEFAULT_LOCALE),
      isReady: true,
    };
  }
  return context;
}

export default useTranslation;
