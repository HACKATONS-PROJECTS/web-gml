"use client";
import Link from "next/link";
import { Users } from "lucide-react";
import QueryBoundary from "@/components/QueryBoundary";
import { useMissions } from "@/lib/queries";
import type { Status } from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";
import Section from "./Section";

/** Missions terrain en cours et à venir, avec renvoi vers la carte. */
export default function HomeMissions() {
  const q = useMissions();
  const { t } = useTranslation();

  const MISSION_STATUS: Record<Status, { label: string; dot: string; chip: string }> = {
    a_venir: { label: t("status.upcoming", "À venir"), dot: "bg-accent", chip: "bg-amber-50 text-accent-dark" },
    en_cours: { label: t("status.inProgress", "En cours"), dot: "bg-urgent", chip: "bg-red-50 text-urgent" },
    terminee: { label: t("status.completed", "Terminée"), dot: "bg-stone-400", chip: "bg-paper text-soft" },
  };

  return (
    <Section title={t("home.fieldMissions", "Missions terrain")} href="/carte-missions" linkLabel={t("home.viewMap", "Voir la carte")}>
      <QueryBoundary query={q} empty={t("home.noPlannedMissions", "Aucune mission planifiée.")}>
        {(missions) => {
          const order = { en_cours: 0, a_venir: 1, terminee: 2 };
          const shown = [...missions].sort((a, b) => order[a.status] - order[b.status]).slice(0, 3);
          return (
            <ul className="grid gap-2 sm:grid-cols-3">
              {shown.map((m) => {
                const s = MISSION_STATUS[m.status];
                return (
                  <li key={m.id}>
                    <Link
                      href="/carte-missions"
                      className="flex h-full flex-col gap-2 rounded-xl border border-line p-3.5 transition-colors hover:border-accent/40 hover:bg-paper"
                    >
                      <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${s.chip}`}>
                        <span className={`size-2 rounded-full ${s.dot} ${m.status === "en_cours" ? "animate-pulse" : ""}`} />
                        {s.label}
                      </span>
                      <span className="font-medium leading-snug text-ink">{m.title}</span>
                      <span className="mt-auto flex items-center gap-1.5 text-sm text-soft">
                        <Users size={14} aria-hidden className="shrink-0" />
                        <span className="truncate">{m.team}</span>
                      </span>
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
