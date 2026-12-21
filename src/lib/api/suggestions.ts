import { api, ApiError, fetchAll } from "./client";

/** Toutes les pages ; un refus d'accès (403/404) donne une liste vide, toute autre erreur remonte. */
async function listAll<T>(url: string): Promise<T[]> {
  try {
    return await fetchAll<T>(url);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 403 || e.status === 404)) return [];
    throw e;
  }
}

export type SuggestionStatut = "nouvelle" | "en_etude" | "acceptee" | "refusee" | "realisee";

export interface SuggestionCategory {
  id_categorie: string;
  nom: string;
  description: string;
  icone: string;
  couleur: string;
  est_active: boolean;
}

export interface SuggestionItem {
  id_suggestion: string;
  titre: string;
  description: string;
  categorie: string | null;
  categorie_nom?: string;
  auteur: string | null;
  auteur_nom: string;
  nom_auteur?: string;
  est_anonyme: boolean;
  statut: SuggestionStatut;
  reponse_direction?: string;
  date_creation: string;
  nb_votes: number;
  mon_vote?: "up" | "down" | null;
}

export interface SuggestionDetail extends SuggestionItem {
  site?: string | null;
  site_nom?: string | null;
  departement?: string | null;
  departement_nom?: string | null;
  valide_par_nom?: string | null;
  date_traitement?: string | null;
  reponse_direction?: string;
  commentaires: {
    id_commentaire: string;
    auteur_nom: string;
    contenu: string;
    date_creation: string;
  }[];
}

export interface SuggestionInput {
  titre: string;
  description: string;
  categorie?: string | null;
  departement?: string | null;
  site?: string | null;
  est_anonyme?: boolean;
}

export const suggestionBoxApi = {
  categories: (): Promise<SuggestionCategory[]> => listAll<SuggestionCategory>("/suggestions/categories/"),

  all: (): Promise<SuggestionItem[]> => listAll<SuggestionItem>("/suggestions/suggestions/"),

  mine: (): Promise<SuggestionItem[]> => listAll<SuggestionItem>("/suggestions/suggestions/my-suggestions/"),

  detail: async (id: string): Promise<SuggestionDetail> => {
    const { data } = await api.get<SuggestionDetail>(`/suggestions/suggestions/${id}/`);
    return data;
  },

  create: async (input: SuggestionInput): Promise<SuggestionDetail> => {
    const { data } = await api.post<SuggestionDetail>("/suggestions/suggestions/", input);
    return data;
  },

  vote: async (id: string, typeVote: "up" | "down" = "up"): Promise<{ nb_votes: number }> => {
    const { data } = await api.post<{ nb_votes: number }>(`/suggestions/suggestions/${id}/vote/`, { type_vote: typeVote });
    return data;
  },

  process: async (id: string, statut: SuggestionStatut, reponse: string): Promise<SuggestionDetail> => {
    const { data } = await api.post<SuggestionDetail>(`/suggestions/suggestions/${id}/process/`, {
      statut,
      reponse_direction: reponse,
    });
    return data;
  },
};

export const suggestionsApi = suggestionBoxApi;
