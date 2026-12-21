"use client";

import Image from "next/image";
import Link from "next/link";
import { PHOTOS } from "@/lib/images";
import { CalendarDays, Contact, FileText, FolderKanban, Lightbulb, Trophy } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

// Accès directs aux six rubriques qui ne figurent pas déjà dans les blocs de l'accueil.
const SHORTCUTS = [
  { href: "/documents", labelKey: "nav.documents", defaultLabel: "Documents", hintKey: "home.shortcuts.documentsHint", defaultHint: "Fiches de mission, comptes rendus", icon: FileText },
  { href: "/calendrier", labelKey: "nav.calendar", defaultLabel: "Calendrier", hintKey: "home.shortcuts.calendarHint", defaultHint: "Réunions, missions, formations", icon: CalendarDays },
  { href: "/annuaire", labelKey: "nav.directory", defaultLabel: "Annuaire", hintKey: "home.shortcuts.directoryHint", defaultHint: "Trouver un collègue", icon: Contact },
  { href: "/partage", labelKey: "nav.shareSpace", defaultLabel: "Espace de partage", hintKey: "home.shortcuts.shareHint", defaultHint: "Projets entre départements", icon: FolderKanban },
  { href: "/suggestions", labelKey: "nav.suggestions", defaultLabel: "Suggestions", hintKey: "home.shortcuts.suggestionsHint", defaultHint: "Traitement le 1er du mois", icon: Lightbulb },
  { href: "/animation", labelKey: "nav.animation", defaultLabel: "Animation", hintKey: "home.shortcuts.animationHint", defaultHint: "Quiz, votes et badges", icon: Trophy },
];

export default function HomeShortcuts() {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="shortcuts-title" className="space-y-3">
      <h2 id="shortcuts-title" className="section-title px-1">{t("home.quickAccess", "Accès rapide")}</h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 2xl:grid-cols-6">
        {SHORTCUTS.map(({ href, labelKey, defaultLabel, hintKey, defaultHint, icon: Icon }) => (
          <Link key={href} href={href} className="card lift group flex flex-col gap-3 !p-4">
            <span className="grid size-10 place-items-center rounded-xl bg-paper text-ink transition-colors group-hover:bg-ink group-hover:text-accent-light">
              <Icon size={20} aria-hidden strokeWidth={1.8} />
            </span>
            <span>
              <span className="block font-semibold text-ink">{t(labelKey, defaultLabel)}</span>
              <span className="mt-0.5 block text-sm leading-snug text-soft">{t(hintKey, defaultHint)}</span>
            </span>
          </Link>
        ))}
      </div>
      <div className="card mt-2 flex flex-col items-stretch gap-4 overflow-hidden !p-0 md:flex-row md:items-center">
        <div className="relative aspect-[16/6] w-full bg-white md:w-1/2 md:shrink-0">
          <Image src={PHOTOS.brand.src} alt={PHOTOS.brand.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-contain p-4" />
        </div>
        <p className="px-4 pb-4 text-sm leading-relaxed text-soft md:py-4 md:pl-0 md:pr-5">
          <span className="font-semibold text-ink">GML&amp;CO</span> — {t("home.brandDescription", "jeune startup camerounaise spécialisée dans les sciences spatiales et aérospatiales, dont la mission est d’implémenter une vision et une culture du drone au Cameroun et en Afrique centrale. Cet intranet rassemble tout ce dont l’équipe a besoin pour bien le faire.")}
        </p>
      </div>
    </section>
  );
}
