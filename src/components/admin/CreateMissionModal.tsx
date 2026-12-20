"use client";
import { tr } from "@/lib/i18n-core";
import { useState, useId, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crosshair,
  FileText,
  Filter,
  Layers,
  Loader2,
  MapPin,
  MapPinned,
  Package,
  Plus,
  Search,
  Sparkles,
  UserCheck,
} from "lucide-react";
import Modal from "./Modal";
import TeamPicker, { type TeamDraftMember } from "@/components/missions/TeamPicker";
import SearchableSelect from "./SearchableSelect";
import FormStepper, { type StepItem } from "@/components/FormStepper";
import { getErrorMessage } from "@/lib/api/client";
import type { MissionInput } from "@/lib/api/projects";
import type { ApiEquipement } from "@/lib/api/materiel";
import { fmtDateTime } from "@/lib/publications";
import { PRESTATIONS } from "@/lib/missions";
import {
  useAvailableEquipements,
  useClients,
  useCreateMission,
  useDepartements,
  useDirectory,
  useEquipementCategories,
  useEquipements,
  useSites,
  useAllProjects,
  useMe,
} from "@/lib/queries";
import { canAny } from "@/lib/permissions";

const LocationPickerMap = dynamic(() => import("./LocationPickerMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-56 w-full animate-pulse items-center justify-center rounded-xl border border-line bg-paper text-xs text-soft">
      {tr("admin.createMission.chargementCarteInteractive")}
    </div>
  ),
});

const STEPS: StepItem[] = [
  { id: 1, get label() { return tr("admin.createMission.cadrage"); }, get description() { return tr("admin.createMission.identiteOrganisation"); } },
  { id: 2, label: "Planning & Carte", get description() { return tr("admin.createMission.datesGeolocalisation"); } },
  { id: 3, get label() { return tr("admin.createMission.materiel"); }, get description() { return tr("admin.createMission.attributionEquipements"); } },
  { id: 4, get label() { return tr("admin.createMission.consignes"); }, get description() { return tr("admin.createMission.briefingValidation"); } },
];

const PRESET_ZONES = [
  { name: "Douala - Akwa", lat: "4.0511", lng: "9.7085" },
  { name: "Douala - Bonapriso", lat: "4.0180", lng: "9.6930" },
  { name: "Yaoundé - Bastos", lat: "3.8820", lng: "11.5170" },
  { name: "Yaoundé - Centre", lat: "3.8480", lng: "11.5021" },
  { name: "Bafoussam", lat: "5.4778", lng: "10.4176" },
  { name: "Kribi", lat: "2.9372", lng: "9.9100" },
];

const labelCls = "mb-1 block text-[13px] font-semibold text-ink";
// const inputCls = "w-full rounded-lg border border-line  bg-paper px-3 py-2 text-sm text-ink placeholder:text-soft focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";
const inputCls = "field";

