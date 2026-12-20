"use client";
import { useMemo, useState, useSyncExternalStore } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import QueryBoundary from "@/components/QueryBoundary";
import SiteScopeNotice from "@/components/SiteScopeNotice";
import type { EvenementItem } from "@/lib/api/calendar";
import type { Tache } from "@/lib/api/taches";
import { LAYERS, type LayerId, addDays, eventType, addMonths, dayKey, isSpan, layerOf, monthGrid, startOfDay, startOfMonth, startOfWeek } from "@/lib/calendar";
import { can } from "@/lib/permissions";
import { useCalendarRange, useDepartements, useMe, useTaches } from "@/lib/queries";
import { useTranslation } from "@/lib/i18n";
import { type CalendarData, TaskSheet } from "./CalendarItems";
import EventForm from "./EventForm";
import EventSheet from "./EventSheet";
import MonthView from "./MonthView";
import WeekView from "./WeekView";

const noop = () => () => {};

/** Calendrier des activités : un planning partagé (missions, réunions, formations) au lieu des plannings dispersés. */
export default function CalendarView() {
  // « Aujourd'hui » n'existe que dans le navigateur (pas pendant le pré-rendu)
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 pt-8 sm:px-6 lg:px-8">
        <div className="skeleton h-10 w-72" />
        <div className="skeleton h-96" />
      </div>
    );
  }
  return <Calendar today={startOfDay(new Date())} />;
}

