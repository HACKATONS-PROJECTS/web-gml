"use client";

import { useTranslation } from "@/lib/i18n";

/** Pied de page marine, comme celui du site vitrine : la navigation est déjà dans la barre latérale, on ne la répète pas ici. */
export default function AppFooter() {
  const { t } = useTranslation();

  return (
    <footer className="mt-12 w-full bg-ink pb-24 text-white/70 lg:pb-0">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-5 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <span>{t("footer.copyright", "© 2026 Dokoti · Intranet")}</span>
        <span className="italic">{t("footer.motto", "« Mieux communiquer pour mieux performer »")}</span>
      </div>
    </footer>
  );
}
