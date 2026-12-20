"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

/** Bloc de l'accueil : titre, lien « Tout voir » et contenu dans une carte. */
export default function Section({
  title,
  href,
  linkLabel,
  children,
  className = "",
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { t } = useTranslation();
  const resolvedLinkLabel = linkLabel ?? t("home.seeAll", "Tout voir");

  return (
    <section className={`card flex flex-col !p-0 ${className}`}>
      <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5">
        <h2 className="section-title">{title}</h2>
        {href && (
          <Link href={href} className="link-action shrink-0">
            {resolvedLinkLabel} <ArrowRight size={15} aria-hidden />
          </Link>
        )}
      </div>
      <div className="flex-1 px-2 pb-2 pt-2 sm:px-3 sm:pb-3">{children}</div>
    </section>
  );
}
