"use client";
import type { ReactNode } from "react";
import { useTranslation } from "@/lib/i18n";

/**
 * Les textes du module passent par tr() (langue lue au moment du rendu).
 * Changer de langue remonte donc tout le sous-arbre : chaque libellé, date et nombre est recalculé dans la nouvelle langue,
 * y compris dans les composants mémoïsés ou les constantes de colonnes.
 */
export function LocaleBoundary({ children }: { children: ReactNode }) {
  const { locale } = useTranslation();
  return <div key={locale} className="contents space-y-6">{children}</div>;
}
