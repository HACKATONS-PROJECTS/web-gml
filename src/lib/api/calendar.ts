// Module Calendrier et planning de l'API Django (/api/Calendrier_et_planning/…).
import { api } from "./client";

export type EvenementType = "reunion" | "formation" | "atelier" | "mission" | "projet" | "evenement_interne" | "conge" | "autre";
export type EvenementStatut = "planifie" | "confirme" | "annule" | "termine";

export interface EvenementItem {
  id_evenement: string;
  titre: string;
  type_evenement: EvenementType;
  priorite: "basse" | "normale" | "haute" | "urgente";
  statut: EvenementStatut;
  date_debut: string;
  date_fin: string;
  est_journee_entiere: boolean;
  organisateur_nom: string | null;
  site_nom: string | null;
  departement: string | null;
  departement_nom: string | null;
  lieu: { latitude?: string; longitude?: string; nom?: string } | null;
  est_public: boolean;
  nb_participants: number;
  est_en_cours: boolean;
  est_passe: boolean;
  ma_participation: { statut: string } | null;
  mission?: string | null;
  projet?: string | null;
}

export interface EvenementDetail extends EvenementItem {
  description: string;
  duree_minutes: number;
  organisateur: string | null;
  participations: { id_participation: string; utilisateur: string; utilisateur_nom?: string; statut: string }[];
  conflits: { id: string; titre: string }[];
  mission: string | null;
  projet: string | null;
}

export type EvenementInput = {
  titre: string;
  description: string;
  type_evenement: EvenementType;
  date_debut: string;
  date_fin: string;
  est_journee_entiere: boolean;
  site: string | null;
  departement: string | null;
  est_public: boolean;
};

export const calendarApi = {
  /** Événements planifiés ou confirmés à partir de `start` (repli silencieux : utilisé par l'accueil). */
  timeline: async (start: Date) => {
    try {
      const { data } = await api.get<EvenementItem[]>("/Calendrier_et_planning/evenements/timeline", {
        params: { start: start.toISOString() },
      });
      return data;
    } catch {
      return null;
    }
  },
  /** Événements qui recoupent la période [start, end] (planifiés ou confirmés). */
  range: async (start: Date, end: Date) =>
    (
      await api.get<EvenementItem[]>("/Calendrier_et_planning/evenements/timeline", {
        params: { start: start.toISOString(), end: end.toISOString() },
      })
    ).data,
  detail: async (id: string) => (await api.get<EvenementDetail>(`/Calendrier_et_planning/evenements/${id}`)).data,
  create: async (input: EvenementInput) => (await api.post<{ id_evenement: string }>("/Calendrier_et_planning/evenements", input)).data,
  join: async (id: string) => (await api.post(`/Calendrier_et_planning/evenements/${id}/join`)).data,
  leave: async (id: string) => (await api.post(`/Calendrier_et_planning/evenements/${id}/leave`)).data,
  cancel: async (id: string) => (await api.post(`/Calendrier_et_planning/evenements/${id}/cancel`)).data,
};
