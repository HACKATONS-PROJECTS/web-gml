// Données de référence en lecture seule pour les sélecteurs (sites, missions).
// Attention aux droits : sites = organization.view, missions = missions.view (accounts/constants.py).
import { cleanParams, fetchAll } from "./client";
import type { Mission, MissionFilters, Site } from "./types";

export type { MissionFilters };

export const referentielsApi = {
  sites: () => fetchAll<Site>("/organization/sites"),
  missions: (f?: MissionFilters) => fetchAll<Mission>("/projects/missions", cleanParams(f), 10),
};
