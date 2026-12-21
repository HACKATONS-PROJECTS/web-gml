import { tr } from "@/lib/i18n-core";
// Module projects (Missions & Projets) de l'API Django (/api/projects/…).
import { api } from "./client";
import type { Paginated } from "./types";

export interface MissionLocation {
  latitude: number | string;
  longitude: number | string;
}

export interface ApiMissionItem {
  id_mission: string;
  reference: string;
  titre: string;
  statut: string;
  type_prestation: string;
  site: string | null;
  site_nom: string | null;
  departement: string | null;
  departement_nom: string | null;
  client: string | null;
  client_nom: string | null;
  responsable: string | null;
  responsable_nom: string | null;
  date_debut: string | null;
  date_fin: string | null;
  localisation: MissionLocation | null;
  adresse?: string;
  projet?: string | null;
  projet_nom?: string | null;
}

// ── Carte des missions : appels qui remontent leurs erreurs ──
export type MissionStatut = "a_venir" | "en_cours" | "captation_terminee" | "post_production" | "livree" | "annulee";

export interface MissionDetail extends ApiMissionItem {
  statut: MissionStatut;
  adresse: string;
  indications_acces: string;
  date_depart: string | null;
  date_installation: string | null;
  consignes: string;
  livrables_attendus: string;
  materiel_reserve: string;
  equipements_reserves?: {
    id_reservation: string;
    id_equipement: string;
    nom: string;
    reference: string;
    categorie_nom: string;
    statut: string;
  }[];
  equipe: { id_affectation: string; utilisateur: string; utilisateur_nom?: string; role: string }[];
}

