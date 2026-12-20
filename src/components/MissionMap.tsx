"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AlertTriangle, ChevronRight, Clock, MapPinOff, ShieldCheck, Users } from "lucide-react";
import QueryBoundary from "./QueryBoundary";
import SiteScopeNotice from "./SiteScopeNotice";
import MissionPanel from "./missions/MissionPanel";
import type { ApiMissionItem } from "@/lib/api/projects";
import { STATUS_FILTERS, fmtMissionTime, missionStatus, withCoords, zoneConflicts, type MapMission } from "@/lib/missions";
import { canAny } from "@/lib/permissions";
import { useDepartements, useFieldMissions, useMe } from "@/lib/queries";
import { tr, useTranslation } from "@/lib/i18n";

const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => <div className="skeleton h-full w-full !rounded-none" />,
});

const periods = () => [
  { id: "", label: tr("missions.map.allDates") },
  { id: "today", label: tr("common.today") },
  { id: "week", label: tr("missions.map.thisWeek") },
];

/** Carte des missions : où sont les équipes, dans quel état, et les risques de doublon sur une même zone. */
export default function MissionMap() {
  const q = useFieldMissions();
  return (
    <QueryBoundary query={q}>
      {(missions) => <MapScreen missions={missions} />}
    </QueryBoundary>
  );
}

function inPeriod(iso: string | null, period: string) {
  if (!period) return true;
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "today") return d.toDateString() === today.toDateString();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const nextMonday = new Date(monday);
  nextMonday.setDate(monday.getDate() + 7);
  return d >= monday && d < nextMonday;
}

