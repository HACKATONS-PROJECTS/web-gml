"use client";
import { useState } from "react";
import { getDateLocale, tr } from "@/lib/i18n-core";
import { weekdays, addDays, dayKey, eventType, fmtDayLong, sameDay, weekBands } from "@/lib/calendar";
import { BandChip, type CalendarData, TaskChip } from "./CalendarItems";
import EventChip from "./EventChip";

// Téléphone : bandeaux listés avant les jours, repliés au-delà de ce nombre
const MOBILE_BANDS = 3;

const fmtShort = (iso: string) => new Date(iso).toLocaleDateString(getDateLocale(), { day: "numeric", month: "short" });

/**
 * Semaine : les activités sur plusieurs jours forment des bandeaux en haut des 7 colonnes,
 * puis chaque jour liste ses activités et les échéances de mes tâches. Sur téléphone, liste des jours.
 */
export default function WeekView({ start, today, data }: { start: Date; today: Date; data: CalendarData }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const bands = weekBands(start, data.spans);
  const lanes = bands.reduce((n, b) => Math.max(n, b.lane + 1), 0);
  const [allBands, setAllBands] = useState(false);

  return (
    <>
      {/* ── Grand écran ── */}
      <div className="hidden grid-cols-7 gap-x-2 md:grid" style={{ gridTemplateRows: `auto repeat(${lanes}, auto) 1fr` }}>
        {/* Colonne de chaque jour, sous les bandeaux */}
        {days.map((d, i) => {
          const isToday = sameDay(d, today);
          return (
            <section
              key={`bg${i}`}
              aria-label={fmtDayLong(d)}
              style={{ gridColumn: i + 1, gridRow: "1 / -1" }}
              className={`card min-h-64 !p-0 ${isToday ? "!border-accent/60 ring-2 ring-accent/20" : ""} ${i > 4 ? "!bg-paper/60" : ""}`}
            />
          );
        })}
        {days.map((d, i) => {
          const isToday = sameDay(d, today);
          return (
            <header key={`h${i}`} style={{ gridColumn: i + 1, gridRow: 1 }} className="relative z-10 flex items-baseline justify-between px-3 pb-1.5 pt-2">
              <span className="text-sm font-semibold text-soft">{weekdays()[i]}</span>
              <span className={`grid size-8 place-items-center rounded-full font-display text-base font-bold ${isToday ? "bg-ink text-accent-light" : "text-ink"}`}>{d.getDate()}</span>
            </header>
          );
        })}
        {bands.map((b) => (
          <div key={b.e.id_evenement} style={{ gridRow: b.lane + 2, gridColumn: `${b.from + 1} / ${b.to + 2}` }} className="relative z-10 flex min-w-0 px-1.5 py-0.5">
            <BandChip b={b} onOpen={() => data.onOpenEvent(b.e.id_evenement)} />
          </div>
        ))}
        {days.map((d, i) => {
          const k = dayKey(d);
          return (
            <div key={`c${i}`} style={{ gridColumn: i + 1, gridRow: lanes + 2 }} className="relative z-10 min-w-0 space-y-1.5 px-2 pb-2 pt-1.5">
              {(data.byDay.get(k) ?? []).map((e) => (
                <EventChip key={e.id_evenement} e={e} onOpen={() => data.onOpenEvent(e.id_evenement)} />
              ))}
              {(data.tasksByDay.get(k) ?? []).map((t) => (
                <TaskChip key={t.id_tache} t={t} now={data.now} onOpen={() => data.onOpenTask(t.id_tache)} />
              ))}
            </div>
          );
        })}
      </div>

      {/* ── Téléphone ── */}
      <div className="space-y-2 md:hidden">
        {bands.length > 0 && (
          <section className="card !p-3">
            <p className="kicker mb-2">{tr("calendar.items.ongoingWeek")}</p>
            <div className="space-y-1.5">
              {(allBands ? bands : bands.slice(0, MOBILE_BANDS)).map((b) => {
                const t = eventType(b.e.type_evenement);
                return (
                  <button
                    key={b.e.id_evenement}
                    type="button"
                    onClick={() => data.onOpenEvent(b.e.id_evenement)}
                    className={`block w-full rounded-lg px-2 py-1.5 text-left ring-1 ${t.chip}`}
                  >
                    <span className="block text-xs font-semibold">{t.label} · {tr("calendar.items.fromTo", { from: fmtShort(b.e.date_debut), to: fmtShort(b.e.date_fin) })}</span>
                    <span className="block text-sm font-medium leading-snug">{b.e.titre}</span>
                  </button>
                );
              })}
            </div>
            {bands.length > MOBILE_BANDS && (
              <button type="button" onClick={() => setAllBands((v) => !v)} className="link-action mt-2">
                {allBands ? tr("calendar.items.collapse") : tr("calendar.items.seeOthers", { count: bands.length - MOBILE_BANDS })}
              </button>
            )}
          </section>
        )}
        <ol className="space-y-2">
          {days.map((d, i) => {
            const isToday = sameDay(d, today);
            const k = dayKey(d);
            const events = data.byDay.get(k) ?? [];
            const tasks = data.tasksByDay.get(k) ?? [];
            // Jour vide : une simple ligne, pour que le reste reste visible sans défiler
            if (!events.length && !tasks.length) {
              return (
                <li key={i} className={`px-1 py-1 text-sm ${isToday ? "font-semibold text-accent-dark" : "text-soft"}`}>
                  {fmtDayLong(d)}
                  {isToday && ` · ${tr("calendar.items.todayLower")}`} <span className="font-normal text-soft/70">— {tr("calendar.items.nothingPlanned")}</span>
                </li>
              );
            }
            return (
              <li key={i} className={`card !p-3 ${isToday ? "!border-accent/60" : ""}`}>
                <p className={`mb-2 text-sm font-semibold ${isToday ? "text-accent-dark" : "text-soft"}`}>
                  {fmtDayLong(d)}
                  {isToday && ` · ${tr("calendar.items.todayLower")}`}
                </p>
                <div className="space-y-1.5">
                  {events.map((e) => (
                    <EventChip key={e.id_evenement} e={e} onOpen={() => data.onOpenEvent(e.id_evenement)} />
                  ))}
                  {tasks.map((t) => (
                    <TaskChip key={t.id_tache} t={t} now={data.now} onOpen={() => data.onOpenTask(t.id_tache)} />
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
