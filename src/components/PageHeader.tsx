"use client";
import React from "react";
import { useTranslation } from "@/lib/i18n";

/** En-tête de rubrique compact : le contenu de la page reste visible dès le premier écran, y compris sur téléphone. */
export default function PageHeader({
  kicker,
  title,
  description,
  kickerKey,
  titleKey,
  descriptionKey,
  children,
  className = "",
  width = "max-w-7xl",
}: {
  kicker?: string;
  title?: string;
  description?: string;
  /** Clés de traduction : à utiliser depuis un composant serveur (le texte est alors traduit côté client). */
  kickerKey?: string;
  titleKey?: string;
  descriptionKey?: string;
  children?: React.ReactNode;
  className?: string;
  /** Largeur max, alignée sur celle du contenu de la page */
  width?: string;
}) {
  const { t } = useTranslation();
  if (kickerKey) kicker = t(kickerKey, kicker ?? "");
  if (titleKey) title = t(titleKey, title ?? "");
  if (descriptionKey) description = t(descriptionKey, description ?? "");
  return (
    <header className={`mx-auto w-full ${width} px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8 ${className}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          {kicker && <p className="kicker">{kicker}</p>}
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[1.75rem]">{title}</h1>
          {description && <p className="max-w-2xl text-sm leading-relaxed text-soft">{description}</p>}
        </div>
        {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  );
}