function MapScreen({ missions }: { missions: ApiMissionItem[] }) {
  const { data: me } = useMe();
  const { t } = useTranslation();
  const departements = useDepartements();
  const canAdminMissions = canAny(me, [
    "missions.create",
    "missions.edit",
    "missions.delete",
    "missions.assign_team",
    "missions.validate",
  ]);
  const [status, setStatus] = useState("");
  const [period, setPeriod] = useState("");
  const [dept, setDept] = useState("");
  const [selId, setSelId] = useState<string | null>(null);

  const located = useMemo(() => withCoords(missions), [missions]);
  const unlocated = missions.length - located.length;
  const conflicts = useMemo(() => zoneConflicts(located), [located]);

  const shown = located.filter(
    (m) =>
      m.statut !== "annulee" &&
      (!status || missionStatus(m.statut).group === status) &&
      (!dept || m.departement === dept) &&
      inPeriod(m.date_debut, period),
  );
  const sel = located.find((m) => m.id_mission === selId) ?? null;
  const points = shown.map((m) => ({ id: m.id_mission, lat: m.lat, lng: m.lng, color: missionStatus(m.statut).color, label: m.titre }));

  const pill = (active: boolean) =>
    `shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
      active ? "bg-ink text-white" : "bg-white text-soft ring-1 ring-line hover:text-ink hover:ring-stone-300"
    }`;

  return (
    // Hauteur explicite (= zone sous l'en-tête et au-dessus de la barre d'onglets) : le gabarit de page n'a pas de hauteur propre
    <div className="flex h-[calc(100dvh-8rem)] min-h-0 flex-col-reverse lg:h-[calc(100dvh-4rem)] lg:flex-row">
      {/* ── Panneau : filtres, alertes, liste ou fiche ── */}
      <aside className="flex min-h-0 flex-1 flex-col border-t border-line bg-cream lg:w-[27rem] lg:flex-none lg:border-r lg:border-t-0">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {sel ? (
            <MissionPanel key={sel.id_mission} m={sel} onBack={() => setSelId(null)} />
          ) : (
            <>
              <header className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="kicker">{t("missions.kicker", "Coordination terrain")}</p>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-ink">{t("missions.title", "Carte des missions")}</h1>
                  </div>
                  {canAdminMissions && (
                    <Link
                      href="/admin/missions"
                      className="btn text-xs py-1.5 px-3 shrink-0"
                      title={t("missions.manage", "Gérer les missions")}
                    >
                      <ShieldCheck size={14} /> {t("common.manage", "Gérer")}
                    </Link>
                  )}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm text-soft">
                  {(["a_venir", "en_cours", "captation_terminee"] as const).map((s) => (
                    <span key={s} className="inline-flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full" style={{ background: missionStatus(s).color }} />
                      {s === "captation_terminee" ? t("missions.completed", "Terminée") : s === "en_cours" ? t("missions.active", "En cours") : t("missions.upcoming", "À venir")}
                    </span>
                  ))}
                </div>
              </header>

              <SiteScopeNotice subject="les missions" />

              <div className="space-y-2.5">
                <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
                  {STATUS_FILTERS.map((f) => (
                    <button key={f.id || "all"} type="button" aria-pressed={status === f.id} onClick={() => setStatus(f.id)} className={pill(status === f.id)}>
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label={t("missions.map.period")} className="field !min-h-10 !rounded-xl !text-[15px]">
                    {periods().map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                  <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label={t("calendar.form.departmentShort")} className="field !min-h-10 !rounded-xl !text-[15px]">
                    <option value="">{t("missions.map.allUnits")}</option>
                    {departements.data?.map((d) => <option key={d.id_departement} value={d.id_departement}>{d.nom}</option>)}
                  </select>
                </div>
              </div>

              {/* Alerte : même jour, même zone, équipes différentes */}
              {conflicts.map(([a, b]) => (
                <div key={a.id_mission + b.id_mission} role="alert" className="flex gap-3 rounded-xl bg-amber-50 p-3.5 text-sm ring-1 ring-amber-200">
                  <AlertTriangle size={18} aria-hidden className="mt-0.5 shrink-0 text-accent-dark" />
                  <p className="text-ink">
                    <strong className="text-accent-dark">{t("notices.missionsConflict.badge", "Même zone, même jour.")}</strong>{" "}
                    {t("notices.missionsConflict.message", { a: a.titre, b: b.titre }, `« ${a.titre} » et « ${b.titre} » mobilisent deux équipes différentes à moins de 2 km. Coordonnez-vous ou regroupez.`)}
                  </p>
                </div>
              ))}

              {shown.length ? (
                <ul className="space-y-2">
                  {shown.map((m) => (
                    <li key={m.id_mission}>
                      <MissionRow m={m} onOpen={() => setSelId(m.id_mission)} />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="card py-8 text-center">
                  <p className="font-medium text-ink">{t("missions.map.noResults")}</p>
                  <p className="mt-1 text-sm text-soft">{t("missions.map.widen")}</p>
                </div>
              )}

              {unlocated > 0 && (
                <p className="flex items-center gap-2 text-sm text-soft">
                  <MapPinOff size={15} aria-hidden /> {t(unlocated > 1 ? "missions.map.unlocatedMany" : "missions.map.unlocatedOne", { count: unlocated })}
                </p>
              )}
            </>
          )}
        </div>
      </aside>

      {/* ── Carte ── */}
      <div className="relative isolate h-[42%] shrink-0 lg:h-auto lg:flex-1">
        <LeafletMap points={points} selectedId={selId ?? undefined} onSelect={setSelId} />
      </div>
    </div>
  );
}

function MissionRow({ m, onOpen }: { m: MapMission; onOpen: () => void }) {
  const s = missionStatus(m.statut);
  return (
    <button type="button" onClick={onOpen} className="card lift group flex w-full items-center gap-3 !p-3.5 text-left">
      <span className="h-12 w-1.5 shrink-0 rounded-full" style={{ background: s.color }} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${s.chip}`}>{s.label}</span>
          {m.departement_nom && <span className="truncate text-xs font-medium text-soft">{m.departement_nom}</span>}
        </span>
        <span className="mt-1 block font-semibold leading-snug text-ink">{m.titre}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-soft">
          <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden /> {fmtMissionTime(m.date_debut)}</span>
          {m.responsable_nom && <span className="inline-flex items-center gap-1"><Users size={13} aria-hidden /> {m.responsable_nom}</span>}
        </span>
      </span>
      <ChevronRight size={18} aria-hidden className="shrink-0 text-soft/50 transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}
