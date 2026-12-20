"use client";
import { getDateLocale, tr } from "@/lib/i18n-core";
import { weekdays, dayKey, eventType, monthGrid, sameDay, weekBands } from "@/lib/calendar";
import { BandChip, type CalendarData, DayDetail, TaskChip, TaskDot } from "./CalendarItems";
import EventChip from "./EventChip";

// Sur grand écran : lignes de bandeaux puis éléments du jour affichés avant « +n »
const MAX_LANES = 3;
const MAX_ITEMS = 2;

/**
 * Mois : 6 semaines. Dans chaque semaine, les activités sur plusieurs jours forment des bandeaux
 * continus en haut, puis viennent les activités du jour et les échéances de mes tâches.
 * Un clic sur un jour affiche son détail sous la grille.
 */
export default function MonthView({
  month,
  today,
  selected,
  onSelect,
  data,
}: {
  month: Date;
  today: Date;
  selected: Date;
  onSelect: (d: Date) => void;
  data: CalendarData;
}) {
  const cells = monthGrid(month);
  const weeks = Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden !p-0">
        <div className="grid grid-cols-7 border-b border-line bg-paper/60">
          {weekdays().map((w) => (
            <span key={w} className="py-2 text-center text-xs font-semibold uppercase tracking-wider text-soft">{w}</span>
          ))}
        </div>

        {weeks.map((week, w) => {
          const bands = weekBands(week[0], data.spans);
          const lanes = Math.min(MAX_LANES, bands.reduce((n, b) => Math.max(n, b.lane + 1), 0));
          const contentRow = lanes + 2;
          return (
            <div
              key={w}
              className={`grid grid-cols-7 ${w < 5 ? "border-b border-line" : ""}`}
              style={{ gridTemplateRows: `auto repeat(${lanes}, auto) 1fr` }}
            >
              {/* Fond cliquable de chaque jour, sous tout le reste */}
              {week.map((d, i) => {
                const inMonth = d.getMonth() === month.getMonth();
                const isSel = sameDay(d, selected);
                const count = (data.byDay.get(dayKey(d))?.length ?? 0) + (data.tasksByDay.get(dayKey(d))?.length ?? 0);
                return (
                  <div
                    key={`bg${i}`}
                    role="button"
                    tabIndex={0}
                    aria-label={tr("calendar.items.dayAria", { day: d.toLocaleDateString(getDateLocale(), { weekday: "long", day: "numeric", month: "long" }), count })}
                    aria-pressed={isSel}
                    onClick={() => onSelect(d)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect(d)}
                    style={{ gridColumn: i + 1, gridRow: "1 / -1" }}
                    className={`min-h-16 cursor-pointer transition-colors md:min-h-28 ${i < 6 ? "border-r border-line" : ""} ${
                      inMonth ? "bg-white hover:bg-paper" : "bg-paper/50"
                    } ${isSel ? "!bg-accent/10" : ""}`}
                  />
                );
              })}

              {/* Numéro du jour */}
              {week.map((d, i) => {
                const inMonth = d.getMonth() === month.getMonth();
                const isToday = sameDay(d, today);
                return (
                  <span key={`n${i}`} style={{ gridColumn: i + 1, gridRow: 1 }} className="pointer-events-none relative z-10 p-1.5">
                    <span className={`grid size-7 place-items-center rounded-full text-sm font-semibold ${isToday ? "bg-ink text-accent-light" : inMonth ? "text-ink" : "text-soft/60"}`}>
                      {d.getDate()}
                    </span>
                  </span>
                );
              })}

              {/* Bandeaux : titres sur grand écran, simple trait de couleur sur téléphone */}
              {bands
                .filter((b) => b.lane < MAX_LANES)
                .map((b) => (
                  <div key={b.e.id_evenement} className="contents">
                    <div style={{ gridRow: b.lane + 2, gridColumn: `${b.from + 1} / ${b.to + 2}` }} className="relative z-10 hidden min-w-0 py-px md:flex">
                      <BandChip b={b} onOpen={() => data.onOpenEvent(b.e.id_evenement)} />
                    </div>
                    <span
                      aria-hidden
                      style={{ gridRow: b.lane + 2, gridColumn: `${b.from + 1} / ${b.to + 2}` }}
                      className={`pointer-events-none relative z-10 my-px h-1 md:hidden ${eventType(b.e.type_evenement).dot} ${b.before ? "" : "ml-1 rounded-l-full"} ${b.after ? "" : "mr-1 rounded-r-full"}`}
                    />
                  </div>
                ))}

              {/* Activités du jour et échéances */}
              {week.map((d, i) => {
                const k = dayKey(d);
                const events = data.byDay.get(k) ?? [];
                const tasks = data.tasksByDay.get(k) ?? [];
                const hiddenBands = bands.filter((b) => b.lane >= MAX_LANES && b.from <= i && b.to >= i).length;
                const items = [...events.map((e) => ({ kind: "e" as const, e })), ...tasks.map((t) => ({ kind: "t" as const, t }))];
                const more = items.length - MAX_ITEMS + hiddenBands;
                return (
                  <div key={`c${i}`} style={{ gridColumn: i + 1, gridRow: contentRow }} className="pointer-events-none relative z-10 min-w-0 px-1.5 pb-1.5">
                    {/* Pastilles sur téléphone : rond pour une activité, losange pour une échéance */}
                    <span className="mt-1 flex flex-wrap items-center gap-1 px-1 md:hidden">
                      {events.slice(0, 4).map((e) => (
                        <span key={e.id_evenement} className={`size-2 rounded-full ${eventType(e.type_evenement).dot}`} />
                      ))}
                      {tasks.slice(0, 3).map((t) => <TaskDot key={t.id_tache} t={t} now={data.now} />)}
                    </span>
                    {/* Titres sur grand écran */}
                    <span className="pointer-events-auto mt-1 hidden space-y-1 md:block">
                      {items.slice(0, MAX_ITEMS).map((it) =>
                        it.kind === "e" ? (
                          <EventChip key={it.e.id_evenement} e={it.e} compact onOpen={() => data.onOpenEvent(it.e.id_evenement)} />
                        ) : (
                          <TaskChip key={it.t.id_tache} t={it.t} now={data.now} compact onOpen={() => data.onOpenTask(it.t.id_tache)} />
                        ),
                      )}
                      {more > 0 && (
                        <button type="button" onClick={() => onSelect(d)} className="block px-1 text-xs font-semibold text-soft hover:text-ink">
                          +{more} autre{more > 1 ? "s" : ""}
                        </button>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <DayDetail day={selected} data={data} />
    </div>
  );
}
