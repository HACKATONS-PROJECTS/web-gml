// Module matériel et logistique de l'API Django : /api/materiel_et_logistique/…
// Source : matériel_et_logistique/models.py, serializers.py, views.py (backend en lecture seule).
// Les chemins n'ont pas de « / » final : le proxy Next l'ajoute.
import { api, cleanParams, fetchAll } from "./client";
import type { Paginated } from "./types";

const BASE = "/materiel_et_logistique";

// ───────────────────────── Énumérations ─────────────────────────
export type EquipementEtat = "disponible" | "reserve" | "en_mission" | "en_maintenance" | "hors_service";
export type ReservationStatut = "demandee" | "validee" | "en_cours" | "retournee" | "annulee" | "refusee";
export type MaintenanceStatut = "signale" | "en_cours" | "termine" | "annule";
export type MaintenanceType = "preventive" | "curative" | "upgrade" | "inspection";
export type TransfertStatut = "demande" | "en_transit" | "recu" | "annule";
export type ChecklistType = "depart" | "retour";
export type ChecklistEtatGeneral = "excellent" | "bon" | "acceptable" | "endommage";
export type InventoryFormat = "pdf" | "excel" | "csv";

/** Décimaux Django : sérialisés en chaîne ("125000.00"). */
export type Decimal = string;

// ───────────────────────── Catégories ─────────────────────────
export type Categorie = {
  id_categorie: string;
  nom: string;
  description: string;
  icone: string;
  /** Hex « #rrggbb » (défaut #3498db). */
  couleur: string;
  ordre: number;
  est_active: boolean;
  nb_equipements: number;
};
export type CategorieInput = {
  nom: string;
  description?: string;
  icone?: string;
  couleur?: string;
  ordre?: number;
  est_active?: boolean;
};
export type CategorieFilters = { est_active?: boolean; search?: string; ordering?: string };

// ───────────────────────── Équipements ─────────────────────────
export type EquipementImage = {
  id_image: string;
  image: string;
  image_url: string | null;
  legende: string;
  date_creation: string;
};

/** Élément de liste (EquipementListSerializer). */
export type EquipementListItem = {
  id_equipement: string;
  nom: string;
  reference: string;
  description: string;
  categorie: string | null;
  categorie_nom: string | null;
  site: string | null;
  site_nom: string | null;
  marque: string;
  modele: string;
  etat: EquipementEtat;
  photo_url: string | null;
  images: EquipementImage[];
  /** Date ISO (aaaa-mm-jj) ou null. */
  prochaine_maintenance: string | null;
  /** Jours restants avant la prochaine maintenance (négatif = dépassée). */
  prochaine_maintenance_jours: number | null;
  /** Nombre de réservations validées ou en cours. */
  reservations_en_cours: number;
  date_modification: string;
};

/** Détail (EquipementDetailSerializer). */
export type Equipement = Omit<EquipementListItem, "reservations_en_cours"> & {
  numero_serie: string;
  photo: string | null;
  notes: string;
  date_acquisition: string | null;
  valeur_achat: Decimal | null;
  date_derniere_maintenance: string | null;
  date_creation: string;
};

/** Création / modification (EquipementCreateUpdateSerializer). `reference` vide → générée « EQ-aamm-XXXXXX ». */
export type EquipementInput = {
  nom: string;
  reference?: string;
  description?: string;
  numero_serie?: string;
  marque?: string;
  modele?: string;
  categorie?: string | null;
  site?: string | null;
  etat?: EquipementEtat;
  notes?: string;
  date_acquisition?: string | null;
  valeur_achat?: number | string | null;
  date_derniere_maintenance?: string | null;
  prochaine_maintenance?: string | null;
  /** Fichier image ≤ 5 Mo (envoi multipart automatique) ; null = supprimer la photo. */
  photo?: File | null;
};

export type EquipementFilters = {
  etat?: EquipementEtat | "";
  categorie?: string;
  site?: string;
  marque?: string;
  search?: string;
  /** nom | -nom | etat | -etat | date_modification | -date_modification */
  ordering?: string;
  page?: number;
};

export type EquipementHistory = {
  /** 20 dernières de chaque type. */
  reservations: Reservation[];
  maintenances: Maintenance[];
  transferts: Transfert[];
};

export type InventoryReportFilters = {
  output_format?: InventoryFormat;
  site?: string;
  categorie?: string;
  etat?: EquipementEtat | "";
  marque?: string;
};

