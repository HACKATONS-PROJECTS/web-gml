// Module documents (GED) de l'API Django (/api/documents/documents/…).
import { api } from "./client";
import type { Paginated } from "./types";

export interface ApiCategorieDoc {
  id_categorie: string;
  nom: string;
  description: string;
  couleur: string;
}

export interface ApiDocumentItem {
  id_document: string;
  titre: string;
  reference: string;
  description: string;
  categorie: string | null;
  categorie_nom: string | null;
  site: string | null;
  site_nom: string | null;
  departement: string | null;
  departement_nom: string | null;
  type_fichier: string;
  taille: number;
  taille_lisible: string;
  statut: string;
  auteur_nom: string | null;
  date_creation: string;
  url_fichier?: string | null;
}

export const documentsApi = {
  categories: async () => {
    try {
      const { data } = await api.get<Paginated<ApiCategorieDoc>>("/documents/categories");
      return data.results;
    } catch {
      return [];
    }
  },
  documents: async (params?: { page?: number; categorie?: string; search?: string }) => {
    try {
      const { data } = await api.get<Paginated<ApiDocumentItem>>("/documents/documents", {
        params: {
          page: params?.page || 1,
          categorie: params?.categorie || undefined,
          search: params?.search || undefined,
        },
      });
      return data;
    } catch {
      return null;
    }
  },
  document: async (id: string) => {
    try {
      const { data } = await api.get<ApiDocumentItem>(`/documents/documents/${id}`);
      return data;
    } catch {
      return null;
    }
  },
};

// ── GED : appels qui remontent leurs erreurs (affichées par QueryBoundary ou les formulaires) ──
export type DocStatut = "brouillon" | "a_valider" | "valide" | "archive" | "rejete" | "en_revision";
export type DocNiveau = "public" | "interne" | "confidentiel" | "restreint";

export interface DocListItem {
  id_document: string;
  titre: string;
  reference: string;
  description: string;
  categorie: string | null;
  categorie_nom: string | null;
  site_nom: string | null;
  departement: string | null;
  departement_nom: string | null;
  type_fichier: string;
  taille_lisible: string;
  statut: DocStatut;
  niveau_habilitation: DocNiveau;
  auteur_nom: string | null;
  version_courante: number;
  nb_vues: number;
  nb_telechargements: number;
  nb_commentaires: number;
  date_creation: string;
  date_modification: string;
}

export interface DocVersion {
  id_version: string;
  numero_version: number;
  url_fichier: string | null;
  nom_original: string;
  modifie_par_nom: string | null;
  commentaire: string;
  date_creation: string;
}

export interface DocHistoryEntry {
  id_historique: string;
  action: string;
  utilisateur_nom: string | null;
  commentaire: string;
  date_action: string;
}

export interface DocComment {
  id_commentaire: string;
  auteur_nom: string;
  contenu: string;
  est_resolu: boolean;
  date_creation: string;
}

export interface DocDetail extends DocListItem {
  url_fichier: string | null;
  nom_original: string;
  projet_nom: string | null;
  mission_reference: string | null;
  valide_par_nom: string | null;
  date_validation: string | null;
  motif_rejet: string;
  est_telechargeable: boolean;
  versions: DocVersion[];
  historique: DocHistoryEntry[];
  commentaires: DocComment[];
  peut_modifier: boolean;
  peut_valider: boolean;
  peut_telecharger: boolean;
}

export interface DocCategory {
  id_categorie: string;
  nom: string;
  couleur: string;
  nb_documents: number;
}

export type DocFilters = { categorie?: string; departement?: string; statut?: string; search?: string; page?: number };

export type DocUpload = {
  fichier: File;
  titre: string;
  description: string;
  categorie: string;
  site: string;
  departement: string;
  niveau_habilitation: DocNiveau;
};

// Le viewset Documents n'accepte que multipart / form : les actions passent en FormData.
const form = (fields: Record<string, string | Blob | undefined>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== "") f.append(k, v);
  return f;
};

export const gedApi = {
  categories: async () => (await api.get<Paginated<DocCategory>>("/documents/categories")).data.results,
  list: async (f: DocFilters) =>
    (
      await api.get<Paginated<DocListItem>>("/documents/documents", {
        params: {
          page: f.page || 1,
          categorie: f.categorie || undefined,
          departement: f.departement || undefined,
          statut: f.statut || undefined,
          search: f.search || undefined,
        },
      })
    ).data,
  detail: async (id: string) => (await api.get<DocDetail>(`/documents/documents/${id}`)).data,
  // En multipart, DRF lit un booléen absent comme « false » : est_telechargeable doit être envoyé explicitement.
  upload: async (d: DocUpload) =>
    (
      await api.post<{ id_document: string }>(
        "/documents/documents",
        form({
          fichier: d.fichier,
          titre: d.titre,
          description: d.description,
          categorie: d.categorie,
          site: d.site,
          departement: d.departement,
          niveau_habilitation: d.niveau_habilitation,
          est_telechargeable: "true",
        }),
      )
    ).data,
  newVersion: async (id: string, fichier: File, commentaire: string) =>
    (await api.patch(`/documents/documents/${id}`, form({ fichier, commentaire_version: commentaire }))).data,
  submit: async (id: string) => (await api.post(`/documents/documents/${id}/submit`, form({}))).data,
  validate: async (id: string) => (await api.post(`/documents/documents/${id}/validate`, form({}))).data,
  reject: async (id: string, motif: string) => (await api.post(`/documents/documents/${id}/reject`, form({ motif }))).data,
  comment: async (document: string, contenu: string) => (await api.post("/documents/commentaires", { document, contenu })).data,
};

/** Lien de téléchargement journalisé (passe par le proxy, qui ajoute le jeton). */
export const downloadHref = (id: string) => `/api/proxy/documents/documents/${id}/download`;
