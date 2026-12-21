"use client";
import { tr } from "@/lib/i18n-core";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  Building,
  Building2,
  CheckCircle2,
  Clock,
  Edit2,
  Filter,
  Layers,
  Loader2,
  MapPin,
  MapPinOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import Modal from "@/components/admin/Modal";
import SearchableSelect from "@/components/SearchableSelect";
import QueryBoundary from "@/components/QueryBoundary";
import TableActionsMenu from "@/components/TableActionsMenu";
import type { DepartementItem, SiteItem } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/api/client";
import { can } from "@/lib/permissions";
import {
  useCreateDepartement,
  useCreateSite,
  useDeleteDepartement,
  useDeleteSite,
  useDepartements,
  useMe,
  useSites,
  useUpdateDepartement,
  useUpdateSite,
} from "@/lib/queries";
import { TablePager, usePaged } from "@/components/TablePager";

const LocationPickerMap = dynamic(() => import("./LocationPickerMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-64 w-full animate-pulse items-center justify-center rounded-xl border border-line bg-paper text-xs text-soft">
      {tr("admin.org.chargementCarteInteractive")}
    </div>
  ),
});

const TYPE_SITE_LABELS: Record<string, { label: string; badge: string }> = {
  siege: { get label() { return tr("admin.org.siege"); }, badge: "bg-accent/15 text-accent-dark ring-1 ring-accent/40 font-bold" },
  studio: { get label() { return tr("admin.org.studio"); }, badge: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200" },
  agence: { get label() { return tr("admin.org.agence"); }, badge: "bg-blue-50 text-blue-700 ring-1 ring-blue-200" },
  zone_intervention: { get label() { return tr("admin.org.zoneIntervention"); }, badge: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" },
  autre: { get label() { return tr("admin.org.autre"); }, badge: "bg-stone-100 text-stone-700 ring-1 ring-stone-200" },
};

export default function OrganizationManager() {
  const { data: me } = useMe();
  const canManage = can(me, "organization.manage");

  const sitesQuery = useSites();
  const departementsQuery = useDepartements();

  const [activeTab, setActiveTab] = useState<"sites" | "departements">("sites");

  // Filtres Sites
  const [siteSearch, setSiteSearch] = useState("");
  const [siteTypeFilter, setSiteTypeFilter] = useState("all");
  const [siteGeoFilter, setSiteGeoFilter] = useState<"all" | "located" | "unlocated">("all");

  // Filtres Départements
  const [deptSearch, setDeptSearch] = useState("");
  const [deptSiteFilter, setDeptSiteFilter] = useState("all");

  // Modales Sites
  const [siteModalOpen, setSiteModalOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<SiteItem | null>(null);
  const [deletingSite, setDeletingSite] = useState<SiteItem | null>(null);

  // Modales Départements
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartementItem | null>(null);
  const [deletingDept, setDeletingDept] = useState<DepartementItem | null>(null);

  const sites = sitesQuery.data ?? [];
  const departements = departementsQuery.data ?? [];

  // Mutations
  const deleteSiteMutation = useDeleteSite();
  const deleteDeptMutation = useDeleteDepartement();

  // Statistiques rapides
  const stats = useMemo(() => {
    const totalSites = sites.length;
    const siege = sites.find((s) => s.est_siege)?.nom ?? tr("admin.org.nonDefini");
    const totalDepts = departements.length;
    const locatedSites = sites.filter((s) => {
      const lat = Number(s.localisation?.latitude);
      const lng = Number(s.localisation?.longitude);
      return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
    }).length;

    return { totalSites, siege, totalDepts, locatedSites };
  }, [sites, departements]);

  // Filtrage des sites
  const filteredSites = useMemo(() => {
    return sites.filter((s) => {
      if (siteTypeFilter !== "all" && s.type_site !== siteTypeFilter) return false;
      const hasGeo = Boolean(
        s.localisation?.latitude &&
        s.localisation?.longitude &&
        !isNaN(Number(s.localisation.latitude))
      );
      if (siteGeoFilter === "located" && !hasGeo) return false;
      if (siteGeoFilter === "unlocated" && hasGeo) return false;

      if (siteSearch.trim()) {
        const q = siteSearch.toLowerCase();
        const mNom = s.nom?.toLowerCase().includes(q);
        const mAdr = s.adresse?.toLowerCase().includes(q);
        const mRole = s.role?.toLowerCase().includes(q);
        const mDesc = s.description?.toLowerCase().includes(q);
        if (!mNom && !mAdr && !mRole && !mDesc) return false;
      }
      return true;
    });
  }, [sites, siteTypeFilter, siteGeoFilter, siteSearch]);
  const sitePaged = usePaged(filteredSites, `${siteSearch}|${siteTypeFilter}`);

  // Filtrage des départements
  const filteredDepartements = useMemo(() => {
    return departements.filter((d) => {
      if (deptSiteFilter !== "all" && d.site !== deptSiteFilter) return false;
      if (deptSearch.trim()) {
        const q = deptSearch.toLowerCase();
        const mNom = d.nom?.toLowerCase().includes(q);
        const mDesc = d.description?.toLowerCase().includes(q);
        const mSite = d.site_nom?.toLowerCase().includes(q);
        if (!mNom && !mDesc && !mSite) return false;
      }
      return true;
    });
  }, [departements, deptSiteFilter, deptSearch]);
  const deptPaged = usePaged(filteredDepartements, `${deptSearch}|${deptSiteFilter}`);

  const handleDeleteSite = async () => {
    if (!deletingSite) return;
    try {
      await deleteSiteMutation.mutateAsync(deletingSite.id_site);
      setDeletingSite(null);
    } catch {
      // Error handled by mutation
    }
  };

  const handleDeleteDept = async () => {
    if (!deletingDept) return;
    try {
      await deleteDeptMutation.mutateAsync(deletingDept.id_departement);
      setDeletingDept(null);
    } catch {
      // Error handled by mutation
    }
  };

  return (
    <div className="space-y-6">
      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="card !p-4">
          <div className="flex items-center justify-between text-soft">
            <span className="text-xs font-semibold uppercase tracking-wider">{tr("admin.org.sitesAgences")}</span>
            <Building2 size={18} className="text-stone-400" />
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-ink">{stats.totalSites}</p>
        </div>

        <div className="card !p-4 border-l-4 border-l-accent">
          <div className="flex items-center justify-between text-accent-dark">
            <span className="text-xs font-semibold uppercase tracking-wider">{tr("admin.org.siegeSocial")}</span>
            <Sparkles size={18} />
          </div>
          <p className="mt-2 font-display text-lg sm:text-xl font-bold text-ink truncate" title={stats.siege}>
            {stats.siege}
          </p>
        </div>

        <div className="card !p-4 border-l-4 border-l-indigo-500">
          <div className="flex items-center justify-between text-indigo-700">
            <span className="text-xs font-semibold uppercase tracking-wider">{tr("admin.org.departements")}</span>
            <Layers size={18} />
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-indigo-900">{stats.totalDepts}</p>
        </div>

        <div className="card !p-4 border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-xs font-semibold uppercase tracking-wider">{tr("admin.org.geolocalises")}</span>
            <MapPin size={18} />
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-emerald-900">
            {stats.locatedSites} / {stats.totalSites}
          </p>
        </div>
      </div>

      {/* ── Onglets de bascule Sites vs Départements ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-paper p-1 border border-line">
          <button
            type="button"
            onClick={() => setActiveTab("sites")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              activeTab === "sites" ? "bg-accent text-white shadow-xs" : "text-soft hover:text-ink"
            }`}
          >
            <Building2 size={15} /> {tr("admin.org.sitesAgences2")}{sites.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("departements")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              activeTab === "departements" ? "bg-accent text-white shadow-xs" : "text-soft hover:text-ink"
            }`}
          >
            <Layers size={15} /> {tr("admin.org.departementsPoles")}{departements.length})
          </button>
        </div>

        <div>
          {activeTab === "sites" && canManage && (
            <button
              type="button"
              onClick={() => {
                setEditingSite(null);
                setSiteModalOpen(true);
              }}
              className="btn btn-primary text-xs"
            >
              <Plus size={15} /> {tr("admin.org.nouveauSite")}
            </button>
          )}

          {activeTab === "departements" && canManage && (
            <button
              type="button"
              onClick={() => {
                setEditingDept(null);
                setDeptModalOpen(true);
              }}
              className="btn btn-primary text-xs"
            >
              <Plus size={15} /> {tr("admin.org.nouveauDepartement")}
            </button>
          )}
        </div>
      </div>

      {/* ── CONTENU TAB 1 : SITES & AGENCES ── */}
      {activeTab === "sites" && (
        <div className="space-y-4">
          {/* Barre de filtres Sites */}
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white/90 p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={siteSearch}
                onChange={(e) => setSiteSearch(e.target.value)}
                placeholder={tr("admin.org.rechercherNomSiteAdresse")}
                className="w-full rounded-xl border border-stone-200 bg-paper py-2 pl-9 pr-4 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={siteTypeFilter}
                onChange={(e) => setSiteTypeFilter(e.target.value)}
                className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="all">{tr("admin.org.tousTypes")}</option>
                <option value="siege">{tr("admin.org.siege")}</option>
                <option value="studio">{tr("admin.org.studio")}</option>
                <option value="agence">{tr("admin.org.agence")}</option>
                <option value="zone_intervention">{tr("admin.org.zoneIntervention")}</option>
                <option value="autre">{tr("admin.org.autre")}</option>
              </select>

              <select
                value={siteGeoFilter}
                onChange={(e) => setSiteGeoFilter(e.target.value as "all" | "located" | "unlocated")}
                className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="all">{tr("admin.org.toutesCoordonnees")}</option>
                <option value="located">{tr("admin.org.geolocalises2")}</option>
                <option value="unlocated">{tr("admin.org.sansCoordonneesGps")}</option>
              </select>
            </div>
          </div>

          {/* Tableau des sites */}
          <QueryBoundary query={sitesQuery} empty={tr("admin.org.aucunSiteRepertorie")}>
            {() => {
              if (filteredSites.length === 0) {
                return (
                  <div className="card p-12 text-center text-soft">
                    <Building2 size={36} className="mx-auto mb-3 text-stone-400" />
                    <p className="text-base font-semibold text-ink">{tr("admin.org.aucunSiteNeCorrespond")}</p>
                    <p className="text-xs mt-1">{tr("admin.org.modifiezFiltresOuEnregistrez")}</p>
                  </div>
                );
              }

              return (
                <>
                <div className="overflow-x-auto rounded-xl border border-line bg-white shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="border-b border-line bg-paper/60 text-soft">
                      <tr>
                        <th className="min-w-[180px] p-3.5 font-semibold">{tr("admin.org.site")}</th>
                        <th className="p-3.5 font-semibold">{tr("admin.org.type")}</th>
                        <th className="min-w-[260px] p-3.5 font-semibold">{tr("admin.org.adresseHoraires")}</th>
                        <th className="p-3.5 font-semibold">{tr("admin.org.coordonneesGps")}</th>
                        <th className="p-3.5 font-semibold text-center">{tr("admin.org.departements2")}</th>
                        {canManage && <th className="p-3.5 font-semibold text-right">{tr("admin.org.actions")}</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {sitePaged.pageItems.map((s) => {
                        const typeCfg = TYPE_SITE_LABELS[s.type_site] ?? TYPE_SITE_LABELS.autre;
                        const hasGeo = Boolean(
                          s.localisation?.latitude &&
                          s.localisation?.longitude &&
                          !isNaN(Number(s.localisation.latitude))
                        );

                        return (
                          <tr key={s.id_site} className="hover:bg-sand/30 transition-colors">
                            <td className="p-3.5">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-ink text-sm">{s.nom}</span>
                                {s.est_siege && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 ring-1 ring-amber-300">
                                    <Sparkles size={11} className="text-amber-600" /> {tr("admin.org.siege")}
                                  </span>
                                )}
                              </div>
                              {s.role && <div className="text-[11px] text-soft mt-0.5">{s.role}</div>}
                            </td>

                            <td className="p-3.5 whitespace-nowrap">
                              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] ${typeCfg.badge}`}>
                                {typeCfg.label}
                              </span>
                            </td>

                            <td className="p-3.5 text-soft max-w-xs">
                              {s.adresse ? (
                                <div className="text-ink font-medium truncate" title={s.adresse}>
                                  {s.adresse}
                                </div>
                              ) : (
                                <span className="italic text-stone-400">{tr("admin.org.adresseNonRenseignee")}</span>
                              )}
                              {s.horaires_ouverture && (
                                <div className="text-[11px] text-soft flex items-center gap-1 mt-0.5">
                                  <Clock size={11} /> {s.horaires_ouverture}
                                </div>
                              )}
                            </td>

                            <td className="p-3.5 whitespace-nowrap">
                              {hasGeo ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-mono text-emerald-800 ring-1 ring-emerald-200">
                                  <MapPin size={11} /> {Number(s.localisation?.latitude).toFixed(3)},{" "}
                                  {Number(s.localisation?.longitude).toFixed(3)}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] text-stone-400">
                                  <MapPinOff size={12} /> {tr("admin.org.nonDefinies")}
                                </span>
                              )}
                            </td>

                            <td className="p-3.5 text-center font-bold text-ink whitespace-nowrap">
                              {s.nombre_departements ?? 0}
                            </td>

                            {canManage && (
                              <td className="p-3.5 text-right whitespace-nowrap">
                                <TableActionsMenu
                                  triggerLabel={tr("admin.org.actions2", { nom: s.nom })}
                                  items={[
                                    {
                                      label: tr("admin.org.modifierSite"),
                                      icon: <Edit2 size={14} />,
                                      onClick: () => {
                                        setEditingSite(s);
                                        setSiteModalOpen(true);
                                      },
                                    },
                                    {
                                      label: tr("admin.org.supprimerSite"),
                                      icon: <Trash2 size={14} />,
                                      onClick: () => setDeletingSite(s),
                                      variant: "danger",
                                      divider: true,
                                    },
                                  ]}
                                />
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <TablePager page={sitePaged.page} pages={sitePaged.pages} total={sitePaged.total} onChange={sitePaged.setPage} />
                </>
              );
            }}
          </QueryBoundary>
        </div>
      )}

      {/* ── CONTENU TAB 2 : DÉPARTEMENTS & PÔLES ── */}
      {activeTab === "departements" && (
        <div className="space-y-4">
          {/* Barre de filtres Départements */}
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white/90 p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={deptSearch}
                onChange={(e) => setDeptSearch(e.target.value)}
                placeholder={tr("admin.org.rechercherNomDepartementPole")}
                className="w-full rounded-xl border border-stone-200 bg-paper py-2 pl-9 pr-4 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={deptSiteFilter}
                onChange={(e) => setDeptSiteFilter(e.target.value)}
                className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="all">{tr("admin.org.tousSitesRattachement")}</option>
                {sites.map((s) => (
                  <option key={s.id_site} value={s.id_site}>
                    {s.nom} {s.est_siege ? tr("admin.org.siege2") : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tableau des départements */}
          <QueryBoundary query={departementsQuery} empty={tr("admin.org.aucunDepartementCreeMoment")}>
            {() => {
              if (filteredDepartements.length === 0) {
                return (
                  <div className="card p-12 text-center text-soft">
                    <Layers size={36} className="mx-auto mb-3 text-stone-400" />
                    <p className="text-base font-semibold text-ink">{tr("admin.org.aucunDepartementTrouve")}</p>
                    <p className="text-xs mt-1">{tr("admin.org.creezNouveauPoleOu")}</p>
                  </div>
                );
              }

              return (
                <>
                <div className="overflow-x-auto rounded-xl border border-line bg-white shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="border-b border-line bg-paper/60 text-soft">
                      <tr>
                        <th className="min-w-[200px] p-3.5 font-semibold">{tr("admin.org.departementPole")}</th>
                        <th className="min-w-[180px] p-3.5 font-semibold">{tr("admin.org.siteRattachement")}</th>
                        <th className="min-w-[300px] p-3.5 font-semibold">{tr("admin.org.descriptionMissions")}</th>
                        {canManage && <th className="p-3.5 font-semibold text-right">{tr("admin.org.actions")}</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {deptPaged.pageItems.map((d) => (
                        <tr key={d.id_departement} className="hover:bg-sand/30 transition-colors">
                          <td className="p-3.5 font-semibold text-ink text-sm">
                            <div className="flex items-center gap-2">
                              <Layers size={14} className="text-indigo-600 shrink-0" />
                              <span>{d.nom}</span>
                            </div>
                          </td>

                          <td className="p-3.5 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-800">
                              <Building2 size={12} className="text-stone-500" />
                              {d.site_nom || tr("admin.org.siteNonRattache")}
                            </span>
                          </td>

                          <td className="p-3.5 text-soft max-w-md">
                            {d.description ? (
                              <p className="line-clamp-2 leading-relaxed">{d.description}</p>
                            ) : (
                              <span className="italic text-stone-400">{tr("admin.org.aucuneDescription")}</span>
                            )}
                          </td>

                          {canManage && (
                            <td className="p-3.5 text-right whitespace-nowrap">
                              <TableActionsMenu
                                triggerLabel={tr("admin.org.actions2", { nom: d.nom })}
                                items={[
                                  {
                                    label: tr("admin.org.modifierDepartement"),
                                    icon: <Edit2 size={14} />,
                                    onClick: () => {
                                      setEditingDept(d);
                                      setDeptModalOpen(true);
                                    },
                                  },
                                  {
                                    label: tr("admin.org.supprimerDepartement"),
                                    icon: <Trash2 size={14} />,
                                    onClick: () => setDeletingDept(d),
                                    variant: "danger",
                                    divider: true,
                                  },
                                ]}
                              />
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePager page={deptPaged.page} pages={deptPaged.pages} total={deptPaged.total} onChange={deptPaged.setPage} />
                </>
              );
            }}
          </QueryBoundary>
        </div>
      )}

      {/* ── MODALE CRÉATION / MODIFICATION SITE ── */}
      {siteModalOpen && (
        <SiteFormModal
          site={editingSite}
          onClose={() => {
            setSiteModalOpen(false);
            setEditingSite(null);
          }}
        />
      )}

      {/* ── MODALE CRÉATION / MODIFICATION DÉPARTEMENT ── */}
      {deptModalOpen && (
        <DepartementFormModal
          dept={editingDept}
          sites={sites}
          onClose={() => {
            setDeptModalOpen(false);
            setEditingDept(null);
          }}
        />
      )}

      {/* ── MODALE SUPPRESSION SITE ── */}
      {deletingSite && (
        <Modal open onClose={() => setDeletingSite(null)} title={tr("admin.org.supprimerSite")}>
          <div className="space-y-4">
            <p className="text-sm text-soft">
              {tr("admin.org.etesVousVouloirSupprimer")} <strong className="text-ink">{deletingSite.nom}</strong> ?
              {deletingSite.nombre_departements && deletingSite.nombre_departements > 0 ? (
                <span className="block mt-2 text-urgent font-medium">
                  {tr("admin.org.attentionSiteComporte")} {deletingSite.nombre_departements} {tr("admin.org.departementSRattacheS")}
                </span>
              ) : null}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingSite(null)}
                className="btn-ghost !w-auto"
                disabled={deleteSiteMutation.isPending}
              >
                {tr("admin.org.annuler")}
              </button>
              <button
                type="button"
                onClick={handleDeleteSite}
                className="btn !bg-urgent !text-white hover:!bg-red-700 !w-auto"
                disabled={deleteSiteMutation.isPending}
              >
                {deleteSiteMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                {tr("admin.org.confirmerSuppression")}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── MODALE SUPPRESSION DÉPARTEMENT ── */}
      {deletingDept && (
        <Modal open onClose={() => setDeletingDept(null)} title={tr("admin.org.supprimerDepartement")}>
          <div className="space-y-4">
            <p className="text-sm text-soft">
              {tr("admin.org.etesVousVouloirSupprimer2")} <strong className="text-ink">{deletingDept.nom}</strong> {tr("admin.org.actionEstIrreversible")}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingDept(null)}
                className="btn-ghost !w-auto"
                disabled={deleteDeptMutation.isPending}
              >
                {tr("admin.org.annuler")}
              </button>
              <button
                type="button"
                onClick={handleDeleteDept}
                className="btn !bg-urgent !text-white hover:!bg-red-700 !w-auto"
                disabled={deleteDeptMutation.isPending}
              >
                {deleteDeptMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                {tr("admin.org.confirmerSuppression")}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── Formulaire Modal Site ──
function SiteFormModal({ site, onClose }: { site: SiteItem | null; onClose: () => void }) {
  const createMutation = useCreateSite();
  const updateMutation = useUpdateSite();

  const [nom, setNom] = useState(site?.nom ?? "");
  const [typeSite, setTypeSite] = useState(site?.type_site ?? "agence");
  const [estSiege, setEstSiege] = useState(site?.est_siege ?? false);
  const [role, setRole] = useState(site?.role ?? "");
  const [adresse, setAdresse] = useState(site?.adresse ?? "");
  const [horaires, setHoraires] = useState(site?.horaires_ouverture ?? "");
  const [latitude, setLatitude] = useState(site?.localisation?.latitude ?? "");
  const [longitude, setLongitude] = useState(site?.localisation?.longitude ?? "");
  const [description, setDescription] = useState(site?.description ?? "");
  const [errorMsg, setErrorMsg] = useState("");

  const isPending = createMutation.isPending || updateMutation.isPending;
  const hasCoords =
    latitude.trim() !== "" &&
    longitude.trim() !== "" &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!nom.trim()) {
      setErrorMsg(tr("admin.org.veuillezRenseignerNomSite"));
      return;
    }

    const payload: Partial<SiteItem> = {
      nom: nom.trim(),
      type_site: typeSite,
      est_siege: estSiege,
      role: role.trim() || undefined,
      adresse: adresse.trim() || "",
      horaires_ouverture: horaires.trim() || undefined,
      description: description.trim() || undefined,
    };

    if (latitude.trim() && longitude.trim()) {
      payload.localisation = {
        latitude: latitude.trim(),
        longitude: longitude.trim(),
      };
    }

    try {
      if (site) {
        await updateMutation.mutateAsync({ id: site.id_site, data: payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      onClose();
    } catch (err) {
      setErrorMsg(getErrorMessage(err) || tr("admin.org.erreurEstSurvenueLors"));
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={site ? tr("admin.org.modifierSite2", { nom: site.nom }) : tr("admin.org.nouveauSiteEntreprise")}
      subtitle={tr("admin.org.implantationGeographiqueStatutAgence")}
      icon={<Building2 size={20} />}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="rounded-xl bg-red-50 p-3 text-xs text-urgent ring-1 ring-red-200">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
              {tr("admin.org.nomSite")} <span className="text-urgent">*</span>
            </label>
            <input
              type="text"
              required
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Ex : Studio Akwa, Agence Bonanjo"
              className="field !py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
              {tr("admin.org.typeSite")}
            </label>
            <select
              value={typeSite}
              onChange={(e) => setTypeSite(e.target.value)}
              className="field !py-2"
            >
              <option value="siege">{tr("admin.org.siege")}</option>
              <option value="studio">{tr("admin.org.studio")}</option>
              <option value="agence">{tr("admin.org.agence")}</option>
              <option value="zone_intervention">{tr("admin.org.zoneIntervention")}</option>
              <option value="autre">{tr("admin.org.autre")}</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 p-3 rounded-xl border border-line bg-paper/50">
          <input
            type="checkbox"
            id="estSiege"
            checked={estSiege}
            onChange={(e) => setEstSiege(e.target.checked)}
            className="rounded border-line text-accent focus:ring-accent"
          />
          <label htmlFor="estSiege" className="text-xs font-medium text-ink cursor-pointer">
            {tr("admin.org.definirSiteCommeSiege")}
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
              {tr("admin.org.roleSpecialite")}
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder={tr("admin.org.exPlateauTournagePost")}
              className="field !py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
              {tr("admin.org.horairesOuverture")}
            </label>
            <input
              type="text"
              value={horaires}
              onChange={(e) => setHoraires(e.target.value)}
              placeholder="Ex : Lun - Ven : 08h00 - 18h00"
              className="field !py-2"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
            {tr("admin.org.adresseComplete")}
          </label>
          <input
            type="text"
            value={adresse}
            onChange={(e) => setAdresse(e.target.value)}
            placeholder={tr("admin.org.exBoulevardLiberteAkwa")}
            className="field !py-2"
          />
        </div>

        <div className="rounded-xl border border-line bg-paper/40 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <MapPin size={14} className="text-emerald-600" /> {tr("admin.org.positionCarteOptionnelle")}
            </div>
            {hasCoords ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono text-soft">
                  {Number(latitude).toFixed(5)}, {Number(longitude).toFixed(5)}
                </span>
                {/* L'API ne permet pas de retirer une localisation existante : on ne propose d'effacer qu'un point non enregistré */}
                {!site?.localisation && (
                  <button
                    type="button"
                    onClick={() => {
                      setLatitude("");
                      setLongitude("");
                    }}
                    className="text-urgent hover:underline"
                  >
                    {tr("admin.org.effacer")}
                  </button>
                )}
              </div>
            ) : (
              <span className="text-xs text-soft">{tr("admin.org.aucunePositionDefinie")}</span>
            )}
          </div>
          <LocationPickerMap
            lat={hasCoords ? Number(latitude) : null}
            lng={hasCoords ? Number(longitude) : null}
            onChange={(nLat, nLng) => {
              setLatitude(nLat.toFixed(6));
              setLongitude(nLng.toFixed(6));
            }}
            hint={hasCoords ? tr("admin.org.glissezMarqueurOuCliquez") : tr("admin.org.cliquezCartePlacerSite")}
            searchable
            suggestedQuery={adresse}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
            {tr("admin.org.description")}
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={tr("admin.org.equipementsPlaceAccesParticularites")}
            className="field !py-2 resize-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <button type="button" onClick={onClose} className="btn-ghost !w-auto" disabled={isPending}>
            {tr("admin.org.annuler")}
          </button>
          <button type="submit" className="btn !w-auto" disabled={isPending}>
            {isPending && <Loader2 size={15} className="animate-spin" />}
            {site ? tr("admin.org.enregistrerModifications") : tr("admin.org.creerSite")}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── Formulaire Modal Département ──
function DepartementFormModal({
  dept,
  sites,
  onClose,
}: {
  dept: DepartementItem | null;
  sites: SiteItem[];
  onClose: () => void;
}) {
  const createMutation = useCreateDepartement();
  const updateMutation = useUpdateDepartement();

  const [nom, setNom] = useState(dept?.nom ?? "");
  const [siteId, setSiteId] = useState(dept?.site ?? sites[0]?.id_site ?? "");
  const [description, setDescription] = useState(dept?.description ?? "");
  const [errorMsg, setErrorMsg] = useState("");

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!nom.trim()) {
      setErrorMsg(tr("admin.org.veuillezRenseignerNomDepartement"));
      return;
    }

    if (!siteId) {
      setErrorMsg(tr("admin.org.veuillezSelectionnerSiteRattachement"));
      return;
    }

    try {
      if (dept) {
        await updateMutation.mutateAsync({
          id: dept.id_departement,
          data: {
            nom: nom.trim(),
            site: siteId,
            description: description.trim() || undefined,
          },
        });
      } else {
        await createMutation.mutateAsync({
          nom: nom.trim(),
          site: siteId,
          description: description.trim() || undefined,
        });
      }
      onClose();
    } catch (err) {
      setErrorMsg(getErrorMessage(err) || tr("admin.org.erreurEstSurvenueLors2"));
    }
  };

  const siteSelectOptions = sites.map((s) => ({
    value: s.id_site,
    label: s.nom,
    sublabel: s.adresse || undefined,
    badge: s.est_siege ? tr("admin.org.siege") : s.type_site || undefined,
  }));

  return (
    <Modal
      open
      onClose={onClose}
      title={dept ? tr("admin.org.modifierPole", { nom: dept.nom }) : tr("admin.org.nouveauDepartementPole")}
      subtitle={tr("admin.org.organisationInterneRattachementSite")}
      icon={<Layers size={20} />}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="rounded-xl bg-red-50 p-3 text-xs text-urgent ring-1 ring-red-200">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
            {tr("admin.org.nomDepartementPole")} <span className="text-urgent">*</span>
          </label>
          <input
            type="text"
            required
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            placeholder="Ex : GML Studio, GML Events, Direction RH"
            className="field !py-2"
          />
        </div>

        <div>
          <SearchableSelect
            label={tr("admin.org.siteRattachement2")}
            required
            options={siteSelectOptions}
            value={siteId}
            onChange={(val) => setSiteId(val)}
            placeholder={tr("admin.org.selectionnerOuRechercherSite")}
            searchPlaceholder={tr("admin.org.rechercherAgenceSite")}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-soft mb-1">
            {tr("admin.org.missionsActivitesDepartement")}
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={tr("admin.org.exPriseChargeTournages")}
            className="field !py-2 resize-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <button type="button" onClick={onClose} className="btn-ghost !w-auto" disabled={isPending}>
            {tr("admin.org.annuler")}
          </button>
          <button type="submit" className="btn !w-auto" disabled={isPending}>
            {isPending && <Loader2 size={15} className="animate-spin" />}
            {dept ? tr("admin.org.enregistrerModifications") : tr("admin.org.creerDepartement")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
