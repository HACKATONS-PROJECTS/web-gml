// Module organisation / sites de l'API Django : /api/organization/…
// Source : organization/models.py, serializers.py, views.py
import { api, cleanParams, fetchAll } from "./client";
import type {
  Affiliation,
  Departement,
  DepartementFilters,
  DepartementInput,
  Paginated,
  Site,
  SiteFilters,
  SiteInput,
} from "./types";

const BASE = "/organization";

export const sitesApi = {
  /** Liste paginée des sites avec filtres (type_site, est_siege, search). */
  list: async (f?: SiteFilters & { page?: number }) =>
    (await api.get<Paginated<Site>>(`${BASE}/sites`, { params: cleanParams(f) })).data,

  /** Récupère tous les sites (toutes les pages). */
  all: (f?: SiteFilters) => fetchAll<Site>(`${BASE}/sites`, cleanParams(f)),

  /** Détail d'un site avec sa liste de départements et coordonnées GPS. */
  get: async (id: string) => (await api.get<Site>(`${BASE}/sites/${id}`)).data,

  /** Création d'un site (organization.manage requis). */
  create: async (v: SiteInput) => (await api.post<Site>(`${BASE}/sites`, v)).data,

  /** Modification partielle d'un site. */
  update: async (id: string, v: Partial<SiteInput>) =>
    (await api.patch<Site>(`${BASE}/sites/${id}`, v)).data,

  /** Suppression d'un site. */
  remove: async (id: string) => {
    await api.delete(`${BASE}/sites/${id}`);
  },

  /** Départements rattachés au site. */
  departements: async (id: string) =>
    (await api.get<Departement[]>(`${BASE}/sites/${id}/departements`)).data,

  /** Utilisateurs affiliés au site (responsables, visiteurs). */
  affiliations: async (id: string) =>
    (await api.get<Affiliation[]>(`${BASE}/sites/${id}/affiliations`)).data,
};

export const departementsApi = {
  /** Liste des départements, filtrable par site ou recherche. */
  list: (f?: DepartementFilters) => fetchAll<Departement>(`${BASE}/departements`, cleanParams(f)),

  /** Création d'un département. */
  create: async (v: DepartementInput) =>
    (await api.post<Departement>(`${BASE}/departements`, v)).data,

  /** Modification d'un département. */
  update: async (id: string, v: Partial<DepartementInput>) =>
    (await api.patch<Departement>(`${BASE}/departements/${id}`, v)).data,

  /** Suppression d'un département. */
  remove: async (id: string) => {
    await api.delete(`${BASE}/departements/${id}`);
  },
};
