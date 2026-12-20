"use client";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/materiel/ui";
import { LocaleBoundary } from "@/components/materiel/layout/LocaleBoundary";

/** Enveloppe des vues matériel intégrées aux pages admin : notifications + rechargement des textes au changement de langue. */
export function MaterielEmbed({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <LocaleBoundary>{children}</LocaleBoundary>
    </ToastProvider>
  );
}
