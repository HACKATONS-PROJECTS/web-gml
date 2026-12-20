"use client";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import QueryBoundary from "@/components/QueryBoundary";
import { useNews } from "@/lib/queries";
import { publicationHref } from "@/lib/publications";
import { useTranslation } from "@/lib/i18n";
import Section from "./Section";

/** Dernières notes et actualités, les plus importantes d'abord. */
export default function HomeToRead() {
  const q = useNews();
  const { t } = useTranslation();

  const PRIORITY = {
    urgent: { label: t("status.urgent", "Urgent"), className: "bg-red-50 text-urgent ring-red-200" },
    important: { label: t("status.important", "Important"), className: "bg-amber-50 text-accent-dark ring-amber-200" },
    info: null,
  } as const;

  return (
    <Section title={t("home.toRead", "À lire")} href="/actualites">
      <QueryBoundary query={q} empty={t("home.noPublications", "Aucune publication pour le moment.")}>
        {(news) => {
          const rank = { urgent: 0, important: 1, info: 2 };
          const sorted = [...news].sort((a, b) => rank[a.priority] - rank[b.priority]).slice(0, 4);
          return (
            <ul className="divide-y divide-line">
              {sorted.map((n) => {
                const p = PRIORITY[n.priority];
                const [author, kind] = n.meta.split(" · ");
                return (
                  <li key={n.id}>
                    <Link href={n.uuid ? publicationHref(n.uuid) : "/actualites"} className="group flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-paper">
                      <span
                        aria-hidden
                        className={`h-10 w-1 shrink-0 rounded-full ${n.priority === "urgent" ? "bg-urgent" : n.priority === "important" ? "bg-accent" : "bg-line"}`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          {p && <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${p.className}`}>{p.label}</span>}
                          <span className="text-xs font-medium text-soft">{kind ?? n.tag}</span>
                        </span>
                        <span className="mt-1 block font-medium leading-snug text-ink">{n.title}</span>
                        <span className="mt-0.5 block text-sm text-soft">{author}</span>
                      </span>
                      <ChevronRight size={18} aria-hidden className="shrink-0 text-soft/50 transition-transform group-hover:translate-x-0.5 group-hover:text-soft" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          );
        }}
      </QueryBoundary>
    </Section>
  );
}