export default function CreateMissionModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const sitesQ = useSites();
  const deptsQ = useDepartements();
  const usersQ = useDirectory();
  const equipementsQ = useEquipements();
  const categoriesQ = useEquipementCategories();
  const createMission = useCreateMission();
  const projectsQ = useAllProjects();
  const { data: me } = useMe();
  // L'API ouvre la liste des clients à clients.view et à qui crée / modifie des missions.
  const canPickClient = canAny(me, ["clients.view", "missions.create", "missions.edit"]);
  const clientsQ = useClients(open && canPickClient);

  const [step, setStep] = useState(1);
  const [projetId, setProjetId] = useState("");
  const [clientId, setClientId] = useState("");
  const [error, setError] = useState("");

  // Étape 1 : Cadrage
  const [titre, setTitre] = useState("");
  const [reference, setReference] = useState("");
  const [typePrestation, setTypePrestation] = useState<MissionInput["type_prestation"]>("photo");
  const [siteId, setSiteId] = useState("");
  const [deptId, setDeptId] = useState("");
  const [responsableId, setResponsableId] = useState("");
  const [equipe, setEquipe] = useState<TeamDraftMember[]>([]);

  // Étape 2 : Planning & Carte
  const [dateDebut, setDateDebut] = useState("");
  const [dateFin, setDateFin] = useState("");
  const [dateDepart, setDateDepart] = useState("");
  const [adresse, setAdresse] = useState("");
  const [indicationsAcces, setIndicationsAcces] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [showMap, setShowMap] = useState(true);

  // Étape 3 : Matériel
  const [selectedEquipementIds, setSelectedEquipementIds] = useState<string[]>([]);
  const [equipementSearch, setEquipementSearch] = useState("");
  const [equipementCatFilter, setEquipementCatFilter] = useState("");
  const [filterSiteEquipement, setFilterSiteEquipement] = useState(true);
  const [onlyAvailableEquipement, setOnlyAvailableEquipement] = useState(true);
  const [notesMateriel, setNotesMateriel] = useState("");

  // Étape 4 : Consignes & Livrables
  const [consignes, setConsignes] = useState("");
  const [livrables, setLivrables] = useState("");

  const formId = useId();

  // Filtrage départements selon site sélectionné
  const filteredDepts = useMemo(
    () => (deptsQ.data ?? []).filter((d) => !siteId || d.site === siteId),
    [deptsQ.data, siteId]
  );
  const selectedSite = useMemo(
    () => (sitesQ.data ?? []).find((s) => s.id_site === siteId),
    [sitesQ.data, siteId]
  );
  const selectedDept = useMemo(
    () => (deptsQ.data ?? []).find((d) => d.id_departement === deptId),
    [deptsQ.data, deptId]
  );
  const selectedResp = useMemo(
    () => (usersQ.data ?? []).find((u) => u.id_utilisateur === responsableId),
    [usersQ.data, responsableId]
  );
  const selectedProjet = useMemo(
    () => (projectsQ.data ?? []).find((p) => p.id_projet === projetId),
    [projectsQ.data, projetId]
  );

  // Filtrage équipements disponibles
  const allEquipements: ApiEquipement[] = equipementsQ.data ?? [];
  const filteredEquipements = useMemo(() => {
    return allEquipements.filter((e) => {
      // Filtrer par site si l'option est active et un site est sélectionné
      if (filterSiteEquipement && siteId && e.site && e.site !== siteId) return false;
      // Filtrer par catégorie
      if (equipementCatFilter && e.categorie !== equipementCatFilter) return false;
      // Ne garder que le matériel disponible si l'option est cochée
      if (onlyAvailableEquipement && e.etat !== "disponible") return false;

      // Filtrer par texte
      if (equipementSearch.trim()) {
        const q = equipementSearch.toLowerCase();
        const mNom = e.nom?.toLowerCase().includes(q);
        const mRef = e.reference?.toLowerCase().includes(q);
        const mMarque = e.marque?.toLowerCase().includes(q);
        if (!mNom && !mRef && !mMarque) return false;
      }
      return true;
    });
  }, [allEquipements, filterSiteEquipement, siteId, equipementCatFilter, equipementSearch]);

  const selectedEquipementsList = useMemo(
    () => allEquipements.filter((e) => selectedEquipementIds.includes(e.id_equipement)),
    [allEquipements, selectedEquipementIds]
  );

  // Options pour les menus déroulants avec recherche intégrée
  const prestationOptions = useMemo(
    () =>
      Object.entries(PRESTATIONS).map(([key, label]) => ({
        value: key,
        label,
      })),
    []
  );

  const siteOptions = useMemo(
    () =>
      (sitesQ.data ?? []).map((s) => ({
        value: s.id_site,
        label: s.nom,
        sublabel: s.adresse || undefined,
        badge: s.est_siege ? tr("admin.createMission.siege") : s.type_site || undefined,
      })),
    [sitesQ.data]
  );

  const deptOptions = useMemo(
    () =>
      filteredDepts.map((d) => ({
        value: d.id_departement,
        label: d.nom,
        sublabel: d.description || undefined,
      })),
    [filteredDepts]
  );

  const responsableOptions = useMemo(
    () =>
      (usersQ.data ?? []).map((u) => ({
        value: u.id_utilisateur,
        label: `${u.prenom} ${u.nom}`.trim(),
        sublabel: [u.fonction, u.email].filter(Boolean).join(" · "),
        badge: u.roles?.[0]?.designation || undefined,
      })),
    [usersQ.data]
  );

  const projetOptions = useMemo(
    () => [
      { value: "", label: tr("admin.createMission.aucunProjetSpecifiqueMission") },
      ...(projectsQ.data ?? []).map((p) => ({
        value: p.id_projet,
        label: p.nom,
        badge:
          p.statut === "en_cours"
            ? tr("admin.createMission.cours")
            : p.statut === "planifie"
            ? tr("admin.createMission.planifie")
            : p.statut || undefined,
      })),
    ],
    [projectsQ.data]
  );

  const equipementCatOptions = useMemo(
    () => [
      { value: "", label: tr("admin.createMission.toutesCategories") },
      ...(categoriesQ.data ?? []).map((c) => ({
        value: c.id_categorie,
        label: c.nom,
      })),
    ],
    [categoriesQ.data]
  );

  const equipementsMultiOptions = useMemo(
    () =>
      allEquipements.map((e) => ({
        value: e.id_equipement,
        label: e.nom,
        sublabel: [e.marque, e.reference].filter(Boolean).join(" — "),
        icon: e.photo_url ? (
          <img src={e.photo_url} alt="" className="size-5 rounded object-cover" />
        ) : undefined,
        badge: e.etat === "disponible" ? tr("admin.createMission.disponible") : e.etat,
        badgeColor:
          e.etat === "disponible"
            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
            : "bg-red-50 text-red-700 border border-red-200",
        disabled: e.etat !== "disponible",
      })),
    [allEquipements]
  );

  const resetForm = () => {
    setStep(1);
    setTitre("");
    setReference("");
    setTypePrestation("photo");
    setSiteId("");
    setDeptId("");
    setResponsableId("");
    setEquipe([]);
    setProjetId("");
    setClientId("");
    setDateDebut("");
    setDateFin("");
    setDateDepart("");
    setAdresse("");
    setIndicationsAcces("");
    setLatitude("");
    setLongitude("");
    setSelectedEquipementIds([]);
    setNotesMateriel("");
    setConsignes("");
    setLivrables("");
    setError("");
  };

  const handleToggleEquipement = (id: string) => {
    const eq = allEquipements.find((e) => e.id_equipement === id);
    if (!eq) return;
    if (eq.etat !== "disponible") {
      const etatLabel = eq.etat === "en_mission" ? tr("admin.createMission.mission") : eq.etat === "en_maintenance" ? tr("admin.createMission.maintenance") : eq.etat === "reserve" ? tr("admin.createMission.dejaReserve") : "indisponible";
      setError(tr("admin.createMission.materielEstNePeut", { nom: eq.nom, reference: eq.reference, etatLabel }));
      return;
    }
    setError("");
    setSelectedEquipementIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleLocateMe = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setError(tr("admin.createMission.geolocalisationNEstPas"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
      },
      () => {
        setError(tr("admin.createMission.impossibleObtenirPositionGps"));
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleUseSiteCoords = () => {
    if (selectedSite?.localisation?.latitude && selectedSite?.localisation?.longitude) {
      setLatitude(selectedSite.localisation.latitude);
      setLongitude(selectedSite.localisation.longitude);
    } else {
      const sName = selectedSite?.nom?.toLowerCase() ?? "";
      if (sName.includes("yaound")) {
        setLatitude("3.8820");
        setLongitude("11.5170");
      } else {
        setLatitude("4.0511");
        setLongitude("9.7085");
      }
    }
  };

  const numLat = latitude ? Number(latitude) : null;
  const numLng = longitude ? Number(longitude) : null;
  const hasValidGps = numLat !== null && numLng !== null && !isNaN(numLat) && !isNaN(numLng);

  // Validation par étape
  const validateStep1 = () => {
    setError("");
    if (!titre.trim()) {
      setError(tr("admin.createMission.intituleMissionEstObligatoire"));
      return false;
    }
    if (!siteId) {
      setError(tr("admin.createMission.veuillezSelectionnerSiteIntervention"));
      return false;
    }
    if (!deptId) {
      setError(tr("admin.createMission.veuillezSelectionnerDepartementCharge"));
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    setError("");
    if (!dateDebut || !dateFin) {
      setError(tr("admin.createMission.datesDebutFinCouverture"));
      return false;
    }
    const dDebut = new Date(dateDebut);
    const dFin = new Date(dateFin);
    if (dDebut >= dFin) {
      setError(tr("admin.createMission.dateFinDoitEtre"));
      return false;
    }
    if (dateDepart) {
      const dDep = new Date(dateDepart);
      if (dDep > dDebut) {
        setError(tr("admin.createMission.heureDepartDoitPreceder"));
        return false;
      }
    }
    if (!adresse.trim()) {
      setError(tr("admin.createMission.adresseInterventionEstObligatoire"));
      return false;
    }
    if ((latitude && !longitude) || (!latitude && longitude)) {
      setError(tr("admin.createMission.veuillezRenseignerFoisLatitude"));
      return false;
    }
    return true;
  };

  const nextStep = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setError("");
    setStep((s) => Math.min(s + 1, 4));
  };

  const prevStep = () => {
    setError("");
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleStepClick = (target: number) => {
    if (target < step) {
      setError("");
      setStep(target);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 4) {
      nextStep();
      return;
    }
    setError("");

    if (!validateStep1() || !validateStep2()) return;

    const payload: MissionInput = {
      titre: titre.trim(),
      reference: reference.trim() || undefined,
      type_prestation: typePrestation,
      site: siteId,
      departement: deptId,
      responsable: responsableId || undefined,
      adresse: adresse.trim(),
      indications_acces: indicationsAcces.trim() || undefined,
      latitude: latitude.trim() || null,
      longitude: longitude.trim() || null,
      date_debut: new Date(dateDebut).toISOString(),
      date_fin: new Date(dateFin).toISOString(),
      date_depart: dateDepart ? new Date(dateDepart).toISOString() : null,
      equipements_ids: selectedEquipementIds.length > 0 ? selectedEquipementIds : undefined,
      equipe: equipe.filter((m) => m.utilisateur !== responsableId).length
        ? equipe.filter((m) => m.utilisateur !== responsableId)
        : undefined,
      materiel_reserve: notesMateriel.trim() || undefined,
      consignes: consignes.trim() || undefined,
      livrables_attendus: livrables.trim() || undefined,
      statut: "a_venir",
      projet: projetId || null,
      client: clientId || undefined,
    };

    try {
      await createMission.mutateAsync(payload);
      resetForm();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tr("admin.createMission.creerNouvelleMission")}
      subtitle={tr("admin.createMission.cadrageOperationnelGeolocalisationDotation")}
      icon={<MapPinned size={20} />}
      size="xl"
    >
      <div className="space-y-4">
        {/* Stepper de progression */}
        <FormStepper
          steps={STEPS}
          currentStep={step}
          onStepClick={handleStepClick}
          className="border-b border-line pb-3"
        />

        {error && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* ═══════════════════════════════════════════════════════
              ÉTAPE 1 : Cadrage & Organisation
             ═══════════════════════════════════════════════════════ */}
          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor={`${formId}-titre`} className={labelCls}>
                  {tr("admin.createMission.intituleMission")} <span className="text-urgent">*</span>
                </label>
                <input
                  id={`${formId}-titre`}
                  type="text"
                  required
                  placeholder={tr("admin.createMission.exCouverturePhotoInauguration")}
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor={`${formId}-ref`} className={labelCls}>
                  {tr("admin.createMission.referenceMission")}
                </label>
                <input
                  id={`${formId}-ref`}
                  type="text"
                  placeholder={tr("admin.createMission.optionnelGenereAutomatiquementSi")}
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <SearchableSelect
                  id={`${formId}-prestation`}
                  label={tr("admin.createMission.typePrestation")}
                  required
                  options={prestationOptions}
                  value={typePrestation}
                  onChange={(val) => setTypePrestation(val as MissionInput["type_prestation"])}
                  placeholder={tr("admin.createMission.selectionnerPrestation")}
                  searchPlaceholder={tr("admin.createMission.rechercherPhotoVideoDrone")}
                  clearable={false}
                />
              </div>

              <div>
                <SearchableSelect
                  id={`${formId}-site`}
                  label={tr("admin.createMission.siteZoneIntervention")}
                  required
                  options={siteOptions}
                  value={siteId}
                  onChange={(val) => {
                    setSiteId(val);
                    setDeptId("");
                  }}
                  placeholder={tr("admin.createMission.selectionnerSite")}
                  searchPlaceholder={tr("admin.createMission.rechercherAgenceSite")}
                />
              </div>

              <div>
                <SearchableSelect
                  id={`${formId}-dept`}
                  label={tr("admin.createMission.departementCharge")}
                  required
                  disabled={!siteId}
                  options={deptOptions}
                  value={deptId}
                  onChange={(val) => setDeptId(val)}
                  placeholder={siteId ? tr("admin.createMission.selectionnerDepartement") : tr("admin.createMission.choisissezAbordSite")}
                  searchPlaceholder={tr("admin.createMission.rechercherPoleOuDepartement")}
                  hint={!siteId ? tr("admin.createMission.veuillezAbordSelectionnerSite") : undefined}
                />
              </div>

              <div className="sm:col-span-2">
                <SearchableSelect
                  id={`${formId}-responsable`}
                  label={tr("admin.createMission.responsableMission")}
                  options={responsableOptions}
                  value={responsableId}
                  onChange={(val) => setResponsableId(val)}
                  placeholder={tr("admin.createMission.selectionnerCollaborateur")}
                  searchPlaceholder={tr("admin.createMission.rechercherNomPrenomFonction")}
                />
              </div>

              <div className="sm:col-span-2">
                <TeamPicker
                  id={`${formId}-equipe`}
                  people={responsableOptions}
                  value={equipe}
                  onChange={setEquipe}
                  excludeIds={responsableId ? [responsableId] : []}
                />
              </div>

              <div className="sm:col-span-2">
                <SearchableSelect
                  id={`${formId}-projet`}
                  label={tr("admin.createMission.projetRattacheOptionnel")}
                  options={projetOptions}
                  value={projetId}
                  onChange={(val) => setProjetId(val)}
                  placeholder={tr("admin.createMission.selectionnerProjet")}
                  searchPlaceholder={tr("admin.createMission.rechercherProjetEntreprise")}
                  hint={tr("admin.createMission.rattacheMissionTerrainProjet")}
                />
              </div>

              {canPickClient && (
                <div className="sm:col-span-2">
                  <SearchableSelect
                    id={`${formId}-client`}
                    label={tr("admin.createMission.clientOptionnel")}
                    options={(clientsQ.data ?? []).map((c) => ({ value: c.id_client, label: c.nom }))}
                    value={clientId}
                    onChange={(val) => setClientId(val ?? "")}
                    placeholder={clientsQ.isPending ? tr("admin.createMission.chargementClients") : tr("admin.createMission.selectionnerClient")}
                    searchPlaceholder={tr("admin.createMission.rechercherClient")}
                    emptyMessage={tr("admin.createMission.aucunClientCreezDans")}
                    hint={tr("admin.createMission.sesAvisMissionLui")}
                  />
                </div>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════
              ÉTAPE 2 : Planning & Localisation
             ═══════════════════════════════════════════════════════ */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${formId}-debut`} className={labelCls}>
                    {tr("admin.createMission.debutCouverture")} <span className="text-urgent">*</span>
                  </label>
                  <input
                    id={`${formId}-debut`}
                    type="datetime-local"
                    required
                    value={dateDebut}
                    onChange={(e) => setDateDebut(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label htmlFor={`${formId}-fin`} className={labelCls}>
                    {tr("admin.createMission.finPrevueIntervention")} <span className="text-urgent">*</span>
                  </label>
                  <input
                    id={`${formId}-fin`}
                    type="datetime-local"
                    required
                    value={dateFin}
                    onChange={(e) => setDateFin(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`${formId}-depart`} className={labelCls}>
                    {tr("admin.createMission.heureDepartEquipeOptionnel")}
                  </label>
                  <input
                    id={`${formId}-depart`}
                    type="datetime-local"
                    value={dateDepart}
                    onChange={(e) => setDateDepart(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`${formId}-adresse`} className={labelCls}>
                    {tr("admin.createMission.adressePreciseIntervention")} <span className="text-urgent">*</span>
                  </label>
                  <textarea
                    id={`${formId}-adresse`}
                    rows={2}
                    required
                    placeholder={tr("admin.createMission.exRuePaixAkwa")}
                    value={adresse}
                    onChange={(e) => setAdresse(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`${formId}-acces`} className={labelCls}>
                    {tr("admin.createMission.indicationsAccesParking")}
                  </label>
                  <input
                    id={`${formId}-acces`}
                    type="text"
                    placeholder={tr("admin.createMission.exParkingVisiteursSecurise")}
                    value={indicationsAcces}
                    onChange={(e) => setIndicationsAcces(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Localisation GPS & Carte */}
              <div className="rounded-xl border border-line bg-paper/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="grid size-7 place-items-center rounded-lg bg-accent/15 text-accent-dark">
                      <MapPinned size={16} />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{tr("admin.createMission.localisationGpsCarteInteractive")}</h3>
                      <p className="text-xs text-soft">
                        {tr("admin.createMission.positionneMissionCarteInteractive")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleLocateMe}
                      title={tr("admin.createMission.utiliserMaPositionGps")}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:bg-sand transition-colors"
                    >
                      <Crosshair size={13} className="text-accent-dark" /> {tr("admin.createMission.maPosition")}
                    </button>
                    {siteId && (
                      <button
                        type="button"
                        onClick={handleUseSiteCoords}
                        title={tr("admin.createMission.centrerSiteSelectionne")}
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:bg-sand transition-colors"
                      >
                        <Building2 size={13} className="text-accent-dark" /> {tr("admin.createMission.coordonneesSite")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowMap(!showMap)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-medium text-soft hover:bg-sand transition-colors"
                    >
                      {showMap ? tr("admin.createMission.masquerCarte") : tr("admin.createMission.afficherCarte")}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`${formId}-lat`} className="mb-1 block text-xs font-medium text-soft">
                      {tr("admin.createMission.latitude")}
                    </label>
                    <input
                      id={`${formId}-lat`}
                      type="text"
                      placeholder="ex. 4.051100"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label htmlFor={`${formId}-lng`} className="mb-1 block text-xs font-medium text-soft">
                      {tr("admin.createMission.longitude")}
                    </label>
                    <input
                      id={`${formId}-lng`}
                      type="text"
                      placeholder="ex. 9.708500"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>

                {/* Presets rapides */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-soft font-medium">{tr("admin.createMission.villesZones")}</span>
                  {PRESET_ZONES.map((z) => (
                    <button
                      key={z.name}
                      type="button"
                      onClick={() => {
                        setLatitude(z.lat);
                        setLongitude(z.lng);
                      }}
                      className="rounded-full bg-sand hover:bg-line px-2.5 py-0.5 text-[11px] font-medium text-ink transition-colors"
                    >
                      {z.name}
                    </button>
                  ))}
                  {hasValidGps && (
                    <button
                      type="button"
                      onClick={() => {
                        setLatitude("");
                        setLongitude("");
                      }}
                      className="rounded-full px-2 py-0.5 text-[11px] text-urgent hover:underline ml-auto"
                    >
                      {tr("admin.createMission.effacer")}
                    </button>
                  )}
                </div>

                {showMap && (
                  <div className="pt-1">
                    <LocationPickerMap
                      lat={numLat}
                      lng={numLng}
                      onChange={(nLat, nLng) => {
                        setLatitude(nLat.toFixed(6));
                        setLongitude(nLng.toFixed(6));
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════
              ÉTAPE 3 : Attribution du matériel (Connecté à l'API)
             ═══════════════════════════════════════════════════════ */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
                <div>
                  <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                    <Package size={16} className="text-accent-dark" />
                    {tr("admin.createMission.attributionEquipementsParc")}
                  </h3>
                  <p className="text-xs text-soft">
                    {tr("admin.createMission.selectionnezMaterielRequisMission")}
                  </p>
                </div>

                {selectedEquipementIds.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent-dark ring-1 ring-accent/30 shrink-0">
                    <CheckCircle2 size={13} /> {tr(selectedEquipementIds.length > 1 ? "admin.createMission.itemsSelected" : "admin.createMission.itemSelected", { count: selectedEquipementIds.length })}
                  </span>
                )}
              </div>

              {/* Filtres de matériel */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
                  <input
                    type="text"
                    placeholder={tr("admin.createMission.rechercherCameraDroneMicro")}
                    value={equipementSearch}
                    onChange={(e) => setEquipementSearch(e.target.value)}
                    className="w-full rounded-lg border border-line bg-paper pl-9 pr-3 py-1.5 text-xs text-ink placeholder:text-soft focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="w-full sm:w-56 shrink-0">
                  <SearchableSelect
                    options={equipementCatOptions}
                    value={equipementCatFilter}
                    onChange={(val) => setEquipementCatFilter(val)}
                    placeholder={tr("admin.createMission.toutesCategories")}
                    searchPlaceholder={tr("admin.createMission.filtrerCategorie")}
                    clearable
                  />
                </div>

                {siteId && (
                  <label className="flex items-center gap-1.5 text-xs text-soft cursor-pointer whitespace-nowrap pl-1">
                    <input
                      type="checkbox"
                      checked={filterSiteEquipement}
                      onChange={(e) => setFilterSiteEquipement(e.target.checked)}
                      className="rounded border-line text-accent focus:ring-accent"
                    />
                    <span>{tr("admin.createMission.siteActuel")}{selectedSite?.nom ?? tr("admin.createMission.selectionne")})</span>
                  </label>
                )}

                <label className="flex items-center gap-1.5 text-xs text-soft cursor-pointer whitespace-nowrap pl-1">
                  <input
                    type="checkbox"
                    checked={onlyAvailableEquipement}
                    onChange={(e) => setOnlyAvailableEquipement(e.target.checked)}
                    className="rounded border-line text-accent focus:ring-accent"
                  />
                  <span>{tr("admin.createMission.disponiblesUniquement")}</span>
                </label>
              </div>

              {/* Sélection rapide par liste déroulante avec recherche */}
              <div className="rounded-2xl border border-accent/30 bg-accent/5 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
                    <Sparkles size={14} className="text-accent-dark" />
                    {tr("admin.createMission.selectionRapideMaterielRecherche")}
                  </label>
                  <span className="text-[11px] text-soft">
                    {tr(allEquipements.length > 1 ? "admin.createMission.itemsListed" : "admin.createMission.itemListed", { count: allEquipements.length })}
                  </span>
                </div>
                <SearchableSelect
                  multiple
                  options={equipementsMultiOptions}
                  value={selectedEquipementIds}
                  onChange={setSelectedEquipementIds}
                  placeholder={tr("admin.createMission.rechercherCocherPlusieursEquipements")}
                  searchPlaceholder={tr("admin.createMission.tapezMarqueReferenceMot")}
                  emptyMessage={tr("admin.createMission.aucunEquipementCorrespondantTrouve")}
                />
              </div>

              {/* Liste sélectionnable des équipements */}
              <div className="max-h-60 overflow-y-auto rounded-xl border border-line divide-y divide-line bg-paper/40">
                {equipementsQ.isLoading ? (
                  <div className="flex items-center justify-center p-8 text-xs text-soft gap-2">
                    <Loader2 size={16} className="animate-spin text-accent" /> {tr("admin.createMission.chargementParcMateriel")}
                  </div>
                ) : filteredEquipements.length === 0 ? (
                  <div className="p-8 text-center text-xs text-soft">
                    {tr("admin.createMission.aucunEquipementNeCorrespond")}
                  </div>
                ) : (
                  filteredEquipements.map((eq) => {
                    const isSelected = selectedEquipementIds.includes(eq.id_equipement);
                    const isDispo = eq.etat === "disponible";

                    return (
                      <div
                        key={eq.id_equipement}
                        onClick={() => handleToggleEquipement(eq.id_equipement)}
                        className={`flex items-center justify-between gap-3 p-3 transition-colors ${
                          !isDispo
                            ? "opacity-60 cursor-not-allowed bg-stone-50 border-l-4 border-l-stone-300"
                            : isSelected
                            ? "bg-accent/10 border-l-4 border-l-accent cursor-pointer"
                            : "hover:bg-sand/60 cursor-pointer"
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={!isDispo}
                            onChange={() => {}} // géré par le clic du parent
                            className="mt-0.5 rounded border-line text-accent focus:ring-accent size-4 cursor-pointer disabled:cursor-not-allowed"
                          />
                          {eq.photo_url ? (
                            <img
                              src={eq.photo_url}
                              alt=""
                              className="size-9 rounded-lg object-cover border border-line shrink-0"
                            />
                          ) : (
                            <div className="size-9 rounded-lg bg-paper border border-line flex items-center justify-center text-stone-400 shrink-0">
                              <Camera size={15} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink truncate">{eq.nom}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-soft">
                              <span className="font-mono bg-sand px-1.5 py-0.5 rounded text-[11px] font-medium text-ink">
                                {eq.reference}
                              </span>
                              {eq.categorie_nom && <span>· {eq.categorie_nom}</span>}
                              {eq.site_nom && <span>· {eq.site_nom}</span>}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                              isDispo
                                ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                                : eq.etat === "en_mission"
                                ? "bg-amber-50 text-amber-800 ring-amber-200"
                                : eq.etat === "en_maintenance"
                                ? "bg-rose-50 text-rose-800 ring-rose-200"
                                : "bg-stone-100 text-stone-700 ring-stone-300"
                            }`}
                          >
                            {isDispo ? tr("admin.createMission.disponible") : eq.etat === "en_mission" ? tr("admin.createMission.mission2") : eq.etat === "en_maintenance" ? tr("admin.createMission.maintenance2") : eq.etat === "reserve" ? tr("admin.createMission.reserve") : eq.etat}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Matériel sélectionné et notes complémentaires */}
              {selectedEquipementsList.length > 0 && (
                <div className="rounded-xl border border-accent/30 bg-accent/5 p-3 space-y-1.5">
                  <p className="text-xs font-semibold text-accent-dark">
                    {tr("admin.createMission.equipementsQuiSerontReserves")}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedEquipementsList.map((eq) => (
                      <span
                        key={eq.id_equipement}
                        className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-ink shadow-xs border border-line"
                      >
                        {eq.nom}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleEquipement(eq.id_equipement);
                          }}
                          className="hover:text-urgent ml-0.5"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor={`${formId}-notes-mat`} className={labelCls}>
                  {tr("admin.createMission.notesComplementairesMaterielOptionnel")}
                </label>
                <input
                  id={`${formId}-notes-mat`}
                  type="text"
                  placeholder={tr("admin.createMission.exPrevoir3Cartes")}
                  value={notesMateriel}
                  onChange={(e) => setNotesMateriel(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════
              ÉTAPE 4 : Consignes, Livrables & Récapitulatif
             ═══════════════════════════════════════════════════════ */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${formId}-consignes`} className={labelCls}>
                    {tr("admin.createMission.consignesTechniquesBriefing")}
                  </label>
                  <textarea
                    id={`${formId}-consignes`}
                    rows={3}
                    placeholder={tr("admin.createMission.briefingAnglesAttendusDress")}
                    value={consignes}
                    onChange={(e) => setConsignes(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label htmlFor={`${formId}-livrables`} className={labelCls}>
                    {tr("admin.createMission.livrablesAttendusDelais")}
                  </label>
                  <textarea
                    id={`${formId}-livrables`}
                    rows={3}
                    placeholder={tr("admin.createMission.selection50PhotosEditees")}
                    value={livrables}
                    onChange={(e) => setLivrables(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Fiche récapitulative de validation */}
              <div className="rounded-xl border border-line bg-paper p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-soft flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-emerald-600" />
                  {tr("admin.createMission.recapitulatifMissionCreer")}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-line/60 bg-white p-2.5 space-y-1">
                    <p className="text-soft">{tr("admin.createMission.missionPrestation")}</p>
                    <p className="font-semibold text-ink text-sm">{titre}</p>
                    <p className="text-soft">
                      {tr("admin.createMission.type")} <span className="font-medium text-ink">{PRESTATIONS[typePrestation]}</span>
                      {reference ? tr("admin.createMission.ref", { reference }) : tr("admin.createMission.refAuto")}
                    </p>
                  </div>

                  <div className="rounded-lg border border-line/60 bg-white p-2.5 space-y-1">
                    <p className="text-soft">{tr("admin.createMission.organisationEquipe")}</p>
                    <p className="font-semibold text-ink">
                      {selectedSite?.nom ?? "—"} ({selectedDept?.nom ?? "—"})
                    </p>
                    <p className="text-soft">
                      {tr("admin.createMission.responsable")} <span className="font-medium text-ink">{selectedResp ? `${selectedResp.prenom} ${selectedResp.nom}` : tr("admin.createMission.nonAssigne")}</span>
                    </p>
                    {selectedProjet && (
                      <p className="text-soft">
                        {tr("admin.createMission.projet")} <span className="font-medium text-indigo-700">{selectedProjet.nom}</span>
                      </p>
                    )}
                  </div>

                  <div className="rounded-lg border border-line/60 bg-white p-2.5 space-y-1">
                    <p className="text-soft">{tr("admin.createMission.planningAdresse")}</p>
                    <p className="font-semibold text-ink">
                      {dateDebut ? fmtDateTime(new Date(dateDebut).toISOString()) : "—"}
                    </p>
                    <p className="text-soft truncate" title={adresse}>{adresse}</p>
                    {hasValidGps && (
                      <p className="text-emerald-700 font-medium">
                        {tr("admin.createMission.gps")} {Number(latitude).toFixed(4)}, {Number(longitude).toFixed(4)}
                      </p>
                    )}
                  </div>

                  <div className="rounded-lg border border-line/60 bg-white p-2.5 space-y-1">
                    <p className="text-soft">{tr("admin.createMission.materielReserve")}{selectedEquipementIds.length})</p>
                    {selectedEquipementsList.length === 0 ? (
                      <p className="text-soft italic">{tr("admin.createMission.aucunEquipementSpecifiqueSelectionne")}</p>
                    ) : (
                      <p className="font-medium text-ink line-clamp-2">
                        {selectedEquipementsList.map((e) => e.nom).join(", ")}
                      </p>
                    )}
                    {notesMateriel && <p className="text-soft text-[11px] truncate">{tr("admin.createMission.note")} {notesMateriel}</p>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════
              BARRE DE NAVIGATION DU WIZARD (Responsive mobile-friendly)
             ═══════════════════════════════════════════════════════ */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-line/70 pt-4 mt-6">
            <div>
              {step > 1 ? (
                <button
                  type="button"
                  onClick={prevStep}
                  disabled={createMission.isPending}
                  className="btn-ghost !w-full sm:!w-auto"
                >
                  {tr("admin.createMission.precedent")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-ghost !w-full sm:!w-auto"
                >
                  {tr("admin.createMission.annuler")}
                </button>
              )}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <span className="text-xs text-soft">
                {tr("admin.createMission.etape")} {step} {tr("admin.createMission.sur")} {STEPS.length}
              </span>

              {step < 4 ? (
                <button
                  key={`mission-btn-next-${step}`}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    nextStep();
                  }}
                  className="btn !w-auto min-w-[120px]"
                >
                  {tr("admin.createMission.suivant")}
                </button>
              ) : (
                <button
                  key="mission-btn-submit"
                  type="submit"
                  disabled={createMission.isPending}
                  className="btn !w-auto min-w-[150px]"
                >
                  {createMission.isPending ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> {tr("admin.createMission.enregistrement")}
                    </>
                  ) : (
                    <>
                      <Check size={16} /> {tr("admin.createMission.creerMission")}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
}
