"use client";
import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Filter,
  HardDrive,
  Info,
  Layers,
  Loader2,
  MapPin,
  Package,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { PHOTOS } from "@/lib/images";
import SiteScopeNotice from "@/components/SiteScopeNotice";
import Modal from "@/components/admin/Modal";
import SearchableSelect from "@/components/SearchableSelect";
import { can, canAny } from "@/lib/permissions";
import {
  useEquipements,
  useEquipementCategories,
  useSites,
  useMyReservations,
  useCreateReservation,
  useCancelReservation,
  useFieldMissions,
  useMe,
} from "@/lib/queries";
import { tr, useTranslation } from "@/lib/i18n";
import type { ApiEquipement, ApiReservation, EquipementEtat } from "@/lib/api/materiel";
import { fmtDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/api/client";

const STATUT_CONFIG: Record<
  EquipementEtat,
  { label: string; badgeClass: string; desc: string }
> = {
  disponible: {
    get label() { return tr("equipment.page.st.disponible"); },
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200 ring-1 ring-emerald-200",
    get desc() { return tr("equipment.page.st.disponibleDesc"); },
  },
  en_mission: {
    get label() { return tr("equipment.page.st.en_mission"); },
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200 ring-1 ring-amber-200",
    get desc() { return tr("equipment.page.st.en_missionDesc"); },
  },
  reserve: {
    get label() { return tr("equipment.page.st.reserve"); },
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200 ring-1 ring-blue-200",
    get desc() { return tr("equipment.page.st.reserveDesc"); },
  },
  en_maintenance: {
    get label() { return tr("equipment.page.st.en_maintenance"); },
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200 ring-1 ring-rose-200",
    get desc() { return tr("equipment.page.st.en_maintenanceDesc"); },
  },
  hors_service: {
    get label() { return tr("equipment.page.st.hors_service"); },
    badgeClass: "bg-stone-100 text-stone-700 border-stone-300 ring-1 ring-stone-300",
    get desc() { return tr("equipment.page.st.hors_serviceDesc"); },
  },
};

const RESERVATION_STATUTS: Record<string, { label: string; badge: string }> = {
  demandee: { get label() { return tr("equipment.page.res.demandee"); }, badge: "bg-amber-50 text-amber-800 ring-1 ring-amber-200" },
  validee: { get label() { return tr("equipment.page.res.validee"); }, badge: "bg-blue-50 text-blue-800 ring-1 ring-blue-200" },
  en_cours: { get label() { return tr("equipment.page.res.en_cours"); }, badge: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  retournee: { get label() { return tr("equipment.page.res.retournee"); }, badge: "bg-stone-100 text-stone-700 ring-1 ring-stone-200" },
  annulee: { get label() { return tr("equipment.page.res.annulee"); }, badge: "bg-rose-50 text-rose-800 ring-1 ring-rose-200" },
  refusee: { get label() { return tr("equipment.page.res.refusee"); }, badge: "bg-rose-50 text-rose-800 ring-1 ring-rose-200" },
};

export default function MaterielPage() {
  const { data: me } = useMe();
  const { t } = useTranslation();
  const canAdminMateriel = canAny(me, ["equipment.manage", "equipment.validate_reservation"]);
  const canReserve = can(me, "equipment.reserve");

  const [activeTab, setActiveTab] = useState<"catalogue" | "mes_reservations">("catalogue");
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [filterStatut, setFilterStatut] = useState("all");
  const [filterSite, setFilterSite] = useState("all");

  // Sélections pour modal de détail / réservation
  const [selectedEq, setSelectedEq] = useState<ApiEquipement | null>(null);
  const [activeModalPhoto, setActiveModalPhoto] = useState<string | null>(null);
  const [reserveModalOpen, setReserveModalOpen] = useState(false);
  const [dateDebut, setDateDebut] = useState("");
  const [dateFin, setDateFin] = useState("");
  const [missionId, setMissionId] = useState("");
  const [motif, setMotif] = useState("");
  const [reserveError, setReserveError] = useState("");
  const [reserveSuccess, setReserveSuccess] = useState("");

  // Requêtes
  const equipementsQ = useEquipements();
  const categoriesQ = useEquipementCategories();
  const sitesQ = useSites();
  const myReservationsQ = useMyReservations();
  const missionsQ = useFieldMissions();

  const createReservation = useCreateReservation();
  const cancelReservation = useCancelReservation();

  const equipements: ApiEquipement[] = equipementsQ.data ?? [];
  const categories = categoriesQ.data ?? [];
  const sites = sitesQ.data ?? [];
  const myReservations = myReservationsQ.data ?? [];
  const missions = missionsQ.data ?? [];

  const missionOptions = useMemo(
    () => [
      { value: "", label: tr("equipment.page.noMission") },
      ...missions.map((m) => ({
        value: m.id_mission,
        label: `${m.reference ? `${m.reference} - ` : ""}${m.titre}`,
        badge: m.statut,
      })),
    ],
    [missions]
  );

  // Compteurs
  const counts = useMemo(() => {
    return {
      total: equipements.length,
      disponibles: equipements.filter((e) => e.etat === "disponible").length,
      en_mission: equipements.filter((e) => e.etat === "en_mission").length,
      reserve: equipements.filter((e) => e.etat === "reserve").length,
      maintenance: equipements.filter((e) => e.etat === "en_maintenance" || e.etat === "hors_service").length,
    };
  }, [equipements]);

  // Filtrage
  const filteredEquipements = useMemo(() => {
    return equipements.filter((eq) => {
      if (filterCat !== "all" && eq.categorie !== filterCat) return false;
      if (filterStatut !== "all" && eq.etat !== filterStatut) return false;
      if (filterSite !== "all" && eq.site !== filterSite) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        eq.nom?.toLowerCase().includes(q) ||
        eq.reference?.toLowerCase().includes(q) ||
        eq.marque?.toLowerCase().includes(q) ||
        eq.modele?.toLowerCase().includes(q) ||
        eq.site_nom?.toLowerCase().includes(q) ||
        eq.description?.toLowerCase().includes(q)
      );
    });
  }, [equipements, filterCat, filterStatut, filterSite, search]);

  const handleOpenReserve = (eq: ApiEquipement) => {
    setSelectedEq(eq);
    setActiveModalPhoto(eq.photo_url || eq.images?.[0]?.image_url || null);
    setDateDebut("");
    setDateFin("");
    setMissionId("");
    setMotif("");
    setReserveError("");
    setReserveSuccess("");
    setReserveModalOpen(true);
  };

  const handleReserveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEq) return;
    setReserveError("");
    setReserveSuccess("");

    if (selectedEq.etat !== "disponible") {
      setReserveError(
        tr("equipment.page.errUnavailable", { status: STATUT_CONFIG[selectedEq.etat]?.label ?? selectedEq.etat })
      );
      return;
    }

    if (!dateDebut || !dateFin) {
      setReserveError(tr("equipment.page.errDates"));
      return;
    }

    if (new Date(dateDebut) >= new Date(dateFin)) {
      setReserveError(tr("equipment.page.errEnd"));
      return;
    }

    try {
      await createReservation.mutateAsync({
        equipement: selectedEq.id_equipement,
        mission: missionId || null,
        date_debut: new Date(dateDebut).toISOString(),
        date_fin: new Date(dateFin).toISOString(),
        motif: motif.trim() || undefined,
      });

      setReserveSuccess(tr("equipment.page.success"));
      setTimeout(() => {
        setReserveModalOpen(false);
      }, 1500);
    } catch (err) {
      setReserveError(getErrorMessage(err));
    }
  };

  const handleCancelReservation = async (id: string) => {
    if (!confirm(tr("equipment.page.confirmCancel"))) return;
    try {
      await cancelReservation.mutateAsync(id);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const getCategoryIcon = (nom?: string | null) => {
    const n = (nom || "").toLowerCase();
    if (n.includes("vue") || n.includes("caméra") || n.includes("photo") || n.includes("drone")) {
      return <Camera size={20} />;
    }
    if (n.includes("éclairage") || n.includes("lumière")) {
      return <Sparkles size={20} />;
    }
    if (n.includes("son") || n.includes("micro") || n.includes("audio")) {
      return <HardDrive size={20} />;
    }
    return <Truck size={20} />;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={t("equipment.kicker", "Parc technique & Logistique")}
        title={t("equipment.title", "Matériel & Équipements")}
        description={t("equipment.description", "Inventaire du matériel de tournage et de production, réservation pour les missions et suivi des disponibilités.")}
      >
        <div className="flex flex-wrap items-center gap-2">
          {canAdminMateriel && (
            <Link href="/admin/materiel" className="btn text-xs py-1.5 px-3">
              <ShieldCheck size={15} /> {tr("equipment.page.manage")}
            </Link>
          )}
          <div className="inline-flex rounded-xl bg-paper p-1 border border-line">
            <button
              onClick={() => setActiveTab("catalogue")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === "catalogue"
                  ? "bg-accent text-white shadow-xs"
                  : "text-soft hover:text-ink"
              }`}
            >
              {tr("equipment.page.catalog", { count: counts.total })}
            </button>
            <button
              onClick={() => setActiveTab("mes_reservations")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === "mes_reservations"
                  ? "bg-accent text-white shadow-xs"
                  : "text-soft hover:text-ink"
              }`}
            >
              {tr("equipment.page.myBookings", { count: myReservations.length })}
            </button>
          </div>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8 space-y-6">
        <SiteScopeNotice
          subject="les équipements"
          own={null}
          fullAccess={["equipment.manage", "equipment.validate_reservation"]}
        />

        {/* ── 4 Cartes d'indicateurs rapides ── */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="card !p-4 border-l-4 border-l-emerald-500">
            <p className="text-xs font-semibold uppercase tracking-wider text-soft">{tr("equipment.page.kpiAvailable")}</p>
            <p className="text-2xl font-bold text-ink mt-0.5">{counts.disponibles}</p>
          </div>
          <div className="card !p-4 border-l-4 border-l-amber-500">
            <p className="text-xs font-semibold uppercase tracking-wider text-soft">{tr("equipment.page.kpiOnMission")}</p>
            <p className="text-2xl font-bold text-ink mt-0.5">{counts.en_mission}</p>
          </div>
          <div className="card !p-4 border-l-4 border-l-blue-500">
            <p className="text-xs font-semibold uppercase tracking-wider text-soft">{tr("equipment.page.kpiReserved")}</p>
            <p className="text-2xl font-bold text-ink mt-0.5">{counts.reserve}</p>
          </div>
          <div className="card !p-4 border-l-4 border-l-rose-500">
            <p className="text-xs font-semibold uppercase tracking-wider text-soft">{tr("equipment.page.kpiMaintenance")}</p>
            <p className="text-2xl font-bold text-ink mt-0.5">{counts.maintenance}</p>
          </div>
        </div>

        {activeTab === "catalogue" ? (
          <>
            {/* ── Barre de recherche et filtres ── */}
            <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white/90 p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tr("equipment.page.search")}
                  className="w-full rounded-xl border border-stone-200 bg-paper py-2 pl-9 pr-4 text-xs text-ink placeholder:text-stone-400 focus:border-accent focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterCat}
                  onChange={(e) => setFilterCat(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="all">{tr("equipment.page.allCategories")}</option>
                  {categories.map((c) => (
                    <option key={c.id_categorie} value={c.id_categorie}>
                      {c.nom}
                    </option>
                  ))}
                </select>

                <select
                  value={filterStatut}
                  onChange={(e) => setFilterStatut(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="all">{tr("documents.allStatuses")}</option>
                  <option value="disponible">{tr("equipment.page.st.disponible")}</option>
                  <option value="en_mission">{tr("equipment.page.st.en_mission")}</option>
                  <option value="reserve">{tr("equipment.page.st.reserve")}</option>
                  <option value="en_maintenance">{tr("equipment.page.st.en_maintenance")}</option>
                  <option value="hors_service">{tr("equipment.page.st.hors_service")}</option>
                </select>

                <select
                  value={filterSite}
                  onChange={(e) => setFilterSite(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="all">{tr("calendar.form.allSites")}</option>
                  {sites.map((s) => (
                    <option key={s.id_site} value={s.id_site}>
                      {s.nom}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* ── Grille des équipements ── */}
            {equipementsQ.isLoading ? (
              <div className="card flex items-center justify-center p-12 text-sm text-soft gap-2">
                <Loader2 size={18} className="animate-spin text-accent" /> {tr("equipment.page.loading")}
              </div>
            ) : filteredEquipements.length === 0 ? (
              <div className="card p-12 text-center text-sm text-soft">
                {tr("equipment.page.noResults")}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredEquipements.map((item) => {
                  const cfg = STATUT_CONFIG[item.etat] ?? STATUT_CONFIG.disponible;
                  const isDispo = item.etat === "disponible";

                  return (
                    <div
                      key={item.id_equipement}
                      className="card lift flex flex-col justify-between p-5 space-y-4 border border-[#d5e0ea]"
                    >
                      <div className="space-y-3">
                        {/* Image / Visuel de l'équipement */}
                        <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-paper/80 border border-line flex items-center justify-center group">
                          {item.photo_url ? (
                            <img
                              src={item.photo_url}
                              alt={item.nom}
                              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center text-stone-400 gap-1.5 p-4">
                              <div className="flex size-12 items-center justify-center rounded-xl bg-accent/15 text-accent-dark">
                                {getCategoryIcon(item.categorie_nom)}
                              </div>
                              <span className="text-[11px] font-medium text-soft">{item.categorie_nom ?? tr("equipment.page.equipment")}</span>
                            </div>
                          )}
                          <span
                            className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold backdrop-blur-md shadow-xs ${cfg.badgeClass}`}
                          >
                            {cfg.label}
                          </span>
                          {item.images && item.images.length > 1 && (
                            <span className="absolute bottom-2 right-2 rounded-full bg-ink/75 text-white text-[10px] px-2 py-0.5 font-medium backdrop-blur-xs flex items-center gap-1">
                              <Camera size={11} /> {item.images.length} photos
                            </span>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs uppercase tracking-wider text-soft font-semibold">
                              {item.reference}
                            </span>
                            {item.marque && (
                              <span className="text-[11px] text-stone-400">· {item.marque}</span>
                            )}
                          </div>
                          <h3 className="font-display font-bold text-base text-ink leading-snug mt-0.5">
                            {item.nom}
                          </h3>
                          {item.description && (
                            <p className="mt-1 text-xs text-soft line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-3 border-t border-line pt-3 text-xs text-stone-500">
                        <div className="flex items-center justify-between text-stone-500">
                          <span>{tr("equipment.page.unit", { name: item.categorie_nom ?? tr("labels.general") })}</span>
                          {item.site_nom && (
                            <span className="flex items-center gap-1 text-stone-400">
                              <MapPin size={12} /> {item.site_nom}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            data-dokotia={isDispo && canReserve ? "reserver-materiel" : undefined}
                            type="button"
                            onClick={() => handleOpenReserve(item)}
                            className={`w-full btn ${
                              isDispo && canReserve ? "btn-primary" : "btn-secondary"
                            } text-xs py-2`}
                          >
                            {isDispo && canReserve ? (
                              <>
                                <Calendar size={14} /> {tr("equipment.page.book")}
                              </>
                            ) : isDispo ? (
                              <>
                                <Info size={14} /> {tr("equipment.page.viewSheet")}
                              </>
                            ) : (
                              <>
                                <Info size={14} /> {tr("equipment.page.viewUnavailable")}
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* ── Onglet Mes Réservations ── */
          <div className="space-y-4">
            <div className="card p-5">
              <h3 className="text-base font-bold text-ink">{tr("equipment.page.myRequests")}</h3>
              <p className="text-xs text-soft mt-1">
                {tr("equipment.page.myRequestsHint")}
              </p>

              {myReservationsQ.isLoading ? (
                <div className="flex items-center justify-center p-8 text-xs text-soft gap-2">
                  <Loader2 size={16} className="animate-spin text-accent" /> {tr("equipment.page.loadingBookings")}
                </div>
              ) : myReservations.length === 0 ? (
                <div className="mt-4 flex flex-col items-center gap-4 rounded-xl bg-paper p-5 text-center sm:flex-row sm:text-left">
                  <div className="relative size-24 shrink-0 overflow-hidden rounded-xl sm:size-28">
                    <Image src={PHOTOS.photographer.src} alt={PHOTOS.photographer.alt} fill sizes="112px" className="object-cover object-[50%_25%]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">{tr("equipment.page.noBookings")}</p>
                    <p className="mt-1 max-w-md text-sm text-soft">
                      {tr("equipment.page.noBookingsHint")}
                    </p>
                    <button type="button" onClick={() => setActiveTab("catalogue")} className="btn mt-3 !w-auto text-xs">
                      {tr("equipment.page.browse")}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 divide-y divide-line">
                  {myReservations.map((res) => {
                    const st = RESERVATION_STATUTS[res.statut] ?? {
                      label: res.statut,
                      badge: "bg-stone-100 text-stone-700",
                    };
                    const canCancel = res.statut === "demandee" || res.statut === "validee";

                    return (
                      <div
                        key={res.id_reservation}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-ink">{res.equipement_nom}</span>
                            <span className="font-mono text-xs text-soft">({res.equipement_reference})</span>
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${st.badge}`}>
                              {st.label}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-soft">
                            <span className="flex items-center gap-1">
                              <Calendar size={12} />
                              Du {fmtDate(res.date_debut)} au {fmtDate(res.date_fin)}
                            </span>
                            {res.mission_reference && (
                              <span>· {tr("equipment.page.linkedMission")} <strong>{res.mission_reference}</strong></span>
                            )}
                            {res.motif && <span>· {tr("equipment.page.reason", { reason: res.motif })}</span>}
                          </div>

                          {res.motif_refus && (
                            <p className="text-xs text-rose-700 bg-rose-50 p-1.5 rounded">
                              {tr("equipment.page.refusalReason", { reason: res.motif_refus })}
                            </p>
                          )}
                        </div>

                        {canCancel && (
                          <div className="shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCancelReservation(res.id_reservation)}
                              className="btn btn-secondary text-xs text-rose-700 hover:bg-rose-50"
                            >
                              <XCircle size={14} /> {tr("common.cancel")}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Modal Détails & Réservation ── */}
      <Modal
        open={reserveModalOpen}
        onClose={() => setReserveModalOpen(false)}
        title={selectedEq ? `${selectedEq.nom} (${selectedEq.reference})` : tr("equipment.page.details")}
        subtitle={tr("equipment.page.detailsSubtitle")}
        size="lg"
        icon={<Camera size={20} className="text-accent" />}
      >
        {selectedEq && (
          <div className="space-y-5">
            {/* ── Galerie de photos du matériel dans la fiche détail ── */}
            {(activeModalPhoto || selectedEq.photo_url || (selectedEq.images && selectedEq.images.length > 0)) && (
              <div className="space-y-2 rounded-2xl border border-line bg-paper/40 p-3">
                <div className="relative aspect-video sm:aspect-21/9 w-full rounded-xl overflow-hidden bg-black/5 border border-line flex items-center justify-center">
                  <img
                    src={activeModalPhoto || selectedEq.photo_url || selectedEq.images?.[0]?.image_url || ""}
                    alt={selectedEq.nom}
                    className="size-full object-contain"
                  />
                </div>

                {/* Sélecteur de vignettes si plusieurs photos */}
                {selectedEq.images && selectedEq.images.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1">
                    {/* Vignette photo principale */}
                    {selectedEq.photo_url && (
                      <button
                        type="button"
                        onClick={() => setActiveModalPhoto(selectedEq.photo_url!)}
                        className={`size-14 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                          activeModalPhoto === selectedEq.photo_url ? "border-accent ring-2 ring-accent/30" : "border-line opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img src={selectedEq.photo_url} alt={tr("equipment.page.mainPhoto")} className="size-full object-cover" />
                      </button>
                    )}
                    {/* Autres vignettes */}
                    {selectedEq.images.map((img) => (
                      <button
                        key={img.id_image}
                        type="button"
                        onClick={() => setActiveModalPhoto(img.image_url)}
                        className={`size-14 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                          activeModalPhoto === img.image_url ? "border-accent ring-2 ring-accent/30" : "border-line opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img src={img.image_url} alt={img.legende || ""} className="size-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Fiche d'information technique */}
            <div className="rounded-xl border border-line bg-paper/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
                <div>
                  <span className="text-xs font-mono uppercase text-soft font-semibold">
                    {selectedEq.reference}
                  </span>
                  <h4 className="font-bold text-base text-ink">{selectedEq.nom}</h4>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    STATUT_CONFIG[selectedEq.etat]?.badgeClass
                  }`}
                >
                  {STATUT_CONFIG[selectedEq.etat]?.label ?? selectedEq.etat}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-soft">{tr("equipment.page.category")}</span>
                  <p className="font-medium text-ink">{selectedEq.categorie_nom ?? "—"}</p>
                </div>
                <div>
                  <span className="text-soft">{tr("equipment.page.site")}</span>
                  <p className="font-medium text-ink">{selectedEq.site_nom ?? "—"}</p>
                </div>
                <div>
                  <span className="text-soft">{tr("equipment.page.brandModel")}</span>
                  <p className="font-medium text-ink">
                    {[selectedEq.marque, selectedEq.modele].filter(Boolean).join(" ") || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-soft">{tr("equipment.page.serial")}</span>
                  <p className="font-medium font-mono text-ink">{selectedEq.numero_serie || "—"}</p>
                </div>
                <div>
                  <span className="text-soft">{tr("equipment.page.nextMaintenance")}</span>
                  <p className="font-medium text-ink">
                    {selectedEq.prochaine_maintenance ? fmtDate(selectedEq.prochaine_maintenance) : "Aucune"}
                  </p>
                </div>
                <div>
                  <span className="text-soft">{tr("equipment.page.activeBookings")}</span>
                  <p className="font-medium text-ink">{selectedEq.reservations_en_cours ?? 0}</p>
                </div>
              </div>

              {selectedEq.description && (
                <p className="text-xs text-soft pt-1 border-t border-line/50 leading-relaxed">
                  {selectedEq.description}
                </p>
              )}
            </div>

            {/* Avertissement si matériel indisponible ou sans droit de réservation */}
            {selectedEq.etat !== "disponible" ? (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-amber-950">
                  <AlertCircle size={16} /> {t("notices.equipment.unavailableTitle", "Matériel actuellement indisponible")}
                </div>
                <p>
                  {t("notices.equipment.unavailableDesc", { status: STATUT_CONFIG[selectedEq.etat]?.label?.toLowerCase() ?? selectedEq.etat })}
                </p>
              </div>
            ) : !canReserve ? (
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs text-stone-700 space-y-1">
                <div className="flex items-center gap-2 font-semibold text-ink">
                  <Info size={16} /> {t("notices.equipment.unauthorizedTitle", "Réservation non autorisée")}
                </div>
                <p>
                  {t("notices.equipment.unauthorizedDesc", "Votre profil ne dispose pas du droit de réservation de matériel. Si vous avez besoin de cet équipement pour une mission ou un tournage, veuillez vous rapprocher de votre chef de projet ou du gestionnaire de parc.")}
                </p>
              </div>
            ) : (
              /* Formulaire de réservation si disponible et autorisé */
              <form onSubmit={handleReserveSubmit} className="space-y-4">
                <h4 className="text-sm font-bold text-ink flex items-center gap-2">
                  <Calendar size={16} className="text-accent" /> {tr("equipment.page.request")}
                </h4>

                {reserveError && (
                  <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-start gap-2">
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>{reserveError}</span>
                  </div>
                )}

                {reserveSuccess && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0" />
                    <span>{reserveSuccess}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      {tr("equipment.page.start")} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={dateDebut}
                      onChange={(e) => setDateDebut(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      {tr("equipment.page.end")} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={dateFin}
                      onChange={(e) => setDateFin(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    {tr("equipment.page.mission")}
                  </label>
                  <SearchableSelect
                    options={missionOptions}
                    value={missionId}
                    onChange={(val) => setMissionId(val as string)}
                    placeholder={tr("equipment.page.selectMission")}
                    searchPlaceholder={tr("equipment.page.searchMission")}
                    clearable
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    {tr("equipment.page.usage")}
                  </label>
                  <textarea
                    rows={2}
                    value={motif}
                    onChange={(e) => setMotif(e.target.value)}
                    placeholder={tr("equipment.page.usagePlaceholder")}
                    className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReserveModalOpen(false)}
                    className="btn btn-secondary text-xs"
                  >
                    {tr("common.close")}
                  </button>
                  <button
                    type="submit"
                    disabled={createReservation.isPending}
                    className="btn btn-primary text-xs"
                  >
                    {createReservation.isPending ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> {tr("equipment.page.saving")}
                      </>
                    ) : (
                      tr("equipment.page.confirm")
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