async function allMissions() {
  const out: ApiMissionItem[] = [];
  for (let page = 1; page <= 500; page++) {
    const { data } = await api.get<Paginated<ApiMissionItem>>("/projects/missions", { params: { page } });
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}

export interface MissionInput {
  titre: string;
  reference?: string;
  type_prestation: "photo" | "video" | "evenementiel" | "immobilier" | "autre";
  site: string;
  departement: string;
  responsable?: string;
  client?: string;
  adresse: string;
  indications_acces?: string;
  latitude?: string | number | null;
  longitude?: string | number | null;
  localisation?: { latitude: string | number; longitude: string | number } | null;
  date_depart?: string | null;
  date_installation?: string | null;
  date_debut: string;
  date_fin: string;
  consignes?: string;
  livrables_attendus?: string;
  materiel_reserve?: string;
  equipements_ids?: string[];
  /** Équipe constituée dès la création (ensuite : missionsApi.addMember / setRole / removeMember) */
  equipe?: { utilisateur: string; role: MissionRole }[];
  statut?: MissionStatut;
  projet?: string | null;
}

// Rôles dans l'équipe d'une mission (identiques à MissionTeam.ROLE_MISSION_CHOICES côté Django)
export type MissionRole = "responsable" | "photographe" | "videaste" | "assistant" | "regisseur" | "autre";
export const MISSION_ROLES: { value: MissionRole; label: string }[] = [
  { value: "responsable", get label() { return tr("labels.missionRoles.responsable"); } },
  { value: "photographe", get label() { return tr("labels.missionRoles.photographe"); } },
  { value: "videaste", get label() { return tr("labels.missionRoles.videaste"); } },
  { value: "assistant", get label() { return tr("labels.missionRoles.assistant"); } },
  { value: "regisseur", get label() { return tr("labels.missionRoles.regisseur"); } },
  { value: "autre", get label() { return tr("labels.missionRoles.autre"); } },
];

export interface MissionMember {
  id_affectation: string;
  utilisateur: string;
  utilisateur_nom?: string;
  role: MissionRole;
}

export const missionsApi = {
  team: async (id: string) => (await api.get<MissionMember[]>(`/projects/missions/${id}/team`)).data,
  addMember: async (id: string, utilisateur: string, role: MissionRole) =>
    (await api.post<MissionMember>(`/projects/missions/${id}/team/add`, { utilisateur, role })).data,
  setRole: async (id: string, affectation: string, role: MissionRole) =>
    (await api.patch<MissionMember>(`/projects/missions/${id}/team/${affectation}/role`, { role })).data,
  removeMember: async (id: string, affectation: string) => {
    await api.delete(`/projects/missions/${id}/team/${affectation}/remove`);
  },
  all: allMissions,
  detail: async (id: string) => (await api.get<MissionDetail>(`/projects/missions/${id}`)).data,
  /** Création d'une nouvelle mission (Administration & Gestion). */
  create: async (data: MissionInput) => (await api.post<MissionDetail>("/projects/missions", data)).data,
  /** Suppression définitive (le matériel réservé est libéré côté API). */
  remove: async (id: string) => { await api.delete(`/projects/missions/${id}`); },
  /** Mise à jour rapide du statut depuis le terrain (« Mission démarrée » / « Mission terminée »). */
  updateStatus: async (id: string, statut: MissionStatut) => (await api.post<MissionDetail>(`/projects/missions/${id}/update-status`, { statut })).data,
};

// ── Projets d'entreprise (API /projects/projets) ──
export type ProjetStatut = "planifie" | "en_cours" | "termine" | "annule";

export interface ApiProjetItem {
  id_projet: string;
  nom: string;
  description: string;
  statut: ProjetStatut;
  responsable: string | null;
  responsable_nom: string | null;
  sites: string[];
  sites_noms: string[];
  date_debut: string | null;
  date_fin: string | null;
  nb_missions: number;
  date_creation: string;
  collaborateurs?: string[];
  collaborateurs_details?: { id_utilisateur: string; nom: string }[];
}

export interface ProjetDetail extends ApiProjetItem {
  missions?: ApiMissionItem[];
}

export interface ProjetInput {
  nom: string;
  description?: string;
  statut?: ProjetStatut;
  responsable?: string | null;
  sites?: string[];
  date_debut?: string | null;
  date_fin?: string | null;
  missions_ids?: string[];
  collaborateurs?: string[];
}

async function allProjectsList() {
  const out: ApiProjetItem[] = [];
  for (let page = 1; page <= 500; page++) {
    const { data } = await api.get<Paginated<ApiProjetItem>>("/projects/projets", { params: { page } });
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}

export const projectsApi = {
  missions: async (params?: { page?: number; statut?: string; search?: string }) => {
    try {
      const { data } = await api.get<Paginated<ApiMissionItem>>("/projects/missions", {
        params: {
          page: params?.page || 1,
          statut: params?.statut || undefined,
          search: params?.search || undefined,
        },
      });
      return data;
    } catch {
      return null;
    }
  },
  mission: async (id: string) => {
    try {
      const { data } = await api.get<ApiMissionItem>(`/projects/missions/${id}`);
      return data;
    } catch {
      return null;
    }
  },
  // Projets CRUD
  list: async (params?: { page?: number; statut?: string; search?: string; site?: string }) => {
    const { data } = await api.get<Paginated<ApiProjetItem>>("/projects/projets", {
      params: {
        page: params?.page || 1,
        statut: params?.statut || undefined,
        search: params?.search || undefined,
        sites: params?.site || undefined,
      },
    });
    return data;
  },
  all: allProjectsList,
  detail: async (id: string) => (await api.get<ProjetDetail>(`/projects/projets/${id}`)).data,
  create: async (data: ProjetInput) => (await api.post<ProjetDetail>("/projects/projets", data)).data,
  update: async (id: string, data: Partial<ProjetInput>) => (await api.patch<ProjetDetail>(`/projects/projets/${id}`, data)).data,
  delete: async (id: string) => (await api.delete(`/projects/projets/${id}`)).data,
};

// ── Observations des clients sur une mission / un projet (API /projects/observations) ──
// Lecture : clients.view · Dépôt / suppression : clients.manage · Validation : projects.validate
export interface ObservationClient {
  id_observation: string;
  client: string | null;
  client_nom: string | null;
  mission: string | null;
  mission_reference: string | null;
  projet: string | null;
  projet_nom: string | null;
  contenu: string;
  validee: boolean;
  date_observation: string;
  date_traitement: string | null;
}

export interface ObservationInput {
  mission?: string;
  projet?: string;
  /** Facultatif pour une mission : l'API prend alors le client de la mission. */
  client?: string;
  contenu: string;
}

// ── Clients (API /projects/clients) : lecture clients.view, gestion clients.manage ──
export type ClientType = "particulier" | "entreprise" | "institution" | "partenaire";
export const CLIENT_TYPES: { value: ClientType; label: string }[] = [
  { value: "entreprise", get label() { return tr("labels.clientTypes.entreprise"); } },
  { value: "particulier", get label() { return tr("labels.clientTypes.particulier"); } },
  { value: "institution", get label() { return tr("labels.clientTypes.institution"); } },
  { value: "partenaire", get label() { return tr("labels.clientTypes.partenaire"); } },
];

export interface ClientItem {
  id_client: string;
  nom: string;
  type_client: ClientType;
  email: string | null;
  telephone: string;
  nb_missions?: number;
}

export interface ClientDetail extends ClientItem {
  adresse: string;
  notes: string;
  date_creation: string;
}

export interface ClientInput {
  nom: string;
  type_client: ClientType;
  email?: string | null;
  telephone?: string;
  adresse?: string;
  notes?: string;
}

export const clientsApi = {
  all: async () => {
    const out: ClientItem[] = [];
    for (let page = 1; page <= 500; page++) {
      const { data } = await api.get<Paginated<ClientItem>>("/projects/clients", { params: { page } });
      out.push(...data.results);
      if (!data.next) break;
    }
    return out;
  },
  detail: async (id: string) => (await api.get<ClientDetail>(`/projects/clients/${id}`)).data,
  create: async (data: ClientInput) => (await api.post<ClientDetail>("/projects/clients", data)).data,
  update: async (id: string, data: ClientInput) => (await api.patch<ClientDetail>(`/projects/clients/${id}`, data)).data,
  remove: async (id: string) => { await api.delete(`/projects/clients/${id}`); },
};

export const observationsApi = {
  list: async (f: { mission?: string; projet?: string }) => {
    const out: ObservationClient[] = [];
    for (let page = 1; page <= 500; page++) {
      const { data } = await api.get<Paginated<ObservationClient>>("/projects/observations", { params: { ...f, page } });
      out.push(...data.results);
      if (!data.next) break;
    }
    return out;
  },
  create: async (data: ObservationInput) => (await api.post<ObservationClient>("/projects/observations", data)).data,
  validate: async (id: string) => (await api.post<ObservationClient>(`/projects/observations/${id}/validate`)).data,
  remove: async (id: string) => { await api.delete(`/projects/observations/${id}`); },
};
