// Module materiel_et_logistique de l'API Django (/api/materiel_et_logistique/…).
import { api, ApiError, fetchAll } from "./client";
import type { Paginated } from "./types";

export type EquipementEtat = "disponible" | "reserve" | "en_mission" | "en_maintenance" | "hors_service";
export type ReservationStatut = "demandee" | "validee" | "en_cours" | "retournee" | "annulee" | "refusee";
export type MaintenanceStatut = "signale" | "en_cours" | "termine" | "annule";
export type MaintenanceType = "preventive" | "curative" | "upgrade" | "inspection";
export type TransfertStatut = "demande" | "en_transit" | "recu" | "annule";

export interface CategorieEquipement {
  id_categorie: string;
  nom: string;
  description?: string;
  icone?: string;
  couleur?: string;
  ordre?: number;
  est_active?: boolean;
  nb_equipements?: number;
}

export interface EquipementImageItem {
  id_image: string;
  image: string;
  image_url: string;
  legende?: string;
  date_creation: string;
}

export interface ApiEquipement {
  id_equipement: string;
  nom: string;
  reference: string;
  description?: string;
  categorie: string | null;
  categorie_nom: string | null;
  site: string | null;
  site_nom: string | null;
  marque?: string;
  modele?: string;
  etat: EquipementEtat;
  numero_serie?: string;
  photo?: string | null;
  photo_url?: string | null;
  images?: EquipementImageItem[];
  valeur_achat?: string | number | null;
  date_acquisition?: string | null;
  prochaine_maintenance?: string | null;
  prochaine_maintenance_jours?: number | null;
  date_derniere_maintenance?: string | null;
  reservations_en_cours?: number;
  notes?: string;
  date_creation?: string;
  date_modification?: string;
}

export interface ApiReservation {
  id_reservation: string;
  equipement: string;
  equipement_nom: string;
  equipement_reference: string;
  demandeur: string;
  demandeur_nom?: string;
  mission?: string | null;
  mission_reference?: string | null;
  date_debut: string;
  date_fin: string;
  date_sortie_reelle?: string | null;
  date_retour_reelle?: string | null;
  statut: ReservationStatut;
  motif?: string;
  motif_refus?: string;
  valide_par?: string | null;
  valide_par_nom?: string | null;
  date_validation?: string | null;
  est_en_retard?: boolean;
  date_creation?: string;
}

export interface ApiMaintenance {
  id_maintenance: string;
  equipement: string;
  equipement_nom?: string;
  type_maintenance: MaintenanceType;
  statut: MaintenanceStatut;
  description_panne: string;
  actions_effectuees?: string;
  cout?: string | number | null;
  prestataire?: string;
  signale_par?: string;
  signale_par_nom?: string;
  traite_par?: string | null;
  traite_par_nom?: string | null;
  date_signalement?: string;
  date_debut_traitement?: string | null;
  date_fin_traitement?: string | null;
}

export interface ApiTransfert {
  id_transfert: string;
  equipement: string;
  equipement_nom?: string;
  site_origine?: string | null;
  site_origine_nom?: string | null;
  site_destination?: string | null;
  site_destination_nom?: string | null;
  demandeur?: string;
  demandeur_nom?: string;
  statut: TransfertStatut;
  motif?: string;
  date_demande?: string;
}

export interface EquipementHistory {
  reservations: ApiReservation[];
  maintenances: ApiMaintenance[];
  transferts: ApiTransfert[];
}

/** Toutes les pages d'une liste ; un refus d'accès (403/404) donne une liste vide, toute autre erreur remonte à l'écran. */
async function listAll<T>(url: string, params: Record<string, unknown> = {}): Promise<T[]> {
  try {
    return await fetchAll<T>(url, params);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 403 || e.status === 404)) return [];
    throw e;
  }
}

