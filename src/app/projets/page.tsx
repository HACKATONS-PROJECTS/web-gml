"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderKanban,
  LayoutGrid,
  List,
  MapPin,
  MapPinned,
  Plus,
  Search,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import QueryBoundary from "@/components/QueryBoundary";
import SiteScopeNotice from "@/components/SiteScopeNotice";
import Modal from "@/components/admin/Modal";
import type { ApiProjetItem, ProjetStatut } from "@/lib/api/projects";
import { can } from "@/lib/permissions";
import {
  useAllProjects,
  useFieldMissions,
  useMe,
  useProjectDetail,
  useSites,
} from "@/lib/queries";
import { getDateLocale, tr, useTranslation } from "@/lib/i18n";
import { missionStatus } from "@/lib/missions";
import { TablePager, usePaged } from "@/components/TablePager";

const STATUT_CONFIG: Record<
  ProjetStatut,
  { label: string; chip: string; dot: string; icon: typeof Clock }
> = {
  planifie: {
    get label() { return tr("projects.status.planifie"); },
    chip: "bg-amber-50 text-amber-900 ring-amber-200",
    dot: "bg-amber-500",
    icon: Clock,
  },
  en_cours: {
    get label() { return tr("projects.status.en_cours"); },
    chip: "bg-blue-50 text-blue-900 ring-blue-200",
    dot: "bg-blue-500",
    icon: Clock,
  },
  termine: {
    get label() { return tr("projects.status.termine"); },
    chip: "bg-emerald-50 text-emerald-900 ring-emerald-200",
    dot: "bg-emerald-500",
    icon: CheckCircle2,
  },
  annule: {
    get label() { return tr("projects.status.annule"); },
    chip: "bg-stone-100 text-stone-700 ring-stone-200",
    dot: "bg-stone-400",
    icon: AlertCircle,
  },
};

