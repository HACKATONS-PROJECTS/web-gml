"use client";
import { tr } from "@/lib/i18n-core";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeftRight,
  BarChart3,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Edit2,
  Eye,
  FileText,
  Filter,
  History,
  Info,
  Layers,
  Loader2,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Search,
  Star,
  Tag,
  Trash2,
  Truck,
  Upload,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import Modal from "@/components/admin/Modal";
import { TablePager, usePaged } from "@/components/TablePager";
import { MaterielEmbed } from "@/components/materiel/Embed";
import { InventoryReportForm } from "@/components/materiel/rapports/InventoryReportForm";
import { TransfertsList } from "@/components/materiel/transferts/TransfertsList";
import SearchableSelect from "@/components/SearchableSelect";
import TableActionsMenu from "@/components/TableActionsMenu";
import { can } from "@/lib/permissions";
import {
  useMe,
  useEquipements,
  useEquipementCategories,
  useSites,
  useReservations,
  useMaintenances,
  useCreateEquipement,
  useUpdateEquipement,
  useDeleteEquipement,
  useMarkMaintenance,
  useMarkAvailable,
  useCreateCategory,
  useApproveReservation,
  useRejectReservation,
  useCancelReservation,
  useCreateMaintenance,
  useStartMaintenance,
  useCompleteMaintenance,
  useEquipementHistory,
  useUploadEquipementImages,
  useDeleteEquipementImage,
  useSetMainEquipementImage,
} from "@/lib/queries";
import type {
  ApiEquipement,
  ApiReservation,
  ApiMaintenance,
  EquipementEtat,
  MaintenanceType,
  ReservationStatut,
} from "@/lib/api/materiel";
import { fmtDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/api/client";

const ETAT_BADGES: Record<EquipementEtat, { label: string; badge: string }> = {
  disponible: { get label() { return tr("admin.equipment.disponible"); }, badge: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" },
  en_mission: { get label() { return tr("admin.equipment.mission"); }, badge: "bg-amber-50 text-amber-800 ring-1 ring-amber-200" },
  reserve: { get label() { return tr("admin.equipment.reserve"); }, badge: "bg-blue-50 text-blue-800 ring-1 ring-blue-200" },
  en_maintenance: { get label() { return tr("admin.equipment.maintenance"); }, badge: "bg-rose-50 text-rose-800 ring-1 ring-rose-200" },
  hors_service: { get label() { return tr("admin.equipment.horsService"); }, badge: "bg-stone-100 text-stone-700 ring-1 ring-stone-200" },
};

const RES_BADGES: Record<string, { label: string; badge: string }> = {
  demandee: { get label() { return tr("admin.equipment.valider"); }, badge: "bg-amber-100 text-amber-900 ring-1 ring-amber-300 font-semibold" },
  validee: { get label() { return tr("admin.equipment.valideePrete"); }, badge: "bg-blue-50 text-blue-800 ring-1 ring-blue-200" },
  en_cours: { get label() { return tr("admin.equipment.missionSorti"); }, badge: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" },
  retournee: { get label() { return tr("admin.equipment.retourne"); }, badge: "bg-stone-100 text-stone-600 ring-1 ring-stone-200" },
  annulee: { get label() { return tr("admin.equipment.annulee"); }, badge: "bg-rose-50 text-rose-700 ring-1 ring-rose-200" },
  refusee: { get label() { return tr("admin.equipment.refusee"); }, badge: "bg-rose-50 text-rose-700 ring-1 ring-rose-200" },
};

type Tab = "equipements" | "reservations" | "maintenances" | "categories" | "transferts" | "rapports";
const TAB_VALUES: readonly Tab[] = ["equipements", "reservations", "maintenances", "categories", "transferts", "rapports"];
const isTab = (v: string | null): v is Tab => !!v && (TAB_VALUES as readonly string[]).includes(v);
const TRANSFERT_STATUTS = ["demande", "en_transit", "recu", "annule"] as const;

export default function MaterielManager() {
  const { data: me } = useMe();
  const canManage = can(me, "equipment.manage");
  const canValidateRes = can(me, "equipment.validate_reservation");

  const router = useRouter();
  const params = useSearchParams();
  const canTransfers = can(me, "equipment.transfers");
  const canView = can(me, "equipment.view");

  // L'onglet actif vit dans l'URL (?tab=…) : les liens depuis une fiche, le tableau de bord ou « retour » rouvrent le bon onglet.
  const paramTab = params.get("tab");
  const [tab, setTabState] = useState<Tab>(isTab(paramTab) ? paramTab : "equipements");
  const setTab = (t: Tab) => {
    setTabState(t);
    router.replace(`/admin/materiel?tab=${t}`, { scroll: false });
  };
  const paramStatut = params.get("statut");
  const initialTransfertStatut = paramTab === "transferts" && TRANSFERT_STATUTS.some((x) => x === paramStatut) ? (paramStatut as (typeof TRANSFERT_STATUTS)[number]) : "";

  // Filtres Équipements
  const [eqSearch, setEqSearch] = useState("");
  const [eqCat, setEqCat] = useState("all");
  const [eqStatut, setEqStatut] = useState(params.get("etat") ?? "all");
  const [eqSite, setEqSite] = useState("all");

  // Filtres Réservations
  const [resStatut, setResStatut] = useState(paramTab === "reservations" ? (paramStatut ?? "all") : "all");
  const [resSearch, setResSearch] = useState("");

  // Modales
  const [eqModalOpen, setEqModalOpen] = useState(false);
  const [editingEq, setEditingEq] = useState<ApiEquipement | null>(null);

  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyEqId, setHistoryEqId] = useState<string | null>(null);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [maintModalOpen, setMaintModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [rejectMotif, setRejectMotif] = useState("");

  // Données de formulaire Équipement
  const [formData, setFormData] = useState({
    nom: "",
    reference: "",
    categorie: "",
    site: "",
    marque: "",
    modele: "",
    numero_serie: "",
    etat: "disponible" as EquipementEtat,
    valeur_achat: "",
    date_acquisition: "",
    date_derniere_maintenance: "",
    prochaine_maintenance: "",
    notes: "",
    description: "",
  });
  const [formError, setFormError] = useState("");
  const [eqPhotoFiles, setEqPhotoFiles] = useState<File[]>([]);
  const [eqPhotoPreviews, setEqPhotoPreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadImages = useUploadEquipementImages();
  const deleteImage = useDeleteEquipementImage();
  const setMainImage = useSetMainEquipementImage();

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    const bad = picked.find((f) => !f.type.startsWith("image/") || f.size > 5 * 1024 * 1024);
    if (bad) {
      setFormError(tr("admin.equipment.imageRefusee", { nom: bad.name }));
      return;
    }
    const files = picked;
    if (!files.length) return;
    setEqPhotoFiles((prev) => [...prev, ...files]);
    const previews = files.map((f) => URL.createObjectURL(f));
    setEqPhotoPreviews((prev) => [...prev, ...previews]);
  };

  const removeNewPhoto = (index: number) => {
    URL.revokeObjectURL(eqPhotoPreviews[index]);
    setEqPhotoFiles((prev) => prev.filter((_, i) => i !== index));
    setEqPhotoPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const clearPhotoState = () => {
    eqPhotoPreviews.forEach((url) => URL.revokeObjectURL(url));
    setEqPhotoFiles([]);
    setEqPhotoPreviews([]);
  };

  const handleDeleteImage = async (equipementId: string, imageId: string) => {
    if (!confirm(tr("admin.equipment.voulezVousSupprimerPhoto"))) return;
    try {
      const updated = await deleteImage.mutateAsync({ id: equipementId, imageId });
      if (editingEq && editingEq.id_equipement === equipementId) {
        setEditingEq(updated);
      }
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleSetMainImage = async (equipementId: string, imageId: string) => {
    try {
      const updated = await setMainImage.mutateAsync({ id: equipementId, imageId });
      if (editingEq && editingEq.id_equipement === equipementId) {
        setEditingEq(updated);
      }
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  // Données de formulaire Catégorie
  const [catForm, setCatForm] = useState({ nom: "", description: "", couleur: "#3498db" });

  // Données de formulaire Maintenance
  const [maintForm, setMaintForm] = useState({
    equipement: "",
    type_maintenance: "curative" as MaintenanceType,
    description_panne: "",
    prestataire: "",
    cout: "",
  });

  // Queries
  const equipementsQ = useEquipements();
  const categoriesQ = useEquipementCategories();
  const sitesQ = useSites();
  const reservationsQ = useReservations();
  const maintenancesQ = useMaintenances();
  const historyQ = useEquipementHistory(historyEqId || "");

  // Mutations
  const createEquipement = useCreateEquipement();
  const updateEquipement = useUpdateEquipement();
  const deleteEquipement = useDeleteEquipement();
  const markMaintenance = useMarkMaintenance();
  const markAvailable = useMarkAvailable();
  const createCategory = useCreateCategory();
  const approveRes = useApproveReservation();
  const rejectRes = useRejectReservation();
  const cancelRes = useCancelReservation();
  const createMaintenance = useCreateMaintenance();
  const startMaintenance = useStartMaintenance();
  const completeMaintenance = useCompleteMaintenance();

  const equipements: ApiEquipement[] = equipementsQ.data ?? [];
  const categories = categoriesQ.data ?? [];
  const sites = sitesQ.data ?? [];
  const allReservations = reservationsQ.data ?? [];
  const maintenances = maintenancesQ.data ?? [];

  // Filtrage des équipements
  const filteredEquipements = useMemo(() => {
    return equipements.filter((e) => {
      if (eqCat !== "all" && e.categorie !== eqCat) return false;
      if (eqStatut !== "all" && e.etat !== eqStatut) return false;
      if (eqSite !== "all" && e.site !== eqSite) return false;
      if (eqSearch.trim()) {
        const q = eqSearch.toLowerCase();
        return (
          e.nom?.toLowerCase().includes(q) ||
          e.reference?.toLowerCase().includes(q) ||
          e.marque?.toLowerCase().includes(q) ||
          e.site_nom?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [equipements, eqCat, eqStatut, eqSite, eqSearch]);

  const pendingReservationsCount = useMemo(() => {
    return allReservations.filter((r) => r.statut === "demandee").length;
  }, [allReservations]);

  const reservations = useMemo(() => {
    const q = resSearch.trim().toLowerCase();
    return allReservations.filter((r) => {
      if (resStatut !== "all" && r.statut !== resStatut) return false;
      if (!q) return true;
      return [r.equipement_nom, r.equipement_reference, r.demandeur_nom, r.mission_reference, r.motif]
        .some((v) => v?.toLowerCase().includes(q));
    });
  }, [allReservations, resStatut, resSearch]);

  // Pagination d'affichage : les compteurs et filtres portent sur toutes les données, jamais sur une page tronquée.
  const eqPaged = usePaged(filteredEquipements, `${eqCat}|${eqStatut}|${eqSite}|${eqSearch}`);
  const resPaged = usePaged(reservations, `${resStatut}|${resSearch}`);
  const maintPaged = usePaged(maintenances, "maintenances");

  // Gestion Équipement (Création / Modification)
  const handleOpenCreateEq = () => {
    clearPhotoState();
    setEditingEq(null);
    setFormData({
      nom: "",
      reference: "",
      categorie: categories[0]?.id_categorie || "",
      site: sites[0]?.id_site || "",
      marque: "",
      modele: "",
      numero_serie: "",
      etat: "disponible",
      valeur_achat: "",
      date_acquisition: "",
      date_derniere_maintenance: "",
      prochaine_maintenance: "",
      notes: "",
      description: "",
    });
    setFormError("");
    setEqModalOpen(true);
  };

  const handleOpenEditEq = (eq: ApiEquipement) => {
    clearPhotoState();
    setEditingEq(eq);
    setFormData({
      nom: eq.nom,
      reference: eq.reference,
      categorie: eq.categorie || "",
      site: eq.site || "",
      marque: eq.marque || "",
      modele: eq.modele || "",
      numero_serie: eq.numero_serie || "",
      etat: eq.etat,
      valeur_achat: eq.valeur_achat ? String(eq.valeur_achat) : "",
      date_acquisition: eq.date_acquisition || "",
      date_derniere_maintenance: eq.date_derniere_maintenance?.slice(0, 10) || "",
      prochaine_maintenance: eq.prochaine_maintenance?.slice(0, 10) || "",
      notes: eq.notes || "",
      description: eq.description || "",
    });
    setFormError("");
    setEqModalOpen(true);
  };

  // Ouverture depuis une autre page : ?modifier=<id> (fiche équipement), ?nouveau=1 (tableau de bord), ?signaler=<id> (panne).
  // Déduit pendant le rendu (une seule fois) plutôt que dans un effet ; l'effet ci-dessous ne fait que nettoyer l'URL.
  const modifierId = params.get("modifier");
  const wantsNew = params.get("nouveau") === "1";
  const signalerId = params.get("signaler");
  const [urlActionDone, setUrlActionDone] = useState(false);
  const urlActionReady = canManage && (wantsNew || (!!modifierId && equipements.length > 0) || (!!signalerId && equipements.length > 0));
  if (!urlActionDone && urlActionReady) {
    setUrlActionDone(true);
    if (wantsNew) {
      handleOpenCreateEq();
    } else if (modifierId) {
      const target = equipements.find((x) => x.id_equipement === modifierId);
      if (target) handleOpenEditEq(target);
    } else if (signalerId) {
      setMaintForm((f) => ({ ...f, equipement: signalerId }));
      setMaintModalOpen(true);
    }
  }
  useEffect(() => {
    if (urlActionDone) router.replace(`/admin/materiel?tab=${signalerId ? "maintenances" : "equipements"}`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlActionDone]);

  const handleSaveEq = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!formData.nom.trim()) return setFormError(tr("admin.equipment.nomObligatoire"));
    if (formData.valeur_achat && (Number.isNaN(Number(formData.valeur_achat)) || Number(formData.valeur_achat) < 0)) {
      return setFormError(tr("admin.equipment.montantInvalide"));
    }
    if (formData.date_derniere_maintenance && formData.prochaine_maintenance && formData.prochaine_maintenance < formData.date_derniere_maintenance) {
      return setFormError(tr("admin.equipment.prochaineApresDerniere"));
    }
    try {
      const fd = new FormData();
      fd.append("nom", formData.nom.trim());
      if (formData.reference.trim()) fd.append("reference", formData.reference.trim());
      if (formData.categorie) fd.append("categorie", formData.categorie);
      if (formData.site) fd.append("site", formData.site);
      if (formData.marque.trim()) fd.append("marque", formData.marque.trim());
      if (formData.modele.trim()) fd.append("modele", formData.modele.trim());
      if (formData.numero_serie.trim()) fd.append("numero_serie", formData.numero_serie.trim());
      fd.append("etat", formData.etat);
      if (formData.valeur_achat) fd.append("valeur_achat", formData.valeur_achat);
      if (formData.date_acquisition) fd.append("date_acquisition", formData.date_acquisition);
      if (formData.date_derniere_maintenance) fd.append("date_derniere_maintenance", formData.date_derniere_maintenance);
      if (formData.prochaine_maintenance) fd.append("prochaine_maintenance", formData.prochaine_maintenance);
      if (formData.notes.trim()) fd.append("notes", formData.notes.trim());
      if (formData.description.trim()) fd.append("description", formData.description.trim());

      // Attacher les photos
      if (eqPhotoFiles.length > 0) {
        fd.append("photo", eqPhotoFiles[0]);
        eqPhotoFiles.forEach((f) => fd.append("images", f));
      }

      if (editingEq) {
        await updateEquipement.mutateAsync({ id: editingEq.id_equipement, data: fd });
      } else {
        await createEquipement.mutateAsync(fd);
      }
      clearPhotoState();
      setEqModalOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err));
    }
  };

  const handleDeleteEq = async (id: string, nom: string) => {
    if (!confirm(tr("admin.equipment.confirmezVousSuppressionEquipement", { nom }))) return;
    try {
      await deleteEquipement.mutateAsync(id);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  // Actions rapides matériel
  const handleToggleMaintenance = async (eq: ApiEquipement) => {
    try {
      if (eq.etat === "en_maintenance") {
        await markAvailable.mutateAsync(eq.id_equipement);
      } else {
        await markMaintenance.mutateAsync(eq.id_equipement);
      }
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleOpenHistory = (id: string) => {
    setHistoryEqId(id);
    setHistoryModalOpen(true);
  };

  // Workflow Réservations
  const handleApproveRes = async (id: string) => {
    try {
      await approveRes.mutateAsync(id);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleOpenReject = (id: string) => {
    setRejectTargetId(id);
    setRejectMotif("");
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectTargetId) return;
    try {
      await rejectRes.mutateAsync({ id: rejectTargetId, motif: rejectMotif.trim() || undefined });
      setRejectModalOpen(false);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleCancelRes = async (id: string) => {
    if (!confirm(tr("admin.equipment.voulezVousVraimentAnnuler"))) return;
    try {
      await cancelRes.mutateAsync(id);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  // Catégorie
  const handleSaveCat = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCategory.mutateAsync({
        nom: catForm.nom.trim(),
        description: catForm.description.trim() || undefined,
        couleur: catForm.couleur,
      });
      setCatModalOpen(false);
      setCatForm({ nom: "", description: "", couleur: "#3498db" });
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  // Maintenance
  const handleSaveMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMaintenance.mutateAsync({
        equipement: maintForm.equipement,
        type_maintenance: maintForm.type_maintenance,
        description_panne: maintForm.description_panne.trim(),
        prestataire: maintForm.prestataire.trim() || undefined,
        cout: maintForm.cout ? Number(maintForm.cout) : null,
      });
      setMaintModalOpen(false);
      setMaintForm({
        equipement: "",
        type_maintenance: "curative",
        description_panne: "",
        prestataire: "",
        cout: "",
      });
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Onglets de navigation Admin ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-paper p-1 border border-line">
          <button
            onClick={() => setTab("equipements")}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
              tab === "equipements" ? "bg-accent text-white shadow-xs" : "text-soft hover:text-ink"
            }`}
          >
            <Package size={15} /> {tr("admin.equipment.parcMateriel")}{equipements.length})
          </button>
          <button
            onClick={() => setTab("reservations")}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
              tab === "reservations" ? "bg-accent text-white shadow-xs" : "text-soft hover:text-ink"
            }`}
          >
            <Calendar size={15} /> {tr("admin.equipment.reservationsPrets")}
            {pendingReservationsCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                {pendingReservationsCount}
              </span>
            )}
          </button>
          {canManage && (
            <button
              onClick={() => setTab("maintenances")}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                tab === "maintenances" ? "bg-accent text-white shadow-xs" : "text-soft hover:text-ink"
              }`}
            >
              <Wrench size={15} /> {tr("admin.equipment.suiviReparations")}{maintenances.length})
            </button>
          )}
          {canManage && (
            <button
              onClick={() => setTab("categories")}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                tab === "categories" ? "bg-accent text-white shadow-xs" : "text-soft hover:text-ink"
              }`}
            >
              <Layers size={15} /> {tr("admin.equipment.categories")}{categories.length})
            </button>
          )}
          {canTransfers && (
            <button
              onClick={() => setTab("transferts")}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                tab === "transferts" ? "bg-accent text-white shadow-xs" : "text-soft hover:text-ink"
              }`}
            >
              <ArrowLeftRight size={15} /> {tr("admin.equipment.transferts")}
            </button>
          )}
          {canView && (
            <button
              onClick={() => setTab("rapports")}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                tab === "rapports" ? "bg-accent text-white shadow-xs" : "text-soft hover:text-ink"
              }`}
            >
              <BarChart3 size={15} /> {tr("admin.equipment.rapports")}
            </button>
          )}
        </div>

        <div>
          {tab === "equipements" && canManage && (
            <button data-gmlia="ajouter-equipement" onClick={handleOpenCreateEq} className="btn btn-primary text-xs">
              <Plus size={15} /> {tr("admin.equipment.ajouterEquipement")}
            </button>
          )}
          {tab === "categories" && canManage && (
            <button onClick={() => setCatModalOpen(true)} className="btn btn-primary text-xs">
              <Plus size={15} /> {tr("admin.equipment.nouvelleCategorie")}
            </button>
          )}
          {tab === "transferts" && canTransfers && (
            <Link href="/admin/materiel/transferts/nouveau" className="btn btn-primary text-xs">
              <Plus size={15} /> {tr("admin.equipment.nouveauTransfert")}
            </Link>
          )}
          {tab === "maintenances" && canManage && (
            <button
              onClick={() => {
                setMaintForm({
                  equipement: equipements[0]?.id_equipement || "",
                  type_maintenance: "curative",
                  description_panne: "",
                  prestataire: "",
                  cout: "",
                });
                setMaintModalOpen(true);
              }}
              className="btn btn-primary text-xs"
            >
              <Plus size={15} /> {tr("admin.equipment.signalerPanneRevision")}
            </button>
          )}
        </div>
      </div>

      {/* ── TAB 1 : PARC MATÉRIEL ── */}
      {tab === "equipements" && (
        <div className="space-y-4">
          {/* Barre de filtres */}
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white/90 p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={eqSearch}
                onChange={(e) => setEqSearch(e.target.value)}
                placeholder={tr("admin.equipment.rechercherReferenceNomMarque")}
                className="w-full rounded-xl border border-stone-200 bg-paper py-2 pl-9 pr-4 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={eqCat}
                onChange={(e) => setEqCat(e.target.value)}
                className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="all">{tr("admin.equipment.toutesCategories")}</option>
                {categories.map((c) => (
                  <option key={c.id_categorie} value={c.id_categorie}>
                    {c.nom}
                  </option>
                ))}
              </select>

              <select
                value={eqStatut}
                onChange={(e) => setEqStatut(e.target.value)}
                className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="all">{tr("admin.equipment.tousEtats")}</option>
                <option value="disponible">{tr("admin.equipment.disponible")}</option>
                <option value="en_mission">{tr("admin.equipment.mission")}</option>
                <option value="reserve">{tr("admin.equipment.reserve")}</option>
                <option value="en_maintenance">{tr("admin.equipment.maintenance")}</option>
                <option value="hors_service">{tr("admin.equipment.horsService")}</option>
              </select>

              <select
                value={eqSite}
                onChange={(e) => setEqSite(e.target.value)}
                className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="all">{tr("admin.equipment.tousSites")}</option>
                {sites.map((s) => (
                  <option key={s.id_site} value={s.id_site}>
                    {s.nom}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tableau des équipements */}
          <div className="card overflow-hidden p-0">
            {equipementsQ.isLoading ? (
              <div className="flex items-center justify-center p-12 text-xs text-soft gap-2">
                <Loader2 size={16} className="animate-spin text-accent" /> {tr("admin.equipment.chargementEquipements")}
              </div>
            ) : filteredEquipements.length === 0 ? (
              <div className="p-12 text-center text-xs text-soft">
                {tr("admin.equipment.aucunEquipementNeCorrespond")}
              </div>
            ) : (
              <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-line bg-paper/60 text-soft">
                      <th className="p-3.5 font-semibold">{tr("admin.equipment.reference")}</th>
                      <th className="min-w-[220px] p-3.5 font-semibold">{tr("admin.equipment.nomModele")}</th>
                      <th className="min-w-[140px] p-3.5 font-semibold">{tr("admin.equipment.categorie")}</th>
                      <th className="min-w-[150px] p-3.5 font-semibold">{tr("admin.equipment.site")}</th>
                      <th className="p-3.5 font-semibold">{tr("admin.equipment.etat")}</th>
                      <th className="p-3.5 font-semibold">{tr("admin.equipment.actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {eqPaged.pageItems.map((eq) => {
                      const cfg = ETAT_BADGES[eq.etat] ?? ETAT_BADGES.disponible;
                      return (
                        <tr
                          key={eq.id_equipement}
                          onClick={() => router.push(`/admin/materiel/${eq.id_equipement}`)}
                          className="cursor-pointer hover:bg-sand/30 transition-colors"
                        >
                          <td className="p-3.5 font-mono font-semibold text-ink">{eq.reference}</td>
                          <td className="p-3.5">
                            <div className="flex items-center gap-3">
                              {eq.photo_url ? (
                                <img
                                  src={eq.photo_url}
                                  alt={eq.nom}
                                  className="size-10 rounded-lg object-cover border border-line shrink-0"
                                />
                              ) : (
                                <div className="size-10 rounded-lg bg-paper flex items-center justify-center text-stone-400 border border-line shrink-0">
                                  <Camera size={16} />
                                </div>
                              )}
                              <div className="min-w-0">
                                <Link href={`/admin/materiel/${eq.id_equipement}`} onClick={(e) => e.stopPropagation()} className="block font-semibold text-ink truncate hover:text-accent-dark hover:underline">
                                  {eq.nom}
                                </Link>
                                <div className="text-[11px] text-soft truncate">
                                  {[eq.marque, eq.modele].filter(Boolean).join(" · ")}
                                </div>
                                {eq.images && eq.images.length > 1 && (
                                  <span className="text-[10px] text-accent-dark font-medium">
                                    +{tr(eq.images.length > 2 ? "admin.equipment.otherPhotos" : "admin.equipment.otherPhoto", { count: eq.images.length - 1 })}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3.5 text-soft">{eq.categorie_nom ?? "—"}</td>
                          <td className="p-3.5 text-soft">{eq.site_nom ?? "—"}</td>
                          <td className="p-3.5">
                            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cfg.badge}`}>
                              {cfg.label}
                            </span>
                          </td>
                          <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                            <TableActionsMenu
                              triggerLabel={tr("admin.equipment.actions2", { nom: eq.nom })}
                              items={[
                                {
                                  label: tr("admin.equipment.voirFiche"),
                                  icon: <Eye size={14} />,
                                  onClick: () => router.push(`/admin/materiel/${eq.id_equipement}`),
                                },
                                canManage && {
                                  label: tr("admin.equipment.modifierEquipement"),
                                  icon: <Edit2 size={14} />,
                                  onClick: () => handleOpenEditEq(eq),
                                },
                                canManage && {
                                  label: eq.etat === "en_maintenance" ? tr("admin.equipment.remettreDisponible") : tr("admin.equipment.mettreMaintenance"),
                                  icon: <Wrench size={14} />,
                                  onClick: () => handleToggleMaintenance(eq),
                                  variant: eq.etat === "en_maintenance" ? "success" : "warning",
                                },
                                {
                                  label: tr("admin.equipment.historiqueMouvements"),
                                  icon: <History size={14} />,
                                  onClick: () => handleOpenHistory(eq.id_equipement),
                                },
                                canManage && {
                                  label: tr("admin.equipment.supprimerEquipement"),
                                  icon: <Trash2 size={14} />,
                                  onClick: () => handleDeleteEq(eq.id_equipement, eq.nom),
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
              <TablePager page={eqPaged.page} pages={eqPaged.pages} total={eqPaged.total} onChange={eqPaged.setPage} />
              </>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 2 : GESTION DES RÉSERVATIONS ── */}
      {tab === "reservations" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white/90 p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={resSearch}
                onChange={(e) => setResSearch(e.target.value)}
                placeholder={tr("admin.equipment.rechercherReservationDemandeurMateriel")}
                className="w-full rounded-xl border border-stone-200 bg-paper py-2 pl-9 pr-4 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={resStatut}
                onChange={(e) => setResStatut(e.target.value)}
                className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="all">{tr("admin.equipment.tousStatuts")}</option>
                <option value="demandee">{tr("admin.equipment.demandeesValider")}</option>
                <option value="validee">{tr("admin.equipment.validees")}</option>
                <option value="en_cours">{tr("admin.equipment.coursSorties")}</option>
                <option value="retournee">{tr("admin.equipment.retournees")}</option>
                <option value="annulee">{tr("admin.equipment.annulees")}</option>
                <option value="refusee">{tr("admin.equipment.refusees")}</option>
              </select>
            </div>
          </div>

          <div className="card overflow-hidden p-0">
            {reservationsQ.isLoading ? (
              <div className="flex items-center justify-center p-12 text-xs text-soft gap-2">
                <Loader2 size={16} className="animate-spin text-accent" /> {tr("admin.equipment.chargementReservations")}
              </div>
            ) : reservations.length === 0 ? (
              <div className="p-12 text-center text-xs text-soft">
                {tr("admin.equipment.aucuneReservationTrouveeCes")}
              </div>
            ) : (
              <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-line bg-paper/60 text-soft">
                      <th className="min-w-[200px] p-3.5 font-semibold">{tr("admin.equipment.materiel")}</th>
                      <th className="min-w-[160px] p-3.5 font-semibold">{tr("admin.equipment.demandeur")}</th>
                      <th className="min-w-[160px] p-3.5 font-semibold">{tr("admin.equipment.periode")}</th>
                      <th className="min-w-[200px] p-3.5 font-semibold">{tr("admin.equipment.missionLiee")}</th>
                      <th className="p-3.5 font-semibold">{tr("admin.equipment.statut")}</th>
                      <th className="p-3.5 font-semibold text-right">{tr("admin.equipment.actionsGestion")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {resPaged.pageItems.map((r) => {
                      const cfg = RES_BADGES[r.statut] ?? { label: r.statut, badge: "bg-stone-100 text-stone-700" };

                      return (
                        <tr
                          key={r.id_reservation}
                          onClick={() => router.push(`/admin/materiel/reservations/${r.id_reservation}`)}
                          className="cursor-pointer hover:bg-sand/30 transition-colors"
                        >
                          <td className="p-3.5">
                            <Link href={`/admin/materiel/reservations/${r.id_reservation}`} onClick={(e) => e.stopPropagation()} className="block font-semibold text-ink hover:text-accent-dark hover:underline">
                              {r.equipement_nom}
                            </Link>
                            <span className="font-mono text-[11px] text-soft">{r.equipement_reference}</span>
                          </td>
                          <td className="p-3.5 font-medium text-ink">{r.demandeur_nom ?? "—"}</td>
                          <td className="p-3.5 text-soft">
                            <div>{tr("admin.equipment.du")} {fmtDate(r.date_debut)}</div>
                            <div>{tr("admin.equipment.au")} {fmtDate(r.date_fin)}</div>
                          </td>
                          <td className="p-3.5 text-soft">
                            {r.mission_reference ? (
                              <span className="font-semibold text-ink">{r.mission_reference}</span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="p-3.5">
                            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] ${cfg.badge}`}>
                              {cfg.label}
                            </span>
                          </td>
                          <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                            {canValidateRes ? (
                              <TableActionsMenu
                                triggerLabel={tr("admin.equipment.actionsReservation", { equipement_nom: r.equipement_nom })}
                                items={[
                                  r.statut === "demandee" && {
                                    label: tr("admin.equipment.validerDemande"),
                                    icon: <CheckCircle2 size={14} />,
                                    onClick: () => handleApproveRes(r.id_reservation),
                                    variant: "success",
                                  },
                                  r.statut === "demandee" && {
                                    label: tr("admin.equipment.refuserDemande"),
                                    icon: <XCircle size={14} />,
                                    onClick: () => handleOpenReject(r.id_reservation),
                                    variant: "danger",
                                  },
                                  r.statut === "validee" && {
                                    label: tr("admin.equipment.sortieChecklist"),
                                    icon: <Truck size={14} />,
                                    onClick: () => router.push(`/admin/materiel/reservations/${r.id_reservation}`),
                                    variant: "success",
                                  },
                                  r.statut === "en_cours" && {
                                    label: tr("admin.equipment.retourChecklist"),
                                    icon: <CheckCircle2 size={14} />,
                                    onClick: () => router.push(`/admin/materiel/reservations/${r.id_reservation}`),
                                    variant: "primary",
                                  },
                                  {
                                    label: tr("admin.equipment.voirFiche"),
                                    icon: <Eye size={14} />,
                                    onClick: () => router.push(`/admin/materiel/reservations/${r.id_reservation}`),
                                  },
                                  (r.statut === "demandee" || r.statut === "validee") && {
                                    label: tr("admin.equipment.annulerReservation"),
                                    icon: <Trash2 size={14} />,
                                    onClick: () => handleCancelRes(r.id_reservation),
                                    variant: "danger",
                                    divider: true,
                                  },
                                ]}
                              />
                            ) : (
                              <Link href={`/admin/materiel/reservations/${r.id_reservation}`} className="text-[11px] font-semibold text-accent-dark hover:underline">
                                {tr("admin.equipment.voirFiche")}
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <TablePager page={resPaged.page} pages={resPaged.pages} total={resPaged.total} onChange={resPaged.setPage} />
              </>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 3 : SUIVI & RÉPARATIONS ── */}
      {tab === "maintenances" && (
        <div className="space-y-4">
          <div className="card overflow-hidden p-0">
            {maintenancesQ.isLoading ? (
              <div className="flex items-center justify-center p-12 text-xs text-soft gap-2">
                <Loader2 size={16} className="animate-spin text-accent" /> {tr("admin.equipment.chargementMaintenances")}
              </div>
            ) : maintenances.length === 0 ? (
              <div className="p-12 text-center text-xs text-soft">
                {tr("admin.equipment.aucunTicketMaintenanceOu")}
              </div>
            ) : (
              <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-line bg-paper/60 text-soft">
                      <th className="min-w-[200px] p-3.5 font-semibold">{tr("admin.equipment.equipement")}</th>
                      <th className="p-3.5 font-semibold">{tr("admin.equipment.type")}</th>
                      <th className="min-w-[280px] p-3.5 font-semibold">{tr("admin.equipment.descriptionPanne")}</th>
                      <th className="min-w-[180px] p-3.5 font-semibold">{tr("admin.equipment.prestataireCout")}</th>
                      <th className="p-3.5 font-semibold">{tr("admin.equipment.statut")}</th>
                      <th className="p-3.5 font-semibold text-right">{tr("admin.equipment.action")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {maintPaged.pageItems.map((m) => (
                      <tr key={m.id_maintenance} className="hover:bg-sand/30 transition-colors">
                        <td className="p-3.5 font-semibold text-ink">{m.equipement_nom ?? m.equipement}</td>
                        <td className="p-3.5 uppercase text-[11px] font-mono text-soft">{m.type_maintenance}</td>
                        <td className="p-3.5 max-w-xs text-ink">{m.description_panne}</td>
                        <td className="p-3.5 text-soft">
                          {m.prestataire ? <div>{m.prestataire}</div> : null}
                          {m.cout ? <div>{m.cout} {tr("admin.equipment.fcfa")}</div> : null}
                          {!m.prestataire && !m.cout && "—"}
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              m.statut === "termine"
                                ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                                : m.statut === "en_cours"
                                ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                                : "bg-rose-50 text-rose-800 ring-1 ring-rose-200"
                            }`}
                          >
                            {m.statut === "termine"
                              ? tr("admin.equipment.terminee")
                              : m.statut === "en_cours"
                              ? tr("admin.equipment.cours")
                              : tr("admin.equipment.signalee")}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          {m.statut === "signale" && (
                            <button
                              onClick={() => startMaintenance.mutate(m.id_maintenance)}
                              className="btn btn-secondary text-xs py-1"
                            >
                              {tr("admin.equipment.prendreCharge")}
                            </button>
                          )}
                          {m.statut === "en_cours" && (
                            <button
                              onClick={() => completeMaintenance.mutate(m.id_maintenance)}
                              className="btn btn-primary text-xs py-1"
                            >
                              {tr("admin.equipment.terminerRetablir")}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <TablePager page={maintPaged.page} pages={maintPaged.pages} total={maintPaged.total} onChange={maintPaged.setPage} />
              </>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 4 : CATÉGORIES ── */}
      {tab === "categories" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((c) => (
              <div key={c.id_categorie} className="card p-4 space-y-2 border border-line">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="size-3 rounded-full"
                      style={{ backgroundColor: c.couleur || "#3498db" }}
                    />
                    <h4 className="font-bold text-sm text-ink">{c.nom}</h4>
                  </div>
                  <span className="font-mono text-xs bg-sand px-2 py-0.5 rounded text-soft">
                    {c.nb_equipements ?? 0} {tr("admin.equipment.materielS")}
                  </span>
                </div>
                {c.description && <p className="text-xs text-soft line-clamp-2">{c.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── MODAL : CRÉATION / MODIFICATION ÉQUIPEMENT ── */}
      {/* ── TAB 5 : TRANSFERTS ENTRE SITES ── */}
      {tab === "transferts" && canTransfers && (
        <MaterielEmbed>
          <TransfertsList initialStatut={initialTransfertStatut} />
        </MaterielEmbed>
      )}

      {/* ── TAB 6 : RAPPORTS ── */}
      {tab === "rapports" && canView && (
        <MaterielEmbed>
          <InventoryReportForm />
        </MaterielEmbed>
      )}

      <Modal
        open={eqModalOpen}
        onClose={() => setEqModalOpen(false)}
        title={editingEq ? tr("admin.equipment.modifier", { nom: editingEq.nom }) : tr("admin.equipment.ajouterNouvelEquipement")}
        wide
      >
        <form onSubmit={handleSaveEq} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                {tr("admin.equipment.nomMateriel")} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.nom}
                onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                placeholder={tr("admin.equipment.exCameraSonyFx6")}
                className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                {tr("admin.equipment.referenceUnique")} <span className="text-soft font-normal">{tr("admin.equipment.laisserVideAutoGenerer")}</span>
              </label>
              <input
                type="text"
                value={formData.reference}
                onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                placeholder="Ex : EQ-CAM-01"
                className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <SearchableSelect
                label={tr("admin.equipment.categorie2")}
                options={[
                  { value: "", label: tr("admin.equipment.sansCategorie") },
                  ...categories.map((c) => ({ value: c.id_categorie, label: c.nom })),
                ]}
                value={formData.categorie}
                onChange={(val) => setFormData({ ...formData, categorie: val })}
                placeholder={tr("admin.equipment.sansCategorie")}
                searchPlaceholder={tr("admin.equipment.rechercherCategorie")}
                clearable
              />
            </div>

            <div>
              <SearchableSelect
                label={tr("admin.equipment.siteRattachement")}
                options={[
                  { value: "", label: tr("admin.equipment.sansSiteSpecifique") },
                  ...sites.map((s) => ({ value: s.id_site, label: s.nom })),
                ]}
                value={formData.site}
                onChange={(val) => setFormData({ ...formData, site: val })}
                placeholder={tr("admin.equipment.sansSiteSpecifique")}
                searchPlaceholder={tr("admin.equipment.rechercherSite")}
                clearable
              />
            </div>

            <div>
              <SearchableSelect
                label={tr("admin.equipment.etatInitial")}
                options={[
                  { value: "disponible", label: tr("admin.equipment.disponible"), badge: "Disponible" },
                  { value: "reserve", label: tr("admin.equipment.reserve"), badge: "Réservé" },
                  { value: "en_mission", label: tr("admin.equipment.mission"), badge: "En mission" },
                  { value: "en_maintenance", label: tr("admin.equipment.maintenance"), badge: "En maintenance" },
                  { value: "hors_service", label: tr("admin.equipment.horsService"), badge: "Hors service" },
                ]}
                value={formData.etat}
                onChange={(val) => setFormData({ ...formData, etat: val as EquipementEtat })}
                placeholder={tr("admin.equipment.selectionnerEtat")}
                clearable={false}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.marque")}</label>
              <input
                type="text"
                value={formData.marque}
                onChange={(e) => setFormData({ ...formData, marque: e.target.value })}
                placeholder="Ex : Sony, DJI, Sennheiser"
                className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.modele")}</label>
              <input
                type="text"
                value={formData.modele}
                onChange={(e) => setFormData({ ...formData, modele: e.target.value })}
                placeholder="Ex : FX6, Ronin 4D"
                className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.numeroSerie")}</label>
              <input
                type="text"
                value={formData.numero_serie}
                onChange={(e) => setFormData({ ...formData, numero_serie: e.target.value })}
                placeholder={tr("admin.equipment.sNMateriel")}
                className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {/* ── Acquisition et maintenance ── */}
          <div className="space-y-3 rounded-2xl border border-line bg-paper/50 p-4">
            <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <Calendar size={15} className="text-accent" />
              {tr("admin.equipment.acquisitionMaintenance")}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.dateAcquisition")}</label>
                <input
                  type="date"
                  value={formData.date_acquisition}
                  onChange={(e) => setFormData({ ...formData, date_acquisition: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.valeurAchat")}</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={formData.valeur_achat}
                  onChange={(e) => setFormData({ ...formData, valeur_achat: e.target.value })}
                  placeholder="Ex : 2500000"
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.derniereMaintenance")}</label>
                <input
                  type="date"
                  value={formData.date_derniere_maintenance}
                  onChange={(e) => setFormData({ ...formData, date_derniere_maintenance: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.prochaineMaintenance")}</label>
                <input
                  type="date"
                  value={formData.prochaine_maintenance}
                  onChange={(e) => setFormData({ ...formData, prochaine_maintenance: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.notesInternes")}</label>
              <textarea
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder={tr("admin.equipment.notesPlaceholder")}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {/* ── Section Photos & Galerie d'images ── */}
          <div className="space-y-3 rounded-2xl border border-line bg-paper/50 p-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <Camera size={15} className="text-accent" />
                {tr("admin.equipment.photosImagesMateriel")}
              </label>
              <span className="text-[11px] text-soft">
                {tr("admin.equipment.jpgPngWebpJusqu")}
              </span>
            </div>

            {/* Galerie des images existantes pour un équipement en modification */}
            {editingEq && (editingEq.images?.length || editingEq.photo_url) ? (
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-soft">
                  {tr("admin.equipment.imagesEnregistrees")}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {editingEq.photo_url && (!editingEq.images || !editingEq.images.some(img => img.image_url === editingEq.photo_url)) && (
                    <div className="relative group rounded-xl overflow-hidden border-2 border-accent aspect-square bg-black/5">
                      <img src={editingEq.photo_url} alt="" className="size-full object-cover" />
                      <div className="absolute top-1 left-1 bg-accent text-white font-bold text-[9px] px-1.5 py-0.5 rounded shadow">
                        {tr("admin.equipment.principale")}
                      </div>
                    </div>
                  )}

                  {editingEq.images?.map((img) => {
                    const isMain = editingEq.photo_url === img.image_url || (editingEq.photo_url && img.image && editingEq.photo_url.endsWith(img.image));
                    return (
                      <div
                        key={img.id_image}
                        className={`relative group rounded-xl overflow-hidden border-2 aspect-square bg-black/5 transition-all ${
                          isMain ? "border-accent ring-2 ring-accent/30" : "border-line"
                        }`}
                      >
                        <img src={img.image_url} alt={img.legende || ""} className="size-full object-cover" />
                        {isMain ? (
                          <div className="absolute top-1 left-1 bg-accent text-white font-bold text-[9px] px-1.5 py-0.5 rounded shadow">
                            {tr("admin.equipment.principale")}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetMainImage(editingEq.id_equipement, img.id_image)}
                            className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 bg-ink/80 text-white text-[9px] px-1.5 py-0.5 rounded hover:bg-accent hover:text-white transition-opacity"
                            title={tr("admin.equipment.definirCommePhotoPrincipale")}
                          >
                            <Star size={10} className="inline mr-0.5" /> {tr("admin.equipment.principale")}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteImage(editingEq.id_equipement, img.id_image)}
                          className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-rose-600 text-white p-1 rounded-full hover:bg-rose-700 transition-opacity"
                          title={tr("admin.equipment.supprimerImage")}
                        >
                          <Trash2 size={11} />
                        </button>
                        {img.legende && (
                          <div className="absolute bottom-0 inset-x-0 bg-ink/75 text-white text-[10px] p-1 truncate">
                            {img.legende}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Zone d'ajout de nouvelles images */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-line hover:border-accent hover:bg-accent/5 cursor-pointer transition-colors text-center"
            >
              <Upload size={18} className="text-soft mb-1" />
              <p className="text-xs font-medium text-ink">
                {tr("admin.equipment.cliquezSelectionnerPhotosOu")}
              </p>
              <p className="text-[11px] text-soft mt-0.5">
                {tr("admin.equipment.vousPouvezJoindrePlusieurs")}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={handleFilesSelected}
              />
            </div>

            {/* Prévisualisations des nouvelles images sélectionnées */}
            {eqPhotoPreviews.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-soft">
                  {tr("admin.equipment.nouvellesImagesPretesEnregistrer")}{eqPhotoPreviews.length})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {eqPhotoPreviews.map((preview, idx) => (
                    <div key={idx} className="relative rounded-xl overflow-hidden border border-line aspect-square group bg-black/5">
                      <img src={preview} alt="" className="size-full object-cover" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeNewPhoto(idx);
                        }}
                        className="absolute top-1 right-1 bg-ink/80 text-white rounded-full p-1 hover:bg-rose-600 transition-colors"
                        title={tr("admin.equipment.retirer")}
                      >
                        <X size={12} />
                      </button>
                      <div className="absolute bottom-1 left-1 bg-ink/60 text-white text-[9px] px-1 rounded truncate max-w-[85%]">
                        {eqPhotoFiles[idx]?.name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.descriptionTechnique")}</label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder={tr("admin.equipment.caracteristiquesOptiquesFourniesAccessoires")}
              className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEqModalOpen(false)}
              className="btn btn-secondary text-xs"
            >
              {tr("admin.equipment.annuler")}
            </button>
            <button
              type="submit"
              disabled={createEquipement.isPending || updateEquipement.isPending}
              className="btn btn-primary text-xs"
            >
              {(createEquipement.isPending || updateEquipement.isPending) && (
                <Loader2 size={14} className="animate-spin" />
              )}
              {editingEq ? tr("admin.equipment.enregistrerModifications") : tr("admin.equipment.creerEquipement")}
            </button>
          </div>
        </form>
      </Modal>

      {/* ── MODAL : REFUSER RÉSERVATION ── */}
      <Modal
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title={tr("admin.equipment.refuserReservation")}
      >
        <div className="space-y-4">
          <p className="text-xs text-soft">
            {tr("admin.equipment.indiquezMotifInformerCollaborateur")}
          </p>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.motifRefus")}</label>
            <textarea
              rows={3}
              value={rejectMotif}
              onChange={(e) => setRejectMotif(e.target.value)}
              placeholder={tr("admin.equipment.exMaterielRequisTournage")}
              className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectModalOpen(false)}
              className="btn btn-secondary text-xs"
            >
              {tr("admin.equipment.annuler")}
            </button>
            <button
              type="button"
              onClick={handleConfirmReject}
              className="btn btn-primary text-xs bg-rose-700 hover:bg-rose-800"
            >
              {tr("admin.equipment.confirmerRefus")}
            </button>
          </div>
        </div>
      </Modal>

      {/* ── MODAL : HISTORIQUE DU MATÉRIEL ── */}
      <Modal
        open={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title={tr("admin.equipment.historiqueMateriel")}
        wide
      >
        <div className="space-y-4">
          {historyQ.isLoading ? (
            <div className="flex items-center justify-center p-8 text-xs text-soft gap-2">
              <Loader2 size={16} className="animate-spin text-accent" /> {tr("admin.equipment.chargementHistorique")}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-soft mb-2">
                  {tr("admin.equipment.dernieresReservations")}{historyQ.data?.reservations?.length ?? 0})
                </h4>
                {historyQ.data?.reservations?.length ? (
                  <div className="divide-y divide-line rounded-xl border border-line bg-paper/40 p-2 text-xs">
                    {historyQ.data.reservations.map((r) => (
                      <div key={r.id_reservation} className="py-2 flex items-center justify-between">
                        <div>
                          <span className="font-semibold text-ink">{r.demandeur_nom}</span>
                          <span className="text-soft"> {tr("admin.equipment.du2")} {fmtDate(r.date_debut)} {tr("admin.equipment.au2")} {fmtDate(r.date_fin)}</span>
                        </div>
                        <span className="font-mono text-[11px] text-soft">{r.statut}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-soft italic">{tr("admin.equipment.aucuneReservationPassee")}</p>
                )}
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-soft mb-2">
                  {tr("admin.equipment.historiqueMaintenance")}{historyQ.data?.maintenances?.length ?? 0})
                </h4>
                {historyQ.data?.maintenances?.length ? (
                  <div className="divide-y divide-line rounded-xl border border-line bg-paper/40 p-2 text-xs">
                    {historyQ.data.maintenances.map((m) => (
                      <div key={m.id_maintenance} className="py-2 flex items-center justify-between">
                        <div>
                          <span className="font-semibold text-ink">{m.type_maintenance}</span> : {m.description_panne}
                        </div>
                        <span className="font-mono text-[11px] text-soft">{m.statut}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-soft italic">{tr("admin.equipment.aucuneInterventionEnregistree")}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* ── MODAL : CRÉER CATÉGORIE ── */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={tr("admin.equipment.ajouterCategorieMateriel")}
      >
        <form onSubmit={handleSaveCat} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.nomCategorie")}</label>
            <input
              type="text"
              required
              value={catForm.nom}
              onChange={(e) => setCatForm({ ...catForm, nom: e.target.value })}
              placeholder={tr("admin.equipment.exDronesAerienEclairage")}
              className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.description")}</label>
            <textarea
              rows={2}
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              placeholder={tr("admin.equipment.perimetreCategorie")}
              className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.couleurIdentification")}</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={catForm.couleur}
                onChange={(e) => setCatForm({ ...catForm, couleur: e.target.value })}
                className="size-8 rounded border border-line cursor-pointer"
              />
              <span className="font-mono text-xs text-soft">{catForm.couleur}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="btn btn-secondary text-xs"
            >
              {tr("admin.equipment.annuler")}
            </button>
            <button type="submit" className="btn btn-primary text-xs">
              {tr("admin.equipment.creerCategorie")}
            </button>
          </div>
        </form>
      </Modal>

      {/* ── MODAL : CRÉER MAINTENANCE / SIGNALER PANNE ── */}
      <Modal
        open={maintModalOpen}
        onClose={() => setMaintModalOpen(false)}
        title={tr("admin.equipment.signalerPanneOuRevision")}
      >
        <form onSubmit={handleSaveMaintenance} className="space-y-4">
          <div>
            <SearchableSelect
              label={tr("admin.equipment.materielConcerne")}
              required
              options={equipements.map((eq) => ({
                value: eq.id_equipement,
                label: `${eq.reference} - ${eq.nom}`,
                sublabel: [eq.marque, eq.site_nom].filter(Boolean).join(" · "),
                badge: eq.etat,
              }))}
              value={maintForm.equipement}
              onChange={(val) => setMaintForm({ ...maintForm, equipement: val })}
              placeholder={tr("admin.equipment.choisirOuRechercherEquipement")}
              searchPlaceholder={tr("admin.equipment.rechercherReferenceMarqueNom")}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <SearchableSelect
                label={tr("admin.equipment.typeIntervention")}
                options={[
                  { value: "curative", label: tr("admin.equipment.reparationPanne"), badge: "Curative" },
                  { value: "preventive", label: tr("admin.equipment.maintenancePreventive"), badge: "Préventive" },
                  { value: "upgrade", label: tr("admin.equipment.miseNiveau"), badge: "Upgrade" },
                  { value: "inspection", label: tr("admin.equipment.inspectionControle"), badge: "Inspection" },
                ]}
                value={maintForm.type_maintenance}
                onChange={(val) => setMaintForm({ ...maintForm, type_maintenance: val as MaintenanceType })}
                clearable={false}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.coutEstimeFcfa")}</label>
              <input
                type="number"
                value={maintForm.cout}
                onChange={(e) => setMaintForm({ ...maintForm, cout: e.target.value })}
                placeholder={tr("admin.equipment.montant")}
                className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">{tr("admin.equipment.prestataireExterneOptionnel")}</label>
            <input
              type="text"
              value={maintForm.prestataire}
              onChange={(e) => setMaintForm({ ...maintForm, prestataire: e.target.value })}
              placeholder={tr("admin.equipment.exSavSonyAtelier")}
              className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              {tr("admin.equipment.descriptionPanneOuBesoin")} <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={maintForm.description_panne}
              onChange={(e) => setMaintForm({ ...maintForm, description_panne: e.target.value })}
              placeholder={tr("admin.equipment.detaillezDysfonctionnementConstateOu")}
              className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMaintModalOpen(false)}
              className="btn btn-secondary text-xs"
            >
              {tr("admin.equipment.annuler")}
            </button>
            <button type="submit" className="btn btn-primary text-xs">
              {tr("admin.equipment.enregistrerSignalement")}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
