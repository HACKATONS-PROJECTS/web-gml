"use client";
import { MapPin } from "lucide-react";
import QueryBoundary from "@/components/QueryBoundary";
import { useEvents } from "@/lib/queries";
import type { EventItem } from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";
import Section from "./Section";

/** Les trois prochains rendez-vous de l'agenda. */
export default function HomeAgenda() {
  const q = useEvents();
  const { t } = useTranslation();

  const KIND: Record<EventItem["kind"], { label: string; className: string }> = {
    reunion: { label: t("event.meeting", "Réunion"), className: "bg-sky-50 text-sky-800" },
    mission: { label: t("event.mission", "Mission"), className: "bg-emerald-50 text-emerald-800" },
    formation: { label: t("event.training", "Formation"), className: "bg-violet-50 text-violet-800" },
    publication: { label: t("event.publication", "Publication"), className: "bg-amber-50 text-accent-dark" },
    autre: { label: t("event.other", "Événement"), className: "bg-paper text-soft" },
  };

  return (
    <Section title={t("home.upcomingAppointments", "Prochains rendez-vous")} href="/calendrier" linkLabel={t("nav.calendar", "Calendrier")}>
      <QueryBoundary query={q} empty={t("home.noUpcomingAppointments", "Aucun rendez-vous à venir.")}>
        {(events) => (
          <ul className="space-y-1">
            {events.slice(0, 3).map((e) => (
              <li key={e.id} className="flex items-center gap-3.5 rounded-xl px-2 py-2.5">
                <span className="grid w-14 shrink-0 place-items-center rounded-xl border border-line bg-paper py-1.5 text-center">
                  <span className="font-display text-xl font-bold leading-none text-ink">{e.day}</span>
                  <span className="text-xs font-medium uppercase text-soft">{e.month.replace(".", "")}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-snug text-ink">{e.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-soft">
                    <span className="font-semibold text-ink">{e.time}</span>
                    {e.place && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} aria-hidden /> {e.place}
                      </span>
                    )}
                  </span>
                </span>
                <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold sm:inline ${KIND[e.kind].className}`}>
                  {KIND[e.kind].label}
                </span>
              </li>
            ))}
          </ul>
        )}
      </QueryBoundary>
    </Section>
  );
}
