// Module missions et projets de l'API Django : /api/projects/…
// Source : projects/models.py, serializers.py, views.py
import { api, cleanParams, fetchAll } from "./client";
import type {
  Client,
  Mission,
  MissionDetail,
  MissionFilters,
  MissionInput,
  MissionStatusInput,
  MissionTeamMember,
  Paginated,
} from "./types";

const BASE = "/projects";

export const missionsApi = {
  /** Liste paginée des missions avec filtres (statut, type_prestation, site, client, recherche). */
  list: async (f?: MissionFilters & { page?: number }) =>
    (await api.get<Paginated<Mission>>(`${BASE}/missions`, { params: cleanParams(f) })).data,

  /** Récupère toutes les missions (pour les sélecteurs et calendriers). */
  all: (f?: MissionFilters) => fetchAll<Mission>(`${BASE}/missions`, cleanParams(f)),

  /** Fiche détaillée d'une mission avec son équipe, équipement réservé et logistique. */
  get: async (id: string) => (await api.get<MissionDetail>(`${BASE}/missions/${id}`)).data,

  /** Création d'une mission (missions.create requis). */
  create: async (v: MissionInput) => (await api.post<MissionDetail>(`${BASE}/missions`, v)).data,

  /** Modification partielle d'une mission (missions.edit requis). */
  update: async (id: string, v: Partial<MissionInput>) =>
    (await api.patch<MissionDetail>(`${BASE}/missions/${id}`, v)).data,

  /** Suppression d'une mission (missions.delete requis). */
  remove: async (id: string) => {
    await api.delete(`${BASE}/missions/${id}`);
  },

  /** Mise à jour rapide du statut avec validation des transitions et workflow. */
  updateStatus: async (id: string, v: MissionStatusInput) =>
    (await api.post<MissionDetail>(`${BASE}/missions/${id}/update-status`, v)).data,

  /** Équipe affectée à la mission. */
  team: async (id: string) =>
    (await api.get<MissionTeamMember[]>(`${BASE}/missions/${id}/team`)).data,

  /** Ajouter un collaborateur à l'équipe (missions.assign_team requis). */
  addTeamMember: async (id: string, v: { utilisateur: string | number; role: string }) =>
    (await api.post<MissionTeamMember>(`${BASE}/missions/${id}/team/add`, v)).data,

  /** Modifier le rôle d'un membre de l'équipe. */
  updateTeamRole: async (id: string, affectationId: string, role: string) =>
    (await api.patch<MissionTeamMember>(`${BASE}/missions/${id}/team/${affectationId}/role`, { role })).data,

  /** Retirer un collaborateur de l'équipe. */
  removeTeamMember: async (id: string, affectationId: string) => {
    await api.delete(`${BASE}/missions/${id}/team/${affectationId}/remove`);
  },

  /** Missions géolocalisées pour la carte interactive. */
  map: async (params?: { statut?: string; site?: string; departement?: string }) =>
    (await api.get<Array<{
      id: string;
      reference: string;
      titre: string;
      statut: string;
      statut_display: string;
      latitude: string;
      longitude: string;
      adresse: string;
      site: string | null;
      date_debut: string | null;
    }>>(`${BASE}/missions/map`, { params: cleanParams(params) })).data,
};

export const clientsApi = {
  /** Liste complète des clients (pour les sélecteurs de mission). */
  all: () => fetchAll<Client>(`${BASE}/clients`),

  /** Détail d'un client. */
  get: async (id: string) => (await api.get<Client>(`${BASE}/clients/${id}`)).data,
};
