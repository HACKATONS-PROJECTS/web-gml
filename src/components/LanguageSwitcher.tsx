"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Globe, Languages } from "lucide-react";
import { LOCALES, type Locale, useTranslation } from "@/lib/i18n";

export default function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const selectLanguage = (code: Locale) => {
    setLocale(code);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t("languages.switchLanguage", "Changer de langue")}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={t("languages.switchLanguage", "Changer de langue")}
        className={`group relative flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-2.5 text-ink transition-all duration-200 hover:border-accent/50 hover:bg-paper active:scale-95 ${className}`}
      >
        <Languages size={18} aria-hidden className="shrink-0 transition-transform group-hover:scale-105" />
        <span className="font-display text-xs font-bold uppercase tracking-wider">{locale}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            role="listbox"
            aria-label={t("languages.switchLanguage", "Changer de langue")}
            className="absolute right-0 top-full mt-2 w-44 origin-top-right rounded-2xl border border-line bg-white p-1.5 shadow-xl ring-1 ring-black/5 z-50 backdrop-blur-md"
          >
            <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-soft border-b border-line/60 mb-1">
              {t("languages.switchLanguage", "Langue")}
            </div>
            {LOCALES.map((item) => {
              const active = item.code === locale;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => selectLanguage(item.code)}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-accent/15 text-ink font-semibold"
                      : "text-ink hover:bg-paper hover:text-ink"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-base" aria-hidden>{item.flag}</span>
                    <span>{item.label}</span>
                  </span>
                  {active && <Check size={16} className="text-accent-dark shrink-0" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
