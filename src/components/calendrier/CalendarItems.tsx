"use client";
import { getDateLocale, tr } from "@/lib/i18n-core";
import { ListChecks } from "lucide-react";
import Modal from "@/components/admin/Modal";
import { TacheCard } from "@/components/taches/TacheParts";
import type { EvenementItem } from "@/lib/api/calendar";
import type { Tache } from "@/lib/api/taches";
import { type Band, dayKey, eventType, fmtDayLong, fmtTime, isOverdue, sameDay } from "@/lib/calendar";
import EventChip from "./EventChip";

/** Ce que les vues affichent, déjà filtré selon les calques choisis. */
export interface CalendarData {
  /** Activités sur plusieurs jours, dessinées en bandeaux */
  spans: EvenementItem[];
  /** Activités d'une journée, rangées par jour */
  byDay: Map<string, EvenementItem[]>;
  /** Échéances de mes tâches, rangées par jour */
  tasksByDay: Map<string, Tache[]>;
  now: Date;
  onOpenEvent: (id: string) => void;
  onOpenTask: (id: string) => void;
}

const fmtShort = (iso: string) => new Date(iso).toLocaleDateString(getDateLocale(), { day: "numeric", month: "short" });

/** Bandeau d'une activité sur plusieurs jours ; bords droits quand elle déborde de la semaine. */
export function BandChip({ b, onOpen }: { b: Band; onOpen: () => void }) {
  const t = eventType(b.e.type_evenement);
  return (
    <button
      type="button"
      onClick={onOpen}
      title={`${b.e.titre} · ${tr("calendar.items.fromTo", { from: fmtShort(b.e.date_debut), to: fmtShort(b.e.date_fin) })}`}
      className={`flex min-h-7 w-full items-center px-2 text-left text-xs font-semibold ring-1 transition-[filter] hover:brightness-95 ${t.chip} ${
        b.before ? "rounded-l-none" : "ml-0.5 rounded-l-md"
      } ${b.after ? "rounded-r-none" : "mr-0.5 rounded-r-md"} ${b.e.statut === "annule" ? "opacity-60 line-through" : ""}`}
    >
      {b.before && <span aria-hidden className="mr-1">‹</span>}
      <span className="truncate">{b.e.titre}</span>
      {b.after && <span aria-hidden className="ml-auto pl-1">›</span>}
    </button>
  );
}

/** Losange des échéances : se distingue au premier coup d'œil d'un rendez-vous à heure fixe. */
export function TaskMark({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`inline-block size-2 shrink-0 rotate-45 rounded-[2px] ${className}`} />;
}

const taskTone = (t: Tache, now: Date) =>
  t.statut === "terminee"
    ? { chip: "bg-white text-soft ring-line line-through", mark: "bg-stone-300", label: tr("calendar.items.taskDone") }
    : isOverdue(t, now)
      ? { chip: "bg-red-50 text-red-900 ring-red-200", mark: "bg-urgent", label: tr("calendar.items.taskLate") }
      : { chip: "bg-amber-50 text-amber-950 ring-amber-200", mark: "bg-amber-500", label: tr("calendar.items.taskDue") };

export function TaskChip({ t, now, onOpen, compact = false }: { t: Tache; now: Date; onOpen: () => void; compact?: boolean }) {
  const tone = taskTone(t, now);
  return (
    <button
      type="button"
      onClick={onOpen}
      title={tr("calendar.items.taskTitle", { label: tone.label, title: t.titre })}
      className={`flex w-full items-start gap-1.5 rounded-lg px-2 py-1.5 text-left ring-1 transition-[filter] hover:brightness-95 ${tone.chip}`}
    >
      <TaskMark className={`mt-1.5 ${tone.mark}`} />
      <span className="min-w-0">
        {!compact && <span className="block text-xs font-semibold">{tone.label}{t.echeance && ` · ${fmtTime(t.echeance)}`}</span>}
        <span className={`block text-sm font-medium leading-snug ${compact ? "truncate" : "line-clamp-2"}`}>{t.titre}</span>
      </span>
    </button>
  );
}

/** Point de couleur (téléphone) : rond pour une activité, losange pour une échéance. */
export function TaskDot({ t, now }: { t: Tache; now: Date }) {
  return <TaskMark className={taskTone(t, now).mark} />;
}

/** Détail d'un jour : ce qui est en cours, les activités du jour, puis les échéances. */
export function DayDetail({ day, data }: { day: Date; data: CalendarData }) {
  const k = dayKey(day);
  const ongoing = data.spans.filter((e) => {
    const s = new Date(e.date_debut);
    const f = new Date(e.date_fin);
    return (s <= day || sameDay(s, day)) && (f >= day || sameDay(f, day));
  });
  const events = data.byDay.get(k) ?? [];
  const tasks = data.tasksByDay.get(k) ?? [];
  const empty = !ongoing.length && !events.length && !tasks.length;

  return (
    <section className="card !p-4">
      <h2 className="section-title">{fmtDayLong(day)}</h2>
      {empty && <p className="mt-1 text-[15px] text-soft">{tr("calendar.items.nothingToday")}</p>}
      {events.length > 0 && (
        <Group title={tr("calendar.items.activities")}>
          {events.map((e) => <EventChip key={e.id_evenement} e={e} onOpen={() => data.onOpenEvent(e.id_evenement)} />)}
        </Group>
      )}
      {tasks.length > 0 && (
        <Group title={tr("calendar.items.myTaskDeadlines")}>
          {tasks.map((t) => <TaskChip key={t.id_tache} t={t} now={data.now} onOpen={() => data.onOpenTask(t.id_tache)} />)}
        </Group>
      )}
      {ongoing.length > 0 && (
        <Group title={tr("calendar.items.ongoing")}>
          {ongoing.map((e) => {
            const t = eventType(e.type_evenement);
            return (
              <button
                key={e.id_evenement}
                type="button"
                onClick={() => data.onOpenEvent(e.id_evenement)}
                className={`block w-full rounded-lg px-2 py-1.5 text-left ring-1 transition-[filter] hover:brightness-95 ${t.chip}`}
              >
                <span className="block text-xs font-semibold">{t.label} · {tr("calendar.items.fromTo", { from: fmtShort(e.date_debut), to: fmtShort(e.date_fin) })}</span>
                <span className="block text-sm font-medium leading-snug">{e.titre}</span>
              </button>
            );
          })}
        </Group>
      )}
    </section>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-3">
      <p className="kicker mb-2">{title}</p>
      <div className="grid gap-2 sm:grid-cols-2">{children}</div>
    </div>
  );
}

/** Fiche d'une tâche ouverte depuis le calendrier, avec ses actions habituelles (J'ai terminé, Valider…). */
export function TaskSheet({ task, onClose }: { task: Tache; onClose: () => void }) {
  return (
    <Modal open onClose={onClose} title={task.titre} icon={<ListChecks size={18} />} size="md">
      <TacheCard t={task} showContext />
    </Modal>
  );
}