function Calendar({ today }: { today: Date }) {
  const { data: me } = useMe();
  const { t, dateLocale } = useTranslation();
  const departements = useDepartements();
  const [view, setView] = useState<"week" | "month">("week");
  const [cursor, setCursor] = useState(today);
  const [selected, setSelected] = useState(today);
  const [hidden, setHidden] = useState<Set<LayerId>>(new Set());
  const [dept, setDept] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Période affichée
  const [start, end] = useMemo(() => {
    if (view === "week") {
      const s = startOfWeek(cursor);
      return [s, addDays(s, 7)];
    }
    const grid = monthGrid(cursor);
    return [grid[0], addDays(grid[41], 1)];
  }, [view, cursor]);

  const events = useCalendarRange(start, end);
  // Échéances : mes tâches et, pour un chef de mission, celles qui attendent sa validation
  const mesTaches = useTaches({ mes_taches: true });
  const aValider = useTaches({ a_valider_par_moi: true });

  // Les activités sur plusieurs jours deviennent des bandeaux ; les autres et les échéances sont rangées par jour
  const { spans, byDay, tasksByDay, tasks } = useMemo(() => {
    const spans: EvenementItem[] = [];
    const byDay = new Map<string, EvenementItem[]>();
    for (const e of events.data ?? []) {
      if (hidden.has(layerOf(e.type_evenement))) continue;
      if (dept && e.departement !== dept) continue;
      if (isSpan(e)) spans.push(e);
      else {
        const k = dayKey(new Date(e.date_debut));
        byDay.set(k, [...(byDay.get(k) ?? []), e]);
      }
    }
    for (const list of byDay.values()) list.sort((a, b) => a.date_debut.localeCompare(b.date_debut));

    const tasks = new Map<string, Tache>();
    for (const t of [...(mesTaches.data ?? []), ...(aValider.data ?? [])]) tasks.set(t.id_tache, t);
    const tasksByDay = new Map<string, Tache[]>();
    if (!hidden.has("taches")) {
      for (const t of tasks.values()) {
        if (!t.echeance) continue;
        const d = new Date(t.echeance);
        if (d < start || d >= end) continue;
        const k = dayKey(d);
        tasksByDay.set(k, [...(tasksByDay.get(k) ?? []), t]);
      }
    }
    return { spans, byDay, tasksByDay, tasks };
  }, [events.data, mesTaches.data, aValider.data, hidden, dept, start, end]);

  const data: CalendarData = { spans, byDay, tasksByDay, now: new Date(), onOpenEvent: setOpenId, onOpenTask: setOpenTaskId };
  const openTask = openTaskId ? tasks.get(openTaskId) : undefined;

  const toggleLayer = (id: LayerId) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const move = (dir: -1 | 1) => setCursor((c) => (view === "week" ? addDays(c, 7 * dir) : addMonths(c, dir)));
  const goToday = () => {
    setCursor(today);
    setSelected(today);
  };

  const title =
    view === "week"
      ? `${start.toLocaleDateString(dateLocale, { day: "numeric", month: "short" })} – ${addDays(start, 6).toLocaleDateString(dateLocale, { day: "numeric", month: "short", year: "numeric" })}`
      : startOfMonth(cursor).toLocaleDateString(dateLocale, { month: "long", year: "numeric" });

  const layerPill = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition-colors ${
      active ? "bg-white text-ink ring-stone-300" : "bg-transparent text-soft/70 ring-line line-through decoration-soft/40 hover:text-ink"
    }`;

  const pill = (active: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
      active ? "bg-ink text-white" : "bg-white text-soft ring-1 ring-line hover:text-ink hover:ring-stone-300"
    }`;

  return (
    <div className="space-y-5">
      <PageHeader
        kicker={t("calendar.kicker", "Planning partagé")}
        title={t("calendar.title", "Calendrier des activités")}
        description={t("calendar.description", "Missions terrain, réunions, formations et dates clés de toute l’entreprise, au même endroit.")}
      >
        {can(me, "calendar.create_event") && (
          <button data-dokotia="nouvelle-activite" type="button" className="btn" onClick={() => setCreating(true)}>
            <CalendarPlus size={17} aria-hidden /> {t("calendar.newActivity", "Nouvelle activité")}
          </button>
        )}
      </PageHeader>

      <div className="mx-auto w-full max-w-7xl space-y-4 px-4 sm:px-6 lg:px-8">
        <SiteScopeNotice subject="les activités" feminine global="ouvertes à tous" own="que vous organisez ou auxquelles vous participez" />

        {/* ── Navigation dans le temps ── */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => move(-1)} aria-label={t("calendar.prevPeriod", "Période précédente")} className="grid size-10 place-items-center rounded-xl bg-white text-ink ring-1 ring-line hover:bg-paper">
              <ChevronLeft size={18} />
            </button>
            <button type="button" onClick={() => move(1)} aria-label={t("calendar.nextPeriod", "Période suivante")} className="grid size-10 place-items-center rounded-xl bg-white text-ink ring-1 ring-line hover:bg-paper">
              <ChevronRight size={18} />
            </button>
          </div>
          <h2 className="font-display text-xl font-semibold capitalize text-ink">{title}</h2>
          <button type="button" onClick={goToday} className="rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-ink ring-1 ring-line hover:bg-paper">
            {t("calendar.today", "Aujourd’hui")}
          </button>
          <div role="tablist" aria-label={t("calendar.view")} className="ml-auto flex rounded-xl bg-white p-1 ring-1 ring-line">
            {(["week", "month"] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={`min-h-9 rounded-lg px-4 text-sm font-semibold transition-colors ${view === v ? "bg-ink text-white" : "text-soft hover:text-ink"}`}
              >
                {v === "week" ? t("calendar.week", "Semaine") : t("calendar.month", "Mois")}
              </button>
            ))}
          </div>
        </div>

        {/* ── Filtres ── */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          {/* Calques cumulables : chacun s'affiche ou se masque indépendamment des autres */}
          <div role="group" aria-label={t("calendar.layersAria")} className="-mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
            <button type="button" aria-pressed={hidden.size === 0} onClick={() => setHidden(new Set())} className={pill(hidden.size === 0)}>
              {t("calendar.allLayers")}
            </button>
            {LAYERS.map((l) => (
              <button key={l.id} type="button" aria-pressed={!hidden.has(l.id)} onClick={() => toggleLayer(l.id)} className={layerPill(!hidden.has(l.id))}>
                <span aria-hidden className={`size-2 ${l.id === "taches" ? "rotate-45 rounded-[2px] bg-amber-500" : `rounded-full ${eventType(l.types[0]).dot}`}`} />
                {l.label}
              </button>
            ))}
          </div>
          <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label={t("calendar.form.departmentShort")} className="field !min-h-10 !rounded-xl !text-[15px] sm:!w-60">
            <option value="">{t("calendar.allDepartments")}</option>
            {departements.data?.map((d) => (
              <option key={d.id_departement} value={d.id_departement}>{d.nom}</option>
            ))}
          </select>
        </div>

        <QueryBoundary query={events}>
          {() =>
            view === "week" ? (
              <WeekView start={start} today={today} data={data} />
            ) : (
              <MonthView month={cursor} today={today} selected={selected} onSelect={setSelected} data={data} />
            )
          }
        </QueryBoundary>
      </div>

      {openId && <EventSheet key={openId} id={openId} onClose={() => setOpenId(null)} />}
      {openTask && <TaskSheet task={openTask} onClose={() => setOpenTaskId(null)} />}
      {creating && <EventForm day={view === "month" ? selected : today} onClose={() => setCreating(false)} />}
    </div>
  );
}
