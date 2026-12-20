"use client";
import { tr } from "@/lib/i18n-core";
import Link from "next/link";
import { AlertTriangle, Building2, Clock, ExternalLink, FolderKanban, Loader2, MapPin, MapPinned, User, Users } from "lucide-react";
import Modal from "@/components/admin/Modal";
import QueryBoundary from "@/components/QueryBoundary";
import { getErrorMessage } from "@/lib/api/client";
import { eventType, fmtDayLong, fmtTime, sameDay } from "@/lib/calendar";
import { can } from "@/lib/permissions";
import { useCalendarEvent, useCancelEvent, useJoinEvent, useLeaveEvent, useMe } from "@/lib/queries";

/** Fiche d'une activité : quand, où, qui organise, participation et annulation. */
export default function EventSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const q = useCalendarEvent(id);
  const { data: me } = useMe();
  const join = useJoinEvent();
  const leave = useLeaveEvent();
  const cancel = useCancelEvent();
  const error = join.error || leave.error || cancel.error;
  const row = "flex items-start gap-3 py-2.5 text-[15px]";

  return (
    <Modal
      open
      onClose={onClose}
      title={q.data?.titre ?? tr("calendar.sheet.activity")}
      subtitle={tr("calendar.sheet.subtitle")}
      size="md"
      icon={<Clock size={20} className="text-accent" />}
    >
      <QueryBoundary query={q}>
        {(e) => {
          const t = eventType(e.type_evenement);
          const start = new Date(e.date_debut);
          const end = new Date(e.date_fin);
          const sameDate = sameDay(start, end);
          const mine = e.participations.some((p) => p.utilisateur === me?.id_utilisateur);
          const isOrganizer = e.organisateur === me?.id_utilisateur;
          const place = e.lieu?.nom || e.site_nom;
          const isMission = e.type_evenement === "mission" || !!e.mission;
          const isProjet = e.type_evenement === "projet" || !!e.projet;

          return (
            <div className="-mt-2 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-sm font-semibold ring-1 ${t.chip}`}>{t.label}</span>
                {e.statut === "annule" && <span className="rounded-full bg-red-50 px-2.5 py-1 text-sm font-semibold text-urgent ring-1 ring-red-200">{tr("calendar.sheet.cancelled")}</span>}
                {e.est_en_cours && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">{tr("calendar.items.ongoing")}</span>}
              </div>

              <dl className="divide-y divide-line rounded-xl border border-line px-4">
                <div className={row}>
                  <Clock size={18} aria-hidden className="mt-0.5 shrink-0 text-soft" />
                  <dd className="text-ink">
                    <span className="font-semibold">{fmtDayLong(start)}</span>
                    <br />
                    {e.est_journee_entiere
                      ? tr("calendar.form.allDay")
                      : sameDate
                      ? `${fmtTime(e.date_debut)} – ${fmtTime(e.date_fin)}`
                      : `${fmtTime(e.date_debut)} → ${fmtDayLong(end)} ${fmtTime(e.date_fin)}`}
                  </dd>
                </div>
                {place && (
                  <div className={row}>
                    <MapPin size={18} aria-hidden className="mt-0.5 shrink-0 text-soft" />
                    <dd className="text-ink">{place}</dd>
                  </div>
                )}
                {e.departement_nom && (
                  <div className={row}>
                    <Building2 size={18} aria-hidden className="mt-0.5 shrink-0 text-soft" />
                    <dd className="text-ink">{e.departement_nom}</dd>
                  </div>
                )}
                {e.organisateur_nom && (
                  <div className={row}>
                    <User size={18} aria-hidden className="mt-0.5 shrink-0 text-soft" />
                    <dd className="text-ink">{tr("calendar.sheet.organizedBy", { name: e.organisateur_nom })}</dd>
                  </div>
                )}
                <div className={row}>
                  <Users size={18} aria-hidden className="mt-0.5 shrink-0 text-soft" />
                  <dd className="text-ink">
                    {tr(e.nb_participants > 1 ? "calendar.sheet.participantsMany" : "calendar.sheet.participantsOne", { count: e.nb_participants })}
                  </dd>
                </div>
              </dl>

              {e.description && <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink/90">{e.description}</p>}

              {/* Raccourci vers la mission ou le projet associé */}
              {isMission && (
                <div className="flex items-center justify-between rounded-xl bg-emerald-50/80 p-3 ring-1 ring-emerald-200/70">
                  <div className="flex items-center gap-2.5 text-xs text-emerald-900 font-medium">
                    <MapPinned size={17} className="text-emerald-700" />
                    <span>{tr("calendar.sheet.isMission")}</span>
                  </div>
                  <Link
                    href="/carte-missions"
                    onClick={onClose}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline shrink-0 ml-2"
                  >
                    {tr("calendar.sheet.seeMap")} <ExternalLink size={13} />
                  </Link>
                </div>
              )}

              {isProjet && (
                <div className="flex items-center justify-between rounded-xl bg-indigo-50/80 p-3 ring-1 ring-indigo-200/70">
                  <div className="flex items-center gap-2.5 text-xs text-indigo-900 font-medium">
                    <FolderKanban size={17} className="text-indigo-700" />
                    <span>{tr("calendar.sheet.isProject")}</span>
                  </div>
                  <Link
                    href="/projets"
                    onClick={onClose}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-800 hover:underline shrink-0 ml-2"
                  >
                    {tr("calendar.sheet.seeProject")} <ExternalLink size={13} />
                  </Link>
                </div>
              )}

              {e.conflits.length > 0 && (
                <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-accent-dark ring-1 ring-amber-200">
                  <AlertTriangle size={17} aria-hidden className="mt-0.5 shrink-0" />
                  <span>{tr("calendar.sheet.overlaps", { list: e.conflits.map((c) => c.titre).join(", ") })}</span>
                </p>
              )}

              {error && <p role="alert" className="text-sm text-urgent">{getErrorMessage(error)}</p>}

              {e.statut !== "annule" && !e.est_passe && (
                <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                  {mine ? (
                    <button type="button" className="btn-ghost !w-auto" disabled={leave.isPending} onClick={() => leave.mutate(e.id_evenement)}>
                      {tr("calendar.sheet.leave")}
                    </button>
                  ) : (
                    <button type="button" className="btn" disabled={join.isPending} onClick={() => join.mutate(e.id_evenement)}>
                      {join.isPending && <Loader2 size={16} className="animate-spin" aria-hidden />} {tr("calendar.sheet.join")}
                    </button>
                  )}
                  {(isOrganizer || can(me, "calendar.edit_event")) && (
                    <button
                      type="button"
                      className="ml-auto inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-urgent hover:bg-red-50"
                      disabled={cancel.isPending}
                      onClick={() => cancel.mutate(e.id_evenement)}
                    >
                      {tr("calendar.sheet.cancel")}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        }}
      </QueryBoundary>
    </Modal>
  );
}
