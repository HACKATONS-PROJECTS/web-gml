"use client";
import { tr } from "@/lib/i18n-core";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Loader2, MapPin, Navigation, Users } from "lucide-react";
import QueryBoundary from "@/components/QueryBoundary";
import TachesBoard, { type Candidat } from "@/components/taches/TachesBoard";
import ObservationsClient from "@/components/missions/ObservationsClient";
import type { MissionDetail } from "@/lib/api/projects";
import { getErrorMessage } from "@/lib/api/client";
import { NEXT_STEP, PRESTATIONS, fmtMissionTime, missionStatus, type MapMission } from "@/lib/missions";
import { can } from "@/lib/permissions";
import { useFieldMission, useMe, useUpdateMissionStatus } from "@/lib/queries";

/** Libellé du rôle dans l'équipe (traduit), « Équipe » à défaut. */
const roleLabel = (role: string) => (role ? tr(`labels.missionRoles.${role}`, tr("missions.panel.team")) : tr("missions.panel.team"));

/** Personnes affectables à une tâche de mission : l'équipe, plus le responsable s'il n'en fait pas partie. */
export function candidatsMission(d: MissionDetail): Candidat[] {
  const out: Candidat[] = d.equipe.map((t) => ({ id: t.utilisateur, nom: t.utilisateur_nom ?? tr("missions.panel.member"), detail: roleLabel(t.role) }));
  if (d.responsable && !out.some((c) => c.id === d.responsable)) out.unshift({ id: d.responsable, nom: d.responsable_nom ?? tr("labels.missionRoles.responsable"), detail: tr("labels.missionRoles.responsable") });
  return out;
}

/** Fiche résumée d'une mission (client, équipe, horaires, consignes) + changement de statut en un clic. */
export default function MissionPanel({ m, onBack }: { m: MapMission; onBack: () => void }) {
  const { data: me } = useMe();
  const q = useFieldMission(m.id_mission);
  const update = useUpdateMissionStatus();
  const status = missionStatus(m.statut);
  const next = NEXT_STEP[m.statut as keyof typeof NEXT_STEP];
  const route = `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}`;

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="link-action -ml-2">
        <ArrowLeft size={16} aria-hidden /> {tr("missions.panel.allMissions")}
      </button>

      <div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold ring-1 ${status.chip}`}>
          <span className="size-2 rounded-full" style={{ background: status.color }} /> {status.label}
        </span>
        <h2 className="mt-2 font-display text-xl font-bold leading-snug text-ink">{m.titre}</h2>
        <p className="mt-1 text-sm text-soft">
          {m.reference} · {PRESTATIONS[m.type_prestation] ?? PRESTATIONS.autre}
          {m.departement_nom && <> · {m.departement_nom}</>}
        </p>
      </div>

      {/* Action terrain en un clic */}
      {next && can(me, "missions.update_status") && (
        <div>
          <button data-dokotia="statut-mission"
            type="button"
            className={`btn w-full !min-h-12 !text-base ${next.to === "en_cours" ? "" : "!bg-none !bg-ink !text-white"}`}
            disabled={update.isPending}
            onClick={() => update.mutate({ id: m.id_mission, statut: next.to })}
          >
            {update.isPending && <Loader2 size={18} className="animate-spin" aria-hidden />} {next.label}
          </button>
          {update.isError && <p role="alert" className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-urgent ring-1 ring-red-200">{getErrorMessage(update.error)}</p>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <a href={route} target="_blank" rel="noreferrer" className="btn-ghost !min-h-11">
          <Navigation size={16} aria-hidden /> {tr("missions.panel.route")}
        </a>
        <Link href="/calendrier" className="btn-ghost !min-h-11">
          <CalendarDays size={16} aria-hidden /> {tr("nav.calendar")}
        </Link>
      </div>

      <QueryBoundary query={q}>
        {(d) => (
          <div className="space-y-4">
            <dl className="divide-y divide-line rounded-xl border border-line bg-white px-4 text-[15px]">
              {d.client_nom && <Row label={tr("missions.panel.client")} value={d.client_nom} />}
              <Row label={tr("missions.panel.start")} value={fmtMissionTime(d.date_debut)} />
              {d.date_depart && <Row label={tr("missions.panel.departure")} value={fmtMissionTime(d.date_depart)} />}
              {d.date_installation && <Row label={tr("missions.panel.setup")} value={fmtMissionTime(d.date_installation)} />}
              {d.date_fin && <Row label={tr("missions.panel.plannedEnd")} value={fmtMissionTime(d.date_fin)} />}
              {d.responsable_nom && <Row label={tr("labels.missionRoles.responsable")} value={d.responsable_nom} />}
            </dl>

            {d.adresse && (
              <p className="flex gap-2 text-[15px] text-ink">
                <MapPin size={17} aria-hidden className="mt-0.5 shrink-0 text-soft" />
                <span>
                  {d.adresse}
                  {d.indications_acces && <span className="block text-sm text-soft">{d.indications_acces}</span>}
                </span>
              </p>
            )}

            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><Users size={16} aria-hidden /> {tr("missions.panel.mobilizedTeam")}</p>
              {d.equipe.length ? (
                <ul className="flex flex-wrap gap-1.5">
                  {d.equipe.map((t) => (
                    <li key={t.id_affectation} className="rounded-full bg-white px-3 py-1 text-sm ring-1 ring-line">
                      <span className="font-medium text-ink">{t.utilisateur_nom ?? tr("missions.panel.member")}</span>
                      <span className="text-soft"> · {roleLabel(t.role)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-soft">{tr("missions.panel.noTeam")}</p>
              )}
            </div>

            <TachesBoard
              mission={d.id_mission}
              candidats={candidatsMission(d)}
              peutCreer={Boolean(me && (me.id_utilisateur === d.responsable || can(me, "projects.task")))}
            />

            <ObservationsClient mission={d} />

            {[
              [tr("missions.panel.instructions"), d.consignes],
              [tr("missions.panel.deliverables"), d.livrables_attendus],
              [tr("missions.panel.equipment"), d.materiel_reserve],
            ].map(([title, text]) =>
              text ? (
                <div key={title}>
                  <p className="mb-1 text-sm font-semibold text-ink">{title}</p>
                  <p className="whitespace-pre-line text-[15px] leading-relaxed text-soft">{text}</p>
                </div>
              ) : null,
            )}
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <dt className="text-soft">{label}</dt>
      <dd className="text-right font-medium text-ink">{value}</dd>
    </div>
  );
}