export default function ProjetsPage() {
  const { data: me } = useMe();
  const { t } = useTranslation();
  const projectsQuery = useAllProjects();
  const sitesQuery = useSites();
  const missionsQuery = useFieldMissions();

  const [search, setSearch] = useState("");
  const [selectedStatut, setSelectedStatut] = useState<string>("all");
  const [selectedSite, setSelectedSite] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [activeProject, setActiveProject] = useState<ApiProjetItem | null>(null);

  const projects = projectsQuery.data ?? [];

  // Compteurs par statut
  const stats = useMemo(() => {
    return {
      total: projects.length,
      en_cours: projects.filter((p) => p.statut === "en_cours").length,
      planifie: projects.filter((p) => p.statut === "planifie").length,
      termine: projects.filter((p) => p.statut === "termine").length,
      annule: projects.filter((p) => p.statut === "annule").length,
    };
  }, [projects]);

  // Filtrage
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (selectedStatut !== "all" && p.statut !== selectedStatut) return false;
      if (
        selectedSite !== "all" &&
        p.sites_noms &&
        !p.sites_noms.some((s) => s.toLowerCase() === selectedSite.toLowerCase())
      ) {
        return false;
      }
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchNom = p.nom?.toLowerCase().includes(query);
        const matchDesc = p.description?.toLowerCase().includes(query);
        const matchResp = p.responsable_nom?.toLowerCase().includes(query);
        if (!matchNom && !matchDesc && !matchResp) return false;
      }
      return true;
    });
  }, [projects, selectedStatut, selectedSite, search]);
  const projPaged = usePaged(filteredProjects, `${search}|${selectedStatut}|${selectedSite}|${viewMode}`);

  const canManage = can(me, "projects.create") || can(me, "projects.edit");

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={t("projects.kicker", "Opérations & livrables")}
        title={t("projects.title", "Projets d’entreprise")}
        description={t("projects.description", "Vue transverse des grands projets, de leurs jalons opérationnels et des missions rattachées par pôle et par site.")}
      >
        <div className="flex items-center gap-2">
          {canManage && (
            <Link href="/admin/projets" className="btn">
              <ShieldCheck size={16} /> {tr("projects.page.admin")}
            </Link>
          )}
          <Link href="/calendrier" className="btn-ghost !w-auto">
            <Calendar size={16} /> {tr("projects.page.calendarView")}
          </Link>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8 space-y-6">
        <SiteScopeNotice subject="les projets" />

        {/* Tuiles d'indicateurs synthétiques */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div
            onClick={() => setSelectedStatut("all")}
            className={`card cursor-pointer p-4 transition-all ${
              selectedStatut === "all" ? "ring-2 ring-accent" : "hover:border-stone-300"
            }`}
          >
            <div className="flex items-center justify-between text-soft">
              <span className="text-xs font-semibold uppercase tracking-wider">{tr("projects.page.all")}</span>
              <FolderKanban size={18} />
            </div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-ink">
              {stats.total}
            </div>
          </div>

          <div
            onClick={() => setSelectedStatut("en_cours")}
            className={`card cursor-pointer p-4 transition-all ${
              selectedStatut === "en_cours" ? "ring-2 ring-blue-500" : "hover:border-stone-300"
            }`}
          >
            <div className="flex items-center justify-between text-blue-700">
              <span className="text-xs font-semibold uppercase tracking-wider">{tr("projects.status.en_cours")}</span>
              <div className="size-2 rounded-full bg-blue-500" />
            </div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-blue-800">
              {stats.en_cours}
            </div>
          </div>

          <div
            onClick={() => setSelectedStatut("planifie")}
            className={`card cursor-pointer p-4 transition-all ${
              selectedStatut === "planifie" ? "ring-2 ring-amber-500" : "hover:border-stone-300"
            }`}
          >
            <div className="flex items-center justify-between text-amber-700">
              <span className="text-xs font-semibold uppercase tracking-wider">{tr("projects.page.planned")}</span>
              <div className="size-2 rounded-full bg-amber-500" />
            </div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-amber-800">
              {stats.planifie}
            </div>
          </div>

          <div
            onClick={() => setSelectedStatut("termine")}
            className={`card cursor-pointer p-4 transition-all ${
              selectedStatut === "termine" ? "ring-2 ring-emerald-500" : "hover:border-stone-300"
            }`}
          >
            <div className="flex items-center justify-between text-emerald-700">
              <span className="text-xs font-semibold uppercase tracking-wider">{tr("projects.page.done")}</span>
              <div className="size-2 rounded-full bg-emerald-500" />
            </div>
            <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-emerald-800">
              {stats.termine}
            </div>
          </div>
        </div>

        {/* Barre de recherche et filtres */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-soft pointer-events-none"
              />
              <input
                type="text"
                placeholder={tr("projects.page.search")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="field !pl-10 !py-2 !text-sm !rounded-xl"
              />
            </div>

            <select
              value={selectedSite}
              onChange={(e) => setSelectedSite(e.target.value)}
              className="field !py-2 !text-sm !rounded-xl !w-auto"
            >
              <option value="all">{tr("calendar.form.allSites")}</option>
              {sitesQuery.data?.map((site) => (
                <option key={site.id_site} value={site.nom}>
                  {site.nom}{site.adresse ? ` (${site.adresse})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-white p-1 ring-1 ring-line shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === "grid" ? "bg-ink text-white" : "text-soft hover:text-ink"
              }`}
              title={tr("projects.page.gridView")}
            >
              <LayoutGrid size={18} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === "table" ? "bg-ink text-white" : "text-soft hover:text-ink"
              }`}
              title={tr("projects.page.listView")}
            >
              <List size={18} />
            </button>
          </div>
        </div>

        {/* Liste ou Grille des projets */}
        <QueryBoundary query={projectsQuery} empty={tr("projects.page.empty")}>
          {() => {
            if (filteredProjects.length === 0) {
              return (
                <div className="card p-12 text-center text-soft">
                  <FolderKanban size={36} className="mx-auto mb-3 text-stone-400" />
                  <p className="text-base font-semibold text-ink">{tr("projects.page.noMatch")}</p>
                  <p className="text-xs mt-1">{tr("projects.page.noMatchHint")}</p>
                </div>
              );
            }

            if (viewMode === "grid") {
              return (
                <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {projPaged.pageItems.map((p) => {
                    const st = STATUT_CONFIG[p.statut] ?? STATUT_CONFIG.planifie;
                    return (
                      <div
                        key={p.id_projet}
                        className="card lift flex flex-col justify-between p-5 space-y-4 cursor-pointer"
                        onClick={() => setActiveProject(p)}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${st.chip}`}>
                              <span className={`size-1.5 rounded-full ${st.dot}`} />
                              {st.label}
                            </span>
                            <span className="text-xs font-medium text-soft flex items-center gap-1">
                              <MapPinned size={14} />
                              {p.nb_missions} mission{p.nb_missions > 1 ? "s" : ""}
                            </span>
                          </div>

                          <div>
                            <h3 className="font-display font-bold text-base text-ink hover:text-accent-dark transition-colors">
                              {p.nom}
                            </h3>
                            {p.description && (
                              <p className="text-xs text-soft line-clamp-2 mt-1 leading-relaxed">
                                {p.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2.5 border-t border-line pt-3 text-xs">
                          {p.responsable_nom && (
                            <div className="flex items-center justify-between text-ink">
                              <span className="text-soft flex items-center gap-1.5">
                                <User size={14} className="text-soft shrink-0" />
                                {tr("labels.missionRoles.responsable")}
                              </span>
                              <span className="font-semibold">{p.responsable_nom}</span>
                            </div>
                          )}

                          <div className="flex items-center justify-between text-ink">
                            <span className="text-soft flex items-center gap-1.5">
                              <Calendar size={14} className="text-soft shrink-0" />
                              {tr("projects.page.period")}
                            </span>
                            <span className="font-medium">
                              {p.date_debut
                                ? new Date(p.date_debut).toLocaleDateString(getDateLocale(), {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })
                                : "—"}
                              {" → "}
                              {p.date_fin
                                ? new Date(p.date_fin).toLocaleDateString(getDateLocale(), {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })
                                : tr("projects.page.undefinedF")}
                            </span>
                          </div>

                          {p.sites_noms && p.sites_noms.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {p.sites_noms.map((siteNom) => (
                                <span
                                  key={siteNom}
                                  className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700"
                                >
                                  <MapPin size={11} className="text-stone-500" />
                                  {siteNom}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <TablePager page={projPaged.page} pages={projPaged.pages} total={projPaged.total} onChange={projPaged.setPage} className="mt-4 rounded-xl border border-line bg-white" />
                </>
              );
            }

            // Vue Table
            return (
              <>
              <div className="overflow-x-auto rounded-xl border border-line bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line bg-paper/60 text-xs font-semibold uppercase tracking-wider text-soft">
                    <tr>
                      <th className="min-w-[260px] px-4 py-3">{tr("labels.eventTypes.projet")}</th>
                      <th className="px-4 py-3">{tr("common.status")}</th>
                      <th className="min-w-[170px] px-4 py-3">{tr("labels.missionRoles.responsable")}</th>
                      <th className="min-w-[180px] px-4 py-3">{tr("projects.page.sites")}</th>
                      <th className="min-w-[160px] px-4 py-3">{tr("projects.page.period")}</th>
                      <th className="px-4 py-3 text-right">{tr("labels.layers.mission")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {projPaged.pageItems.map((p) => {
                      const st = STATUT_CONFIG[p.statut] ?? STATUT_CONFIG.planifie;
                      return (
                        <tr
                          key={p.id_projet}
                          onClick={() => setActiveProject(p)}
                          className="hover:bg-paper/40 cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-ink">{p.nom}</div>
                            {p.description && (
                              <div className="text-xs text-soft line-clamp-1 max-w-sm mt-0.5">
                                {p.description}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${st.chip}`}>
                              <span className={`size-1.5 rounded-full ${st.dot}`} />
                              {st.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-ink whitespace-nowrap">
                            {p.responsable_nom || "—"}
                          </td>
                          <td className="px-4 py-3.5 text-soft">
                            {p.sites_noms && p.sites_noms.length > 0
                              ? p.sites_noms.join(", ")
                              : tr("calendar.form.allSites")}
                          </td>
                          <td className="px-4 py-3.5 text-soft whitespace-nowrap text-xs">
                            {p.date_debut
                              ? new Date(p.date_debut).toLocaleDateString(getDateLocale())
                              : "—"}{" "}
                            →{" "}
                            {p.date_fin
                              ? new Date(p.date_fin).toLocaleDateString(getDateLocale())
                              : "—"}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold text-ink whitespace-nowrap">
                            {p.nb_missions}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <TablePager page={projPaged.page} pages={projPaged.pages} total={projPaged.total} onChange={projPaged.setPage} />
              </>
            );
          }}
        </QueryBoundary>
      </div>

      {/* Modal Fiche Projet Détaillée */}
      {activeProject && (
        <ProjectDetailModal
          project={activeProject}
          onClose={() => setActiveProject(null)}
        />
      )}
    </div>
  );
}

function ProjectDetailModal({
  project,
  onClose,
}: {
  project: ApiProjetItem;
  onClose: () => void;
}) {
  const detailQuery = useProjectDetail(project.id_projet);
  const missionsQuery = useFieldMissions();

  // Filtrer les missions rattachées à ce projet
  const relatedMissions = useMemo(() => {
    return (missionsQuery.data ?? []).filter(
      (m: any) => m.projet === project.id_projet || m.projet_id === project.id_projet
    );
  }, [missionsQuery.data, project.id_projet]);

  const p = detailQuery.data ?? project;
  const st = STATUT_CONFIG[p.statut] ?? STATUT_CONFIG.planifie;

  return (
    <Modal
      open
      onClose={onClose}
      title={p.nom}
      subtitle={tr("projects.page.modalSubtitle")}
      size="lg"
      icon={<FolderKanban size={20} className="text-accent" />}
    >
      <div className="-mt-2 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${st.chip}`}>
            <span className={`size-1.5 rounded-full ${st.dot}`} />
            {st.label}
          </span>
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700">
            {tr(p.nb_missions > 1 ? "projects.page.linkedMany" : "projects.page.linkedOne", { count: p.nb_missions })}
          </span>
        </div>

        {p.description && (
          <p className="whitespace-pre-line text-sm text-ink/90 leading-relaxed bg-paper/60 p-3.5 rounded-xl border border-line">
            {p.description}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-line p-3 space-y-1">
            <span className="text-soft flex items-center gap-1">
              <Calendar size={13} /> {tr("projects.page.dates")}
            </span>
            <div className="font-semibold text-ink text-sm">
              {p.date_debut ? new Date(p.date_debut).toLocaleDateString(getDateLocale()) : "—"}{" "}
              {tr("projects.page.to")}{" "}
              {p.date_fin ? new Date(p.date_fin).toLocaleDateString(getDateLocale()) : tr("projects.page.undefinedF")}
            </div>
          </div>

          <div className="rounded-xl border border-line p-3 space-y-1">
            <span className="text-soft flex items-center gap-1">
              <User size={13} /> {tr("projects.page.lead")}
            </span>
            <div className="font-semibold text-ink text-sm">
              {p.responsable_nom || tr("projects.page.unassigned")}
            </div>
          </div>
        </div>

        {p.sites_noms && p.sites_noms.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-soft">{tr("projects.page.zones")}</span>
            <div className="flex flex-wrap gap-1.5">
              {p.sites_noms.map((site) => (
                <span
                  key={site}
                  className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700 flex items-center gap-1"
                >
                  <MapPin size={12} className="text-stone-500" />
                  {site}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Section Missions rattachées */}
        <div className="space-y-2.5 border-t border-line pt-4">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-semibold text-sm text-ink flex items-center gap-1.5">
              <MapPinned size={16} className="text-emerald-600" />
              {tr("projects.page.relatedMissions", { count: relatedMissions.length })}
            </h4>
            <Link
              href="/carte-missions"
              onClick={onClose}
              className="text-xs font-semibold text-accent-dark hover:underline flex items-center gap-1"
            >
              {tr("projects.page.seeMap")} <ExternalLink size={12} />
            </Link>
          </div>

          {relatedMissions.length === 0 ? (
            <p className="text-xs text-soft italic py-2">
              {tr("projects.page.noMissions")}
            </p>
          ) : (
            <div className="divide-y divide-line rounded-xl border border-line overflow-hidden">
              {relatedMissions.map((m: any) => (
                <div key={m.id_mission} className="p-3 text-xs flex items-center justify-between hover:bg-paper/50">
                  <div>
                    <div className="font-semibold text-ink">{m.titre}</div>
                    <div className="text-soft flex items-center gap-2 mt-0.5">
                      <span>{tr("projects.page.ref", { ref: m.reference })}</span>
                      {m.site_nom && <span>• {m.site_nom}</span>}
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-800 ring-1 ring-emerald-200">
                    {missionStatus(m.statut).label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            key="close-project-modal"
            onClick={onClose}
            className="btn-ghost !w-auto"
          >
            {tr("common.close")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