// ───────────────────────── Réservations ─────────────────────────
/** Élément de liste (ReservationListSerializer). */
export type Reservation = {
  id_reservation: string;
  equipement: string;
  equipement_nom: string;
  equipement_reference: string;
  demandeur: string | null;
  demandeur_nom: string | null;
  mission: string | null;
  mission_reference: string | null;
  date_debut: string;
  date_fin: string;
  date_sortie_reelle: string | null;
  date_retour_reelle: string | null;
  statut: ReservationStatut;
  motif: string;
  valide_par: string | null;
  valide_par_nom: string | null;
  /** Vrai si validée/en cours et date_fin dépassée. */
  est_en_retard: boolean;
  date_creation: string;
};
/** Détail (ReservationDetailSerializer). */
export type ReservationDetail = Reservation & {
  motif_refus: string;
  date_validation: string | null;
  checklists: Checklist[];
  date_modification: string;
};
export type ReservationInput = {
  equipement: string;
  mission?: string | null;
  /** ISO 8601 (datetime), dans le futur. */
  date_debut: string;
  /** ISO 8601, postérieure à date_debut. */
  date_fin: string;
  motif?: string;
};
export type ReservationFilters = {
  statut?: ReservationStatut | "";
  equipement?: string;
  demandeur?: string;
  mission?: string;
  search?: string;
  ordering?: string;
  page?: number;
};

// ───────────────────────── Checklists ─────────────────────────
export type Checklist = {
  id_checklist: string;
  reservation: string;
  type_checklist: ChecklistType;
  etat_general: ChecklistEtatGeneral;
  accessoires_rendus: boolean;
  remarques: string;
  /** URLs de photos (JSON). */
  photos: string[];
  realise_par: string | null;
  realise_par_nom: string | null;
  date_checklist: string;
};
/** Une seule checklist par (réservation, type). */
export type ChecklistInput = {
  reservation: string;
  type_checklist: ChecklistType;
  etat_general?: ChecklistEtatGeneral;
  accessoires_rendus?: boolean;
  remarques?: string;
  photos?: string[];
};

// ───────────────────────── Transferts ─────────────────────────
export type Transfert = {
  id_transfert: string;
  equipement: string;
  equipement_nom: string;
  site_origine: string | null;
  site_origine_nom: string | null;
  site_destination: string | null;
  site_destination_nom: string | null;
  demandeur: string | null;
  demandeur_nom: string | null;
  statut: TransfertStatut;
  motif: string;
  valide_par: string | null;
  valide_par_nom: string | null;
  date_demande: string;
  date_transit: string | null;
  date_reception: string | null;
};
/** site_origine doit être le site actuel de l'équipement, et différent de site_destination. */
export type TransfertInput = {
  equipement: string;
  site_origine: string;
  site_destination: string;
  motif?: string;
};
export type TransfertFilters = {
  statut?: TransfertStatut | "";
  equipement?: string;
  site_origine?: string;
  site_destination?: string;
  ordering?: string;
  page?: number;
};

// ───────────────────────── Maintenances ─────────────────────────
export type Maintenance = {
  id_maintenance: string;
  equipement: string;
  equipement_nom: string;
  type_maintenance: MaintenanceType;
  statut: MaintenanceStatut;
  description_panne: string;
  actions_effectuees: string;
  cout: Decimal | null;
  prestataire: string;
  signale_par: string | null;
  signale_par_nom: string | null;
  traite_par: string | null;
  traite_par_nom: string | null;
  date_signalement: string;
  date_debut_traitement: string | null;
  date_fin_traitement: string | null;
};
export type MaintenanceInput = {
  equipement: string;
  type_maintenance: MaintenanceType;
  description_panne?: string;
  actions_effectuees?: string;
  cout?: number | string | null;
  prestataire?: string;
};
/** PATCH : pour les statuts, préférer start/complete (ils mettent à jour l'équipement). */
export type MaintenanceUpdate = Partial<Omit<MaintenanceInput, "equipement">> & { statut?: MaintenanceStatut };
export type MaintenanceFilters = {
  statut?: MaintenanceStatut | "";
  type_maintenance?: MaintenanceType | "";
  equipement?: string;
  search?: string;
  ordering?: string;
  page?: number;
};

