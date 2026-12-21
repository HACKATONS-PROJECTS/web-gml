"use client";
import { tr } from "@/lib/i18n-core";
import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  Filter,
  MapPin,
  MapPinOff,
  MapPinned,
  MessageSquareQuote,
  Plus,
  Ban,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import ConfirmModal from "./ConfirmModal";
import CreateMissionModal from "./CreateMissionModal";
import { MissionTachesModal } from "@/components/taches/TachesModals";
import MissionTeamModal from "@/components/missions/MissionTeamModal";
import { MissionObservationsModal } from "@/components/missions/ObservationsClient";
import QueryBoundary from "@/components/QueryBoundary";
import TableActionsMenu from "@/components/TableActionsMenu";
import type { ApiMissionItem, MissionStatut } from "@/lib/api/projects";
import { fmtDate } from "@/lib/format";
import { fmtMissionTime, MISSION_STATUS, PRESTATIONS } from "@/lib/missions";
import { can } from "@/lib/permissions";
import { useDeleteMission, useFieldMissions, useMe, useSites, useUpdateMissionStatus } from "@/lib/queries";
import { TablePager, usePaged } from "@/components/TablePager";

export default function MissionsManager() {
  const { data: me } = useMe();
  const missionsQ = useFieldMissions();
  const sitesQ = useSites();
  const deleteMission = useDeleteMission();
  const canDelete = can(me, "missions.delete");
  const [missionASupprimer, setMissionASupprimer] = useState<ApiMissionItem | null>(null);
  // Annulation : managers et responsables (droit de modification)
  const updateStatus = useUpdateMissionStatus();
  const canCancel = can(me, "missions.edit");
  const canAssignTeam = can(me, "missions.assign_team");
  const [equipeMission, setEquipeMission] = useState<ApiMissionItem | null>(null);
  const [missionAAnnuler, setMissionAAnnuler] = useState<ApiMissionItem | null>(null);

  const [search, setSearch] = useState("");
  const [statutFilter, setStatutFilter] = useState<string>("");
  const [siteFilter, setSiteFilter] = useState<string>("");
  const [geoFilter, setGeoFilter] = useState<"all" | "located" | "unlocated">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [tachesMission, setTachesMission] = useState<string | null>(null);
  const [avisMission, setAvisMission] = useState<string | null>(null);
  const canSeeAvis = can(me, "clients.view");

  const missions = missionsQ.data ?? [];

  // Statistiques rapides
  const stats = useMemo(() => {
    const total = missions.length;
    const aVenir = missions.filter((m) => m.statut === "a_venir").length;
    const enCours = missions.filter((m) => m.statut === "en_cours").length;
    const geolocalisees = missions.filter((m) => {
      const lat = Number(m.localisation?.latitude);
      const lng = Number(m.localisation?.longitude);
      return Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng);
    }).length;
    return { total, aVenir, enCours, geolocalisees };
  }, [missions]);

  // Filtrage
  const filtered = useMemo(() => {
    return missions.filter((m) => {
      if (statutFilter && m.statut !== statutFilter) return false;
      if (siteFilter && m.site !== siteFilter) return false;

      const hasGeo = Boolean(
        m.localisation?.latitude &&
        m.localisation?.longitude &&
        !isNaN(Number(m.localisation.latitude))
      );
      if (geoFilter === "located" && !hasGeo) return false;
      if (geoFilter === "unlocated" && hasGeo) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchTitle = m.titre?.toLowerCase().includes(q);
        const matchRef = m.reference?.toLowerCase().includes(q);
        const matchResp = m.responsable_nom?.toLowerCase().includes(q);
        const matchAdr = m.adresse?.toLowerCase().includes(q);
        const matchSite = m.site_nom?.toLowerCase().includes(q);
        if (!matchTitle && !matchRef && !matchResp && !matchAdr && !matchSite) return false;
      }
      return true;
    });
  }, [missions, statutFilter, siteFilter, geoFilter, search]);
  const missPaged = usePaged(filtered, `${search}`);

  return (
    <div className="space-y-6">
      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="card !p-4">
          <p className="text-xs font-medium text-soft">{tr("admin.missions.totalMissions")}</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">{stats.total}</p>
        </div>
        <div className="card !p-4 border-l-4 border-l-amber-500">
          <p className="text-xs font-medium text-amber-700">{tr("admin.missions.venir")}</p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-900">{stats.aVenir}</p>
        </div>
        <div className="card !p-4 border-l-4 border-l-urgent">
          <p className="text-xs font-medium text-urgent">{tr("admin.missions.cours")}</p>
          <p className="mt-1 font-display text-2xl font-bold text-red-900">{stats.enCours}</p>
        </div>
        <div className="card !p-4 border-l-4 border-l-accent">
          <p className="text-xs font-medium text-accent-dark">{tr("admin.missions.geolocaliseesCarte")}</p>
          <p className="mt-1 font-display text-2xl font-bold text-accent-dark">{stats.geolocalisees} / {stats.total}</p>
        </div>
      </div>

      {/* ── Actions & Filtres ── */}
      <div className="card space-y-4 !p-4 sm:!p-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
            <input
              type="text"
              placeholder={tr("admin.missions.rechercherTitreReferenceCollaborateur")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper pl-9 pr-3 py-2 text-sm text-ink placeholder:text-soft focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statutFilter}
              onChange={(e) => setStatutFilter(e.target.value)}
              aria-label={tr("admin.missions.filtrerStatut")}
              className="rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="">{tr("admin.missions.tousStatuts")}</option>
              {Object.entries(MISSION_STATUS).map(([key, st]) => (
                <option key={key} value={key}>
                  {st.label}
                </option>
              ))}
            </select>

            <select
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value)}
              aria-label={tr("admin.missions.filtrerSite")}
              className="rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="">{tr("admin.missions.tousSites")}</option>
              {(sitesQ.data ?? []).map((s) => (
                <option key={s.id_site} value={s.id_site}>
                  {s.nom}
                </option>
              ))}
            </select>

            <select
              value={geoFilter}
              onChange={(e) => setGeoFilter(e.target.value as "all" | "located" | "unlocated")}
              aria-label={tr("admin.missions.filtrerGeolocalisation")}
              className="rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="all">{tr("admin.missions.toutesLocalisations")}</option>
              <option value="located">{tr("admin.missions.geolocalisees")}</option>
              <option value="unlocated">{tr("admin.missions.sansCoordonneesGps")}</option>
            </select>

            {can(me, "missions.create") && (
              <button data-gmlia="nouvelle-mission"
                type="button"
                onClick={() => setModalOpen(true)}
                className="btn !w-auto"
              >
                <Plus size={16} /> {tr("admin.missions.nouvelleMission")}
              </button>
            )}
          </div>
        </div>

        {/* ── Tableau des missions ── */}
        <QueryBoundary query={missionsQ}>
          {() => (
            <>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-sm text-ink">
                <thead className="border-b border-line bg-paper/60 text-xs font-semibold uppercase tracking-wider text-soft">
                  <tr>
                    <th scope="col" className="min-w-[240px] px-4 py-3">{tr("admin.missions.missionReference")}</th>
                    <th scope="col" className="min-w-[130px] px-4 py-3">{tr("admin.missions.prestation")}</th>
                    <th scope="col" className="px-4 py-3">{tr("admin.missions.statut")}</th>
                    <th scope="col" className="min-w-[240px] px-4 py-3">{tr("admin.missions.zoneAdresse")}</th>
                    <th scope="col" className="px-4 py-3">{tr("admin.missions.localisationGps")}</th>
                    <th scope="col" className="min-w-[160px] px-4 py-3">{tr("admin.missions.responsable")}</th>
                    <th scope="col" className="min-w-[170px] px-4 py-3">{tr("admin.missions.dates")}</th>
                    <th scope="col" className="px-4 py-3 text-right">{tr("admin.missions.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-soft">
                        {tr("admin.missions.aucuneMissionNeCorrespond")}
                      </td>
                    </tr>
                  ) : (
                    missPaged.pageItems.map((m) => {
                      const st = MISSION_STATUS[m.statut as MissionStatut] ?? MISSION_STATUS.a_venir;
                      const prest = PRESTATIONS[m.type_prestation] ?? m.type_prestation;
                      const hasGeo = Boolean(
                        m.localisation?.latitude &&
                        m.localisation?.longitude &&
                        !isNaN(Number(m.localisation.latitude))
                      );

                      return (
                        <tr key={m.id_mission} className="hover:bg-paper/40 transition-colors">
                          <td className="px-4 py-3.5">
                            <span className="font-semibold text-ink block">{m.titre}</span>
                            <span className="font-mono text-xs text-soft">{m.reference}</span>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap text-soft">
                            {prest}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${st.chip}`}>
                              {st.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-soft max-w-xs">
                            <p className="font-medium text-ink">{m.site_nom ?? "—"}</p>
                            {m.adresse && <p className="truncate text-soft/80" title={m.adresse}>{m.adresse}</p>}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            {hasGeo ? (
                              <span
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200"
                                title={tr("admin.missions.coordonneesGps", { latitude: m.localisation?.latitude, longitude: m.localisation?.longitude })}
                              >
                                <MapPin size={12} /> {Number(m.localisation?.latitude).toFixed(3)}, {Number(m.localisation?.longitude).toFixed(3)}
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-0.5 text-xs font-medium text-soft ring-1 ring-line"
                                title={tr("admin.missions.missionNPasEncore")}
                              >
                                <MapPinOff size={12} /> {tr("admin.missions.nonGeolocalisee")}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-soft whitespace-nowrap">
                            {m.responsable_nom ? (
                              <span className="font-medium text-ink">{m.responsable_nom}</span>
                            ) : (
                              <span className="italic text-soft/70">{tr("admin.missions.nonAssigne")}</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-soft whitespace-nowrap">
                            {m.date_debut ? (
                              <div>
                                <p className="font-medium text-ink">{fmtMissionTime(m.date_debut)}</p>
                                {m.date_fin && <p>{tr("admin.missions.au")} {fmtMissionTime(m.date_fin)}</p>}
                              </div>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <TableActionsMenu
                              triggerLabel={tr("admin.missions.actions2", { titre: m.titre })}
                              items={[
                                canAssignTeam && {
                                  label: tr("admin.missions.gererEquipe"),
                                  icon: <Users size={15} />,
                                  onClick: () => setEquipeMission(m),
                                },
                                {
                                  label: tr("admin.missions.gererTaches"),
                                  icon: <ClipboardList size={15} />,
                                  onClick: () => setTachesMission(m.id_mission),
                                },
                                canSeeAvis && {
                                  label: tr("admin.missions.avisClient"),
                                  icon: <MessageSquareQuote size={15} />,
                                  onClick: () => setAvisMission(m.id_mission),
                                },
                                {
                                  label: tr("admin.missions.voirCarte"),
                                  icon: <MapPinned size={15} />,
                                  href: "/carte-missions",
                                },
                                canCancel && m.statut !== "annulee" && m.statut !== "livree" && {
                                  label: tr("admin.missions.annulerMission"),
                                  icon: <Ban size={15} />,
                                  onClick: () => setMissionAAnnuler(m),
                                  variant: "warning",
                                },
                                canDelete && {
                                  label: tr("admin.missions.supprimerMission"),
                                  icon: <Trash2 size={15} />,
                                  onClick: () => setMissionASupprimer(m),
                                  variant: "danger",
                                  divider: true,
                                },
                              ]}
                            />
                          </td>



                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <TablePager page={missPaged.page} pages={missPaged.pages} total={missPaged.total} onChange={missPaged.setPage} />
            </>
          )}
        </QueryBoundary>
      </div>

      <CreateMissionModal open={modalOpen} onClose={() => setModalOpen(false)} />
      <MissionTachesModal missionId={tachesMission} onClose={() => setTachesMission(null)} />
      <MissionTeamModal mission={equipeMission} onClose={() => setEquipeMission(null)} />
      <MissionObservationsModal missionId={avisMission} onClose={() => setAvisMission(null)} />
      <ConfirmModal
        open={!!missionASupprimer}
        onClose={() => setMissionASupprimer(null)}
        onConfirm={() => (missionASupprimer ? deleteMission.mutateAsync(missionASupprimer.id_mission) : undefined)}
        title={tr("admin.missions.supprimerMission")}
        message={
          <>
            {tr("admin.missions.supprimerDefinitivementMission")} <strong>{missionASupprimer?.titre}</strong> ({missionASupprimer?.reference}{tr("admin.missions.sonEquipeSesTaches")}
          </>
        }
        confirmLabel={tr("admin.missions.supprimer")}
      />
      <ConfirmModal
        open={!!missionAAnnuler}
        onClose={() => setMissionAAnnuler(null)}
        onConfirm={() =>
          missionAAnnuler ? updateStatus.mutateAsync({ id: missionAAnnuler.id_mission, statut: "annulee" }) : undefined
        }
        title={tr("admin.missions.annulerMission")}
        message={
          <>
            {tr("admin.missions.annulerMission")} <strong>{missionAAnnuler?.titre}</strong> ({missionAAnnuler?.reference}{tr("admin.missions.elleResteraVisibleAvec")}
          </>
        }
        confirmLabel={tr("admin.missions.annulerMission")}
        cancelLabel={tr("admin.missions.garderMission")}
      />
    </div>
  );
}
