"use client";
import { getDateLocale, tr } from "@/lib/i18n-core";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit2,
  FolderKanban,
  Loader2,
  MapPin,
  MapPinned,
  Plus,
  Search,
  Trash2,
  User,
} from "lucide-react";
import Modal from "@/components/admin/Modal";
import { ProjetTachesModal } from "@/components/taches/TachesModals";
import SearchableSelect from "@/components/SearchableSelect";
import QueryBoundary from "@/components/QueryBoundary";
import TableActionsMenu from "@/components/TableActionsMenu";
import type { ApiProjetItem, ProjetInput, ProjetStatut } from "@/lib/api/projects";
import { getErrorMessage } from "@/lib/api/client";
import { can } from "@/lib/permissions";
import {
  useAllProjects,
  useCreateProject,
  useDeleteProject,
  useDirectory,
  useFieldMissions,
  useMe,
  useSites,
  useUpdateProject,
} from "@/lib/queries";
import { TablePager, usePaged } from "@/components/TablePager";

const STATUT_CONFIG: Record<
  ProjetStatut,
  { label: string; chip: string; dot: string; icon: typeof Clock }
> = {
  planifie: {
    get label() { return tr("admin.projects.planifie"); },
    chip: "bg-amber-50 text-amber-900 ring-amber-200",
    dot: "bg-amber-500",
    icon: Clock,
  },
  en_cours: {
    get label() { return tr("admin.projects.cours"); },
    chip: "bg-blue-50 text-blue-900 ring-blue-200",
    dot: "bg-blue-500",
    icon: Clock,
  },
  termine: {
    get label() { return tr("admin.projects.termine"); },
    chip: "bg-emerald-50 text-emerald-900 ring-emerald-200",
    dot: "bg-emerald-500",
    icon: CheckCircle2,
  },
  annule: {
    get label() { return tr("admin.projects.annule"); },
    chip: "bg-stone-100 text-stone-700 ring-stone-200",
    dot: "bg-stone-400",
    icon: AlertCircle,
  },
};