// ───────────────────────── Helpers ─────────────────────────
/** Envoie en multipart si un fichier est présent, sinon en JSON. `null` → "" (le backend le convertit en None). */
function toBody(input: Partial<EquipementInput>): Partial<EquipementInput> | FormData {
  if (!(input.photo instanceof File) && input.photo !== null) return input;
  const fd = new FormData();
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined) continue;
    if (v instanceof File) fd.append(k, v);
    else fd.append(k, v === null ? "" : String(v));
  }
  return fd;
}

function qs(params: Record<string, unknown> | undefined) {
  const p = cleanParams(params);
  if (!p) return "";
  const s = new URLSearchParams(Object.entries(p).map(([k, v]) => [k, String(v)])).toString();
  return s ? `?${s}` : "";
}

// ───────────────────────── API ─────────────────────────
export const materielApi = {
  // Catégories — list/retrieve: equipment.view ; create/update/delete: equipment.manage
  categories: {
    list: async (f?: CategorieFilters & { page?: number }) =>
      (await api.get<Paginated<Categorie>>(`${BASE}/categories`, { params: cleanParams(f) })).data,
    all: (f?: CategorieFilters) => fetchAll<Categorie>(`${BASE}/categories`, cleanParams(f)),
    get: async (id: string) => (await api.get<Categorie>(`${BASE}/categories/${id}`)).data,
    create: async (v: CategorieInput) => (await api.post<Categorie>(`${BASE}/categories`, v)).data,
    update: async (id: string, v: Partial<CategorieInput>) => (await api.patch<Categorie>(`${BASE}/categories/${id}`, v)).data,
    remove: async (id: string) => { await api.delete(`${BASE}/categories/${id}`); },
  },

  // Équipements — view: equipment.view ; écriture et mark-*: equipment.manage
  equipements: {
    list: async (f?: EquipementFilters) =>
      (await api.get<Paginated<EquipementListItem>>(`${BASE}/equipements`, { params: cleanParams(f) })).data,
    all: (f?: Omit<EquipementFilters, "page">) => fetchAll<EquipementListItem>(`${BASE}/equipements`, cleanParams(f)),
    get: async (id: string) => (await api.get<Equipement>(`${BASE}/equipements/${id}`)).data,
    /** Réponse = champs du serializer d'écriture (pas de *_nom) : recharger le détail si besoin. */
    create: async (v: EquipementInput) => (await api.post<Equipement>(`${BASE}/equipements`, toBody(v))).data,
    update: async (id: string, v: Partial<EquipementInput>) =>
      (await api.patch<Equipement>(`${BASE}/equipements/${id}`, toBody(v))).data,
    remove: async (id: string) => { await api.delete(`${BASE}/equipements/${id}`); },
    /** Non paginé. Filtré par l'API sur etat=disponible (et sites de l'utilisateur). */
    disponibles: async () => (await api.get<EquipementListItem[]>(`${BASE}/equipements/disponibles`)).data,
    history: async (id: string) => (await api.get<EquipementHistory>(`${BASE}/equipements/${id}/history`)).data,
    /** Ajoute une ou plusieurs images à la galerie (champ multipart « images »). */
    uploadImages: async (id: string, files: File[]) => {
      const fd = new FormData();
      files.forEach((f) => fd.append("images", f));
      return (await api.post<Equipement>(`${BASE}/equipements/${id}/images`, fd)).data;
    },
    removeImage: async (id: string, imageId: string) => (await api.delete<Equipement>(`${BASE}/equipements/${id}/images/${imageId}`)).data,
    setMainImage: async (id: string, imageId: string) => (await api.post<Equipement>(`${BASE}/equipements/${id}/set-main-image/${imageId}`)).data,
    markMaintenance: async (id: string) => (await api.post<Equipement>(`${BASE}/equipements/${id}/mark-maintenance`)).data,
    markAvailable: async (id: string) => (await api.post<Equipement>(`${BASE}/equipements/${id}/mark-available`)).data,
    /** URL relative (via le proxy) du rapport d'inventaire : à utiliser dans <a href download>. */
    inventoryReportUrl: (f?: InventoryReportFilters) =>
      `/api/proxy${BASE}/equipements/inventory-report${qs({ output_format: "pdf", ...f })}`,
    /** Télécharge le rapport en Blob (permet d'afficher une erreur propre) et renvoie aussi le nom de fichier. */
    downloadInventoryReport: async (f?: InventoryReportFilters) => {
      const res = await api.get<Blob>(`${BASE}/equipements/inventory-report`, {
        params: cleanParams({ output_format: "pdf", ...f }),
        responseType: "blob",
      });
      const cd = String(res.headers["content-disposition"] ?? "");
      const filename = /filename="?([^";]+)"?/i.exec(cd)?.[1] ?? `inventaire.${f?.output_format === "excel" ? "xlsx" : (f?.output_format ?? "pdf")}`;
      return { blob: res.data, filename };
    },
  },

  // Réservations — list/detail/my: equipment.view ; create/cancel: equipment.reserve ;
  // approve/reject/check-out/check-in: equipment.validate_reservation. Annulation : seul le demandeur (ou superuser).
  reservations: {
    list: async (f?: ReservationFilters) =>
      (await api.get<Paginated<Reservation>>(`${BASE}/reservations`, { params: cleanParams(f) })).data,
    get: async (id: string) => (await api.get<ReservationDetail>(`${BASE}/reservations/${id}`)).data,
    create: async (v: ReservationInput) => (await api.post<ReservationInput & { id_reservation: string }>(`${BASE}/reservations`, v)).data,
    /** Non paginé. */
    mine: async () => (await api.get<Reservation[]>(`${BASE}/reservations/my-reservations`)).data,
    approve: async (id: string) => (await api.post<ReservationDetail>(`${BASE}/reservations/${id}/approve`)).data,
    reject: async (id: string, motif = "") => (await api.post<ReservationDetail>(`${BASE}/reservations/${id}/reject`, { motif })).data,
    checkOut: async (id: string) => (await api.post<ReservationDetail>(`${BASE}/reservations/${id}/check-out`)).data,
    checkIn: async (id: string) => (await api.post<ReservationDetail>(`${BASE}/reservations/${id}/check-in`)).data,
    cancel: async (id: string) => (await api.post<ReservationDetail>(`${BASE}/reservations/${id}/cancel`)).data,
  },

  // Checklists — list: equipment.view ; create: equipment.validate_reservation
  checklists: {
    list: async (reservation: string) =>
      fetchAll<Checklist>(`${BASE}/checklists`, { reservation }),
    create: async (v: ChecklistInput) => (await api.post<Checklist>(`${BASE}/checklists`, v)).data,
    /** equipment.validate_reservation */
    remove: async (id: string) => { await api.delete(`${BASE}/checklists/${id}`); },
  },

  // Transferts — list/create: equipment.transfers ; transit/receive: equipment.validate_reservation
  transferts: {
    list: async (f?: TransfertFilters) =>
      (await api.get<Paginated<Transfert>>(`${BASE}/transferts`, { params: cleanParams(f) })).data,
    get: async (id: string) => (await api.get<Transfert>(`${BASE}/transferts/${id}`)).data,
    create: async (v: TransfertInput) => (await api.post<Transfert>(`${BASE}/transferts`, v)).data,
    transit: async (id: string) => (await api.post<Transfert>(`${BASE}/transferts/${id}/transit`)).data,
    /** Déplace l'équipement vers site_destination. */
    receive: async (id: string) => (await api.post<Transfert>(`${BASE}/transferts/${id}/receive`)).data,
    /** Suppression définitive (equipment.transfers) — seul moyen d'abandonner une demande. */
    remove: async (id: string) => { await api.delete(`${BASE}/transferts/${id}`); },
  },

  // Maintenances — list: equipment.view ; tout le reste: equipment.manage
  maintenances: {
    list: async (f?: MaintenanceFilters) =>
      (await api.get<Paginated<Maintenance>>(`${BASE}/maintenances`, { params: cleanParams(f) })).data,
    get: async (id: string) => (await api.get<Maintenance>(`${BASE}/maintenances/${id}`)).data,
    create: async (v: MaintenanceInput) => (await api.post<Maintenance>(`${BASE}/maintenances`, v)).data,
    update: async (id: string, v: MaintenanceUpdate) => (await api.patch<Maintenance>(`${BASE}/maintenances/${id}`, v)).data,
    /** signale → en_cours ; équipement → en_maintenance. */
    start: async (id: string) => (await api.post<Maintenance>(`${BASE}/maintenances/${id}/start`)).data,
    /** en_cours → termine ; équipement → disponible (s'il était en_maintenance). */
    complete: async (id: string) => (await api.post<Maintenance>(`${BASE}/maintenances/${id}/complete`)).data,
    /** Suppression définitive (equipment.manage). Ne modifie pas l'état de l'équipement. */
    remove: async (id: string) => { await api.delete(`${BASE}/maintenances/${id}`); },
  },
};
