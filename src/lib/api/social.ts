// Module social (Publications) de l'API Django (/api/social/publications/…).
import { api, fetchAll } from "./client";
import type { Paginated } from "./types";

export type PublicationType =
  | "note_service"
  | "annonce_rh"
  | "communication_projet"
  | "message_institutionnel"
  | "actualite"
  | "evenement";

export type PublicationPriorite = "info" | "important" | "urgent";
export type PublicationStatut = "brouillon" | "publiee" | "archivee";

export interface PublicationItem {
  id_publication: string;
  titre: string;
  resume: string;
  type_publication: PublicationType;
  priorite: PublicationPriorite;
  statut: PublicationStatut;
  auteur: string | null;
  auteur_nom: string | null;
  auteur_photo?: string | null;
  date_publication: string | null;
  est_epinglee: boolean;
  nb_vues: number;
  confirmation_lecture_requise: boolean;
  pieces_jointes?: PublicationAttachment[];
  pieces_jointes_count: number;
  commentaires_count: number;
  sites_noms: string[];
  departements_noms: string[];
  nb_likes: number;
  liked_by_user?: boolean;
  lecture_info?: LectureInfo | null;
}

export interface LectureInfo {
  lue: boolean;
  confirmee: boolean;
  date_lecture?: string;
  date_confirmation?: string | null;
}

export interface PublicationReader {
  id_lecture: string;
  utilisateur: string;
  utilisateur_nom: string;
  utilisateur_photo?: string | null;
  date_lecture: string;
  confirmee: boolean;
  date_confirmation: string | null;
}

export interface PublicationVersion {
  id_version: string;
  numero_version: number;
  titre: string;
  resume: string;
  modifie_par_nom: string | null;
  date_modification: string;
  commentaire_modification: string;
}

export interface PublicationComment {
  id_commentaire: string;
  auteur: string;
  auteur_nom: string;
  auteur_photo?: string | null;
  contenu: string;
  date_creation: string;
  reponses: PublicationComment[];
}

export interface PublicationAttachment {
  id_piece: number | string;
  nom_original: string;
  type_fichier: string;
  taille_lisible: string;
  url_fichier: string | null;
}

export interface PublicationDetail extends PublicationItem {
  contenu: string;
  date_creation: string;
  date_modification: string;
  sites: string[];
  departements: string[];
  utilisateurs_cibles: string[];
  utilisateurs_cibles_noms: string[];
  pieces_jointes: PublicationAttachment[];
  commentaires: PublicationComment[];
  versions: PublicationVersion[];
  statistiques_lecture: {
    total_cibles: number;
    total_lectures: number;
    total_confirmees: number;
    pourcentage_lecture: number;
    pourcentage_confirmation: number;
  };
}

export type PublicationFilters = {
  type?: PublicationType | "";
  priorite?: PublicationPriorite | "";
  statut?: PublicationStatut;
  search?: string;
  page?: number;
};

export type PublicationInput = {
  titre: string;
  resume: string;
  contenu: string;
  type_publication: PublicationType;
  priorite: PublicationPriorite;
  statut: "brouillon" | "publiee";
  sites: string[];
  departements: string[];
  confirmation_lecture_requise: boolean;
  est_epinglee: boolean;
};

/** Appels qui remontent leurs erreurs (affichées par QueryBoundary ou les formulaires). */
export const publicationsApi = {
  list: async (f: PublicationFilters) =>
    (
      await api.get<Paginated<PublicationItem>>("/social/publications", {
        params: {
          page: f.page || 1,
          statut: f.statut || "publiee",
          type_publication: f.type || undefined,
          priorite: f.priorite || undefined,
          search: f.search || undefined,
        },
      })
    ).data,
  /** Toutes les publications correspondant aux filtres (le fil filtre « non lues » et compte sur l'ensemble, pas sur une page). */
  all: (f: PublicationFilters) =>
    fetchAll<PublicationItem>("/social/publications", {
      statut: f.statut || "publiee",
      type_publication: f.type || undefined,
      priorite: f.priorite || undefined,
      search: f.search || undefined,
    }),
  detail: async (id: string) => (await api.get<PublicationDetail>(`/social/publications/${id}`)).data,
  create: async (input: PublicationInput) => (await api.post<{ id_publication: string }>("/social/publications", input)).data,
  update: async (id: string, input: Partial<PublicationInput>) =>
    (await api.patch<{ id_publication: string }>(`/social/publications/${id}`, input)).data,
  remove: async (id: string) => (await api.delete(`/social/publications/${id}`)).data,
  pin: async (id: string) => (await api.post<PublicationDetail>(`/social/publications/${id}/pin`)).data,
  unpin: async (id: string) => (await api.post<PublicationDetail>(`/social/publications/${id}/unpin`)).data,
  publish: async (id: string) => (await api.post<PublicationDetail>(`/social/publications/${id}/publish`)).data,
  readers: async (id: string) => (await api.get<PublicationReader[]>(`/social/publications/${id}/readers`)).data,
  markRead: async (id: string) => (await api.post(`/social/publications/${id}/mark-read`)).data,
  confirmRead: async (id: string) => (await api.post(`/social/publications/${id}/confirm-read`)).data,
  toggleLike: async (id: string) => (await api.post<{ liked: boolean; nb_likes: number }>(`/social/publications/${id}/like`)).data,
  comment: async (publication: string, contenu: string, parent?: string) =>
    (await api.post("/social/commentaires", { publication, contenu, parent })).data,
  deleteComment: async (id: string) => (await api.delete(`/social/commentaires/${id}`)).data,
  uploadAttachment: async (publicationId: string, file: File, typeFichier?: string) => {
    const fd = new FormData();
    fd.append("publication", publicationId);
    fd.append("fichier", file);
    fd.append("nom_original", file.name);
    if (typeFichier) {
      fd.append("type_fichier", typeFichier);
    } else if (file.type.startsWith("image/")) {
      fd.append("type_fichier", "image");
    } else if (file.type.startsWith("video/")) {
      fd.append("type_fichier", "video");
    } else if (file.type.startsWith("audio/")) {
      fd.append("type_fichier", "audio");
    } else {
      fd.append("type_fichier", "document");
    }
    return (await api.post<PublicationAttachment>("/social/pieces-jointes", fd, { timeout: 180_000 })).data;
  },
};

export const socialApi = {
  publications: async (params?: { page?: number; statut?: string; search?: string }) => {
    try {
      const { data } = await api.get<Paginated<PublicationItem>>("/social/publications", {
        params: {
          page: params?.page || 1,
          statut: params?.statut || "publiee",
          search: params?.search || undefined,
        },
      });
      return data;
    } catch {
      return null;
    }
  },
  publication: async (id: string) => {
    try {
      const { data } = await api.get<PublicationDetail>(`/social/publications/${id}`);
      return data;
    } catch {
      return null;
    }
  },
};