export default function ProjectsManager() {
  const { data: me } = useMe();
  const canCreate = can(me, "projects.create");
  const canEdit = can(me, "projects.edit");
  const canDelete = can(me, "projects.delete");

  const projectsQuery = useAllProjects();
  const deleteMutation = useDeleteProject();

  const [search, setSearch] = useState("");
  const [selectedStatut, setSelectedStatut] = useState<string>("all");
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingProject, setEditingProject] = useState<ApiProjetItem | null>(null);
  const [deletingProject, setDeletingProject] = useState<ApiProjetItem | null>(null);
  const [tachesProjet, setTachesProjet] = useState<ApiProjetItem | null>(null);

  const projects = projectsQuery.data ?? [];

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (selectedStatut !== "all" && p.statut !== selectedStatut) return false;
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchNom = p.nom?.toLowerCase().includes(query);
        const matchDesc = p.description?.toLowerCase().includes(query);
        const matchResp = p.responsable_nom?.toLowerCase().includes(query);
        if (!matchNom && !matchDesc && !matchResp) return false;
      }
      return true;
    });
  }, [projects, selectedStatut, search]);
  const projPaged = usePaged(filteredProjects, search);

  const handleDelete = async () => {
    if (!deletingProject) return;
    try {
      await deleteMutation.mutateAsync(deletingProject.id_projet);
      setDeletingProject(null);
    } catch {
      // Error handled by react-query / ui
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-soft pointer-events-none"
            />
            <input
              type="text"
              placeholder={tr("admin.projects.rechercherProjet")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="field !pl-10 !py-2 !text-sm !rounded-xl"
            />
          </div>

          <select
            value={selectedStatut}
            onChange={(e) => setSelectedStatut(e.target.value)}
            className="field !py-2 !text-sm !rounded-xl !w-auto"
          >
            <option value="all">{tr("admin.projects.tousStatuts")}</option>
            <option value="planifie">{tr("admin.projects.planifie")}</option>
            <option value="en_cours">{tr("admin.projects.cours")}</option>
            <option value="termine">{tr("admin.projects.termine")}</option>
            <option value="annule">{tr("admin.projects.annule")}</option>
          </select>
        </div>

        {canCreate && (
          <button data-gmlia="nouveau-projet"
            type="button"
            key="btn-new-project"
            onClick={() => {
              setEditingProject(null);
              setModalMode("create");
            }}
            className="btn shrink-0"
          >
            <Plus size={16} /> {tr("admin.projects.nouveauProjet")}
          </button>
        )}
      </div>

      <QueryBoundary query={projectsQuery} empty={tr("admin.projects.aucunProjetEnregistre")}>
        {() => {
          if (filteredProjects.length === 0) {
            return (
              <div className="card p-12 text-center text-soft">
                <FolderKanban size={36} className="mx-auto mb-3 text-stone-400" />
                <p className="text-base font-semibold text-ink">{tr("admin.projects.aucunProjetTrouve")}</p>
                <p className="text-xs mt-1">{tr("admin.projects.creezPremierProjetOu")}</p>
              </div>
            );
          }

          return (
            <>
            <div className="overflow-x-auto rounded-xl border border-line bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-paper/60 text-xs font-semibold uppercase tracking-wider text-soft">
                  <tr>
                    <th className="min-w-[260px] px-4 py-3">{tr("admin.projects.projet")}</th>
                    <th className="px-4 py-3">{tr("admin.projects.statut")}</th>
                    <th className="min-w-[170px] px-4 py-3">{tr("admin.projects.responsable")}</th>
                    <th className="min-w-[180px] px-4 py-3">{tr("admin.projects.sites")}</th>
                    <th className="min-w-[160px] px-4 py-3">{tr("admin.projects.periode")}</th>
                    <th className="px-4 py-3 text-center">{tr("admin.projects.missions")}</th>
                    <th className="px-4 py-3 text-right">{tr("admin.projects.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {projPaged.pageItems.map((p) => {
                    const st = STATUT_CONFIG[p.statut] ?? STATUT_CONFIG.planifie;
                    return (
                      <tr key={p.id_projet} className="hover:bg-paper/40 transition-colors">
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
                          {p.responsable_nom || <span className="text-stone-400 italic">{tr("admin.projects.nonAssigne")}</span>}
                        </td>
                        <td className="px-4 py-3.5 text-soft">
                          {p.sites_noms && p.sites_noms.length > 0 ? (
                            <span className="text-xs">{p.sites_noms.join(", ")}</span>
                          ) : (
                            <span className="text-xs text-stone-400">{tr("admin.projects.tous")}</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-soft whitespace-nowrap text-xs">
                          {p.date_debut ? new Date(p.date_debut).toLocaleDateString(getDateLocale()) : "—"}
                          {" → "}
                          {p.date_fin ? new Date(p.date_fin).toLocaleDateString(getDateLocale()) : "—"}
                        </td>
                        <td className="px-4 py-3.5 text-center font-semibold text-ink whitespace-nowrap">
                          {p.nb_missions}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <TableActionsMenu
                            triggerLabel={tr("admin.projects.actions2", { nom: p.nom })}
                            items={[
                              {
                                label: tr("admin.projects.tachesProjet"),
                                icon: <ClipboardList size={15} />,
                                onClick: () => setTachesProjet(p),
                              },
                              canEdit && {
                                label: tr("admin.projects.modifierProjet"),
                                icon: <Edit2 size={15} />,
                                onClick: () => {
                                  setEditingProject(p);
                                  setModalMode("edit");
                                },
                              },
                              canDelete && {
                                label: tr("admin.projects.supprimerProjet"),
                                icon: <Trash2 size={15} />,
                                onClick: () => setDeletingProject(p),
                                variant: "danger",
                                divider: true,
                              },
                            ]}
                          />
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

      {/* Modal Création / Modification */}
      {modalMode && (
        <ProjectFormModal
          mode={modalMode}
          project={editingProject}
          onClose={() => {
            setModalMode(null);
            setEditingProject(null);
          }}
        />
      )}

      <ProjetTachesModal projet={tachesProjet} onClose={() => setTachesProjet(null)} />

      {/* Confirmation Suppression */}
      {deletingProject && (
        <Modal
          open
          onClose={() => setDeletingProject(null)}
          title={tr("admin.projects.supprimerProjet")}
        >
          <div className="space-y-4">
            <p className="text-sm text-soft">
              {tr("admin.projects.etesVousVouloirSupprimer")}{" "}
              <strong className="text-ink">{deletingProject.nom}</strong> {tr("admin.projects.actionEstIrreversibleRetirera")}
            </p>

            {deleteMutation.isError && (
              <p className="text-xs text-urgent">
                {getErrorMessage(deleteMutation.error)}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                key="cancel-delete"
                onClick={() => setDeletingProject(null)}
                className="btn-ghost !w-auto"
                disabled={deleteMutation.isPending}
              >
                {tr("admin.projects.annuler")}
              </button>
              <button
                type="button"
                key="confirm-delete"
                onClick={handleDelete}
                className="btn !bg-urgent !text-white hover:!bg-red-700 !w-auto"
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending && (
                  <Loader2 size={15} className="animate-spin" />
                )}
                {tr("admin.projects.confirmerSuppression")}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ProjectFormModal({
  mode,
  project,
  onClose,
}: {
  mode: "create" | "edit";
  project: ApiProjetItem | null;
  onClose: () => void;
}) {
  const directoryQuery = useDirectory();
  const sitesQuery = useSites();
  const missionsQuery = useFieldMissions();
  const createMutation = useCreateProject();
  const updateMutation = useUpdateProject();

  const allMissions = missionsQuery.data ?? [];

  const [nom, setNom] = useState(project?.nom ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [statut, setStatut] = useState<ProjetStatut>(project?.statut ?? "planifie");
  const [responsable, setResponsable] = useState<string>(project?.responsable ?? "");
  const [selectedSites, setSelectedSites] = useState<string[]>(project?.sites ?? []);
  const [collaborateurs, setCollaborateurs] = useState<string[]>(project?.collaborateurs ?? []);
  const [selectedMissions, setSelectedMissions] = useState<string[]>(() => {
    if (!project) return [];
    return allMissions.filter((m) => m.projet === project.id_projet).map((m) => m.id_mission);
  });
  const [missionSearch, setMissionSearch] = useState("");
  const [initializedMissions, setInitializedMissions] = useState(false);

  useEffect(() => {
    if (!initializedMissions && project && missionsQuery.data) {
      setSelectedMissions(
        missionsQuery.data.filter((m) => m.projet === project.id_projet).map((m) => m.id_mission)
      );
      setInitializedMissions(true);
    }
  }, [project, missionsQuery.data, initializedMissions]);

  const [dateDebut, setDateDebut] = useState(project?.date_debut ?? "");
  const [dateFin, setDateFin] = useState(project?.date_fin ?? "");
  const [errorMsg, setErrorMsg] = useState("");

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!nom.trim()) {
      setErrorMsg(tr("admin.projects.veuillezRenseignerNomProjet"));
      return;
    }

    if (dateDebut && dateFin && dateDebut > dateFin) {
      setErrorMsg(tr("admin.projects.dateFinDoitEtre"));
      return;
    }

    const payload: ProjetInput = {
      nom: nom.trim(),
      description: description.trim(),
      statut,
      responsable: responsable || null,
      sites: selectedSites,
      date_debut: dateDebut || null,
      date_fin: dateFin || null,
      missions_ids: selectedMissions,
      collaborateurs: collaborateurs.filter((id) => id !== responsable),
    };

    try {
      if (mode === "create") {
        await createMutation.mutateAsync(payload);
      } else if (project) {
        await updateMutation.mutateAsync({ id: project.id_projet, data: payload });
      }
      onClose();
    } catch (err: any) {
      setErrorMsg(getErrorMessage(err) || tr("admin.projects.erreurEstSurvenueLors"));
    }
  };

  const toggleSite = (siteId: string) => {
    setSelectedSites((prev) =>
      prev.includes(siteId) ? prev.filter((id) => id !== siteId) : [...prev, siteId]
    );
  };

  const toggleMission = (missionId: string) => {
    setSelectedMissions((prev) =>
      prev.includes(missionId) ? prev.filter((id) => id !== missionId) : [...prev, missionId]
    );
  };

  const filteredMissionsForSelection = useMemo(() => {
    return allMissions.filter((m) => {
      if (missionSearch.trim()) {
        const q = missionSearch.toLowerCase();
        const mTit = m.titre?.toLowerCase().includes(q);
        const mRef = m.reference?.toLowerCase().includes(q);
        const mSite = m.site_nom?.toLowerCase().includes(q);
        if (!mTit && !mRef && !mSite) return false;
      }
      return true;
    });
  }, [allMissions, missionSearch]);

  const statutOptions = [
    { value: "planifie", label: tr("admin.projects.planifie"), badge: tr("admin.projects.planifie") },
    { value: "en_cours", label: tr("admin.projects.cours"), badge: tr("admin.projects.cours") },
    { value: "termine", label: tr("admin.projects.termine"), badge: tr("admin.projects.termine") },
    { value: "annule", label: tr("admin.projects.annule"), badge: tr("admin.projects.annule") },
  ];

  const responsableOptions = useMemo(() => {
    return (directoryQuery.data ?? []).map((user) => ({
      value: user.id_utilisateur,
      label: `${user.prenom} ${user.nom}`.trim(),
      sublabel: [user.fonction, user.email].filter(Boolean).join(" · "),
    }));
  }, [directoryQuery.data]);

  const siteSelectOptions = useMemo(() => {
    return (sitesQuery.data ?? []).map((s) => ({
      value: s.id_site,
      label: s.nom,
      sublabel: s.adresse || undefined,
      badge: s.type_site || undefined,
    }));
  }, [sitesQuery.data]);

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === "create" ? tr("admin.projects.nouveauProjet") : tr("admin.projects.modifierProjet")}
      subtitle={tr("admin.projects.planificationStrategiqueSitesConcernes")}
      icon={<FolderKanban size={20} />}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="rounded-xl bg-red-50 p-3 text-xs text-urgent ring-1 ring-red-200">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
            {tr("admin.projects.nomProjet")} <span className="text-urgent">*</span>
          </label>
          <input
            type="text"
            required
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            placeholder="Ex : Refonte Plateforme Audiovisuelle 2026"
            className="field !py-2"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <SearchableSelect
              label={tr("admin.projects.statutProjet")}
              options={statutOptions}
              value={statut}
              onChange={(val) => setStatut(val as ProjetStatut)}
              clearable={false}
            />
          </div>

          <div>
            <SearchableSelect
              label={tr("admin.projects.responsableProjet")}
              options={responsableOptions}
              value={responsable}
              onChange={(val) => setResponsable(val)}
              placeholder={tr("admin.projects.selectionnerChefProjet")}
              searchPlaceholder={tr("admin.projects.rechercherNomFonctionEmail")}
              clearable
            />
          </div>
        </div>

        <div>
          <SearchableSelect
            multiple
            label={tr("admin.projects.collaborateursProjet")}
            options={responsableOptions.filter((o) => o.value !== responsable)}
            value={collaborateurs}
            onChange={(val) => setCollaborateurs(val)}
            placeholder={tr("admin.projects.ajouterCollaborateurs")}
            searchPlaceholder={tr("admin.projects.rechercherNomFonctionEmail")}
            hint={tr("admin.projects.ilsVoientProjetMeme")}
            maxDisplayedChips={4}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
              {tr("admin.projects.dateDebut")}
            </label>
            <input
              type="date"
              value={dateDebut}
              onChange={(e) => setDateDebut(e.target.value)}
              className="field !py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
              {tr("admin.projects.dateFinPrevue")}
            </label>
            <input
              type="date"
              value={dateFin}
              onChange={(e) => setDateFin(e.target.value)}
              className="field !py-2"
            />
          </div>
        </div>

        <div>
          <SearchableSelect
            multiple
            label={tr("admin.projects.sitesConcernes")}
            options={siteSelectOptions}
            value={selectedSites}
            onChange={(val) => setSelectedSites(val)}
            placeholder={tr("admin.projects.selectionnerOuRechercherSites")}
            searchPlaceholder={tr("admin.projects.rechercherSiteOuAgence")}
            hint={tr("admin.projects.rattachezOuPlusieursSites")}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-soft">
              {tr("admin.projects.missionsRattacherProjet")}{selectedMissions.length} {tr(selectedMissions.length > 1 ? "admin.projects.selectionnees" : "admin.projects.selectionnee")})
            </label>
            {allMissions.length > 0 && (
              <span className="text-[11px] text-soft">
                {allMissions.length} {tr("admin.projects.mission")}{allMissions.length > 1 ? "s" : ""} {tr("admin.projects.catalogue")}
              </span>
            )}
          </div>

          <div className="space-y-2 rounded-xl border border-line p-2.5 bg-paper/40">
            {allMissions.length > 4 && (
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-soft pointer-events-none" />
                <input
                  type="text"
                  placeholder={tr("admin.projects.rechercherMissionTitreReference")}
                  value={missionSearch}
                  onChange={(e) => setMissionSearch(e.target.value)}
                  className="w-full rounded-lg border border-line bg-white pl-8 pr-3 py-1.5 text-xs text-ink placeholder:text-soft focus:border-accent focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
              {filteredMissionsForSelection.length === 0 ? (
                <p className="text-xs text-soft col-span-2 text-center py-3">
                  {tr("admin.projects.aucuneMissionDisponibleRecherche")}
                </p>
              ) : (
                filteredMissionsForSelection.map((m) => {
                  const checked = selectedMissions.includes(m.id_mission);
                  const isAlreadyInOtherProject = m.projet && m.projet !== project?.id_projet;
                  return (
                    <label
                      key={m.id_mission}
                      className={`flex items-start gap-2 p-2 rounded-lg cursor-pointer text-xs border transition-colors ${
                        checked
                          ? "bg-indigo-50/90 border-indigo-300 text-ink font-semibold"
                          : "bg-white border-line text-soft hover:text-ink"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMission(m.id_mission)}
                        className="mt-0.5 rounded border-line text-indigo-600 focus:ring-indigo-500"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-ink">{m.titre}</div>
                        <div className="text-[11px] text-soft flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span>{m.reference}</span>
                          {m.site_nom && <span>• {m.site_nom}</span>}
                          {isAlreadyInOtherProject && (
                            <span className="text-amber-700 font-normal">
                              {tr("admin.projects.dejaRattache")} {m.projet_nom || tr("admin.projects.projet2")})
                            </span>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>
          <p className="mt-1 text-[11px] text-soft">
            {tr("admin.projects.missionsSelectionneesSerontIntegrees")}
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
            {tr("admin.projects.descriptionObjectifs")}
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={tr("admin.projects.objectifsStrategiquesLivrablesAttendus")}
            className="field !py-2 resize-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <button
            type="button"
            key="cancel-form-btn"
            onClick={onClose}
            className="btn-ghost !w-auto"
            disabled={isPending}
          >
            {tr("admin.projects.annuler")}
          </button>
          <button
            type="submit"
            key="submit-form-btn"
            className="btn !w-auto"
            disabled={isPending}
          >
            {isPending && <Loader2 size={15} className="animate-spin" />}
            {mode === "create" ? tr("admin.projects.creerProjet") : tr("admin.projects.mettreJour")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