export const materielApi = {
  // --- ÉQUIPEMENTS ---
  equipements: async (params?: { page?: number; search?: string; etat?: string; statut?: string; site?: string; categorie?: string }) => {
    try {
      const { data } = await api.get<Paginated<ApiEquipement>>("/materiel_et_logistique/equipements", {
        params: {
          page: params?.page || 1,
          search: params?.search || undefined,
          site: params?.site || undefined,
          categorie: params?.categorie || undefined,
          etat: params?.etat || params?.statut || undefined,
        },
      });
      return data;
    } catch {
      return null;
    }
  },

  /** Tout le parc : l'API pagine par 20, on suit toutes les pages (compteurs, filtres et tableaux de bord exacts). */
  all: (params?: { site?: string; search?: string; categorie?: string; etat?: string }) =>
    listAll<ApiEquipement>("/materiel_et_logistique/equipements", {
      site: params?.site || undefined,
      search: params?.search || undefined,
      categorie: params?.categorie || undefined,
      etat: params?.etat || undefined,
    }),

  disponibles: async (params?: { site?: string; categorie?: string }) => {
    try {
      const { data } = await api.get<ApiEquipement[]>("/materiel_et_logistique/equipements/disponibles/", {
        params: {
          site: params?.site || undefined,
          categorie: params?.categorie || undefined,
        },
      });
      return data;
    } catch {
      return [];
    }
  },

  equipement: async (id: string) => {
    const { data } = await api.get<ApiEquipement>(`/materiel_et_logistique/equipements/${id}`);
    return data;
  },

  createEquipement: async (payload: Partial<ApiEquipement> | FormData) => {
    const { data } = await api.post<ApiEquipement>("/materiel_et_logistique/equipements/", payload);
    return data;
  },

  updateEquipement: async (id: string, payload: Partial<ApiEquipement> | FormData) => {
    const { data } = await api.patch<ApiEquipement>(`/materiel_et_logistique/equipements/${id}/`, payload);
    return data;
  },

  deleteEquipement: async (id: string) => {
    await api.delete(`/materiel_et_logistique/equipements/${id}/`);
    return true;
  },

  uploadImages: async (id: string, payload: FormData) => {
    const { data } = await api.post<ApiEquipement>(`/materiel_et_logistique/equipements/${id}/images/`, payload);
    return data;
  },

  deleteImage: async (id: string, imageId: string) => {
    const { data } = await api.delete<ApiEquipement>(`/materiel_et_logistique/equipements/${id}/images/${imageId}/`);
    return data;
  },

  setMainImage: async (id: string, imageId: string) => {
    const { data } = await api.post<ApiEquipement>(`/materiel_et_logistique/equipements/${id}/set-main-image/${imageId}/`);
    return data;
  },

  markMaintenance: async (id: string) => {
    const { data } = await api.post<ApiEquipement>(`/materiel_et_logistique/equipements/${id}/mark-maintenance/`);
    return data;
  },

  markAvailable: async (id: string) => {
    const { data } = await api.post<ApiEquipement>(`/materiel_et_logistique/equipements/${id}/mark-available/`);
    return data;
  },

  history: async (id: string) => {
    const { data } = await api.get<EquipementHistory>(`/materiel_et_logistique/equipements/${id}/history/`);
    return data;
  },

  // --- CATÉGORIES ---
  categories: () => listAll<CategorieEquipement>("/materiel_et_logistique/categories"),

  createCategory: async (payload: { nom: string; description?: string; icone?: string; couleur?: string; ordre?: number }) => {
    const { data } = await api.post<CategorieEquipement>("/materiel_et_logistique/categories/", payload);
    return data;
  },

  // --- RÉSERVATIONS ---
  reservations: async (params?: { page?: number; statut?: string; equipement?: string; mission?: string; search?: string }) => {
    try {
      const { data } = await api.get<Paginated<ApiReservation>>("/materiel_et_logistique/reservations", {
        params: {
          page: params?.page || 1,
          statut: params?.statut || undefined,
          equipement: params?.equipement || undefined,
          mission: params?.mission || undefined,
          search: params?.search || undefined,
        },
      });
      return data;
    } catch {
      return null;
    }
  },

  /** Toutes les réservations (filtrées côté interface : un compteur ne doit pas dépendre de la 1re page). */
  allReservations: () => listAll<ApiReservation>("/materiel_et_logistique/reservations"),

  myReservations: async () => {
    try {
      const { data } = await api.get<ApiReservation[]>("/materiel_et_logistique/reservations/my-reservations/");
      return data;
    } catch {
      return [];
    }
  },

  createReservation: async (payload: {
    equipement: string;
    mission?: string | null;
    date_debut: string;
    date_fin: string;
    motif?: string;
  }) => {
    const { data } = await api.post<ApiReservation>("/materiel_et_logistique/reservations/", payload);
    return data;
  },

  approveReservation: async (id: string) => {
    const { data } = await api.post<ApiReservation>(`/materiel_et_logistique/reservations/${id}/approve/`);
    return data;
  },

  rejectReservation: async (id: string, motif?: string) => {
    const { data } = await api.post<ApiReservation>(`/materiel_et_logistique/reservations/${id}/reject/`, { motif });
    return data;
  },

  checkOutReservation: async (id: string) => {
    const { data } = await api.post<ApiReservation>(`/materiel_et_logistique/reservations/${id}/check-out/`);
    return data;
  },

  checkInReservation: async (id: string) => {
    const { data } = await api.post<ApiReservation>(`/materiel_et_logistique/reservations/${id}/check-in/`);
    return data;
  },

  cancelReservation: async (id: string) => {
    const { data } = await api.post<ApiReservation>(`/materiel_et_logistique/reservations/${id}/cancel/`);
    return data;
  },

  // --- MAINTENANCES ---
  maintenances: async (params?: { page?: number; statut?: string; equipement?: string; type_maintenance?: string }) => {
    try {
      const { data } = await api.get<Paginated<ApiMaintenance>>("/materiel_et_logistique/maintenances", {
        params: {
          page: params?.page || 1,
          statut: params?.statut || undefined,
          equipement: params?.equipement || undefined,
          type_maintenance: params?.type_maintenance || undefined,
        },
      });
      return data;
    } catch {
      return null;
    }
  },

  /** Toutes les maintenances. */
  allMaintenances: () => listAll<ApiMaintenance>("/materiel_et_logistique/maintenances"),

  createMaintenance: async (payload: {
    equipement: string;
    type_maintenance: MaintenanceType;
    description_panne: string;
    cout?: number | string | null;
    prestataire?: string;
  }) => {
    const { data } = await api.post<ApiMaintenance>("/materiel_et_logistique/maintenances/", payload);
    return data;
  },

  startMaintenance: async (id: string) => {
    const { data } = await api.post<ApiMaintenance>(`/materiel_et_logistique/maintenances/${id}/start/`);
    return data;
  },

  completeMaintenance: async (id: string) => {
    const { data } = await api.post<ApiMaintenance>(`/materiel_et_logistique/maintenances/${id}/complete/`);
    return data;
  },

  // --- TRANSFERTS ---
  transferts: async (params?: { page?: number; statut?: string }) => {
    try {
      const { data } = await api.get<Paginated<ApiTransfert>>("/materiel_et_logistique/transferts", {
        params: {
          page: params?.page || 1,
          statut: params?.statut || undefined,
        },
      });
      return data;
    } catch {
      return null;
    }
  },
};
