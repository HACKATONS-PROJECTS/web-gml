// Re-export central de toutes les APIs frontend connectées à Django
import { api, MOCK } from "./client";
import { getDateLocale, tr } from "@/lib/i18n-core";
import { fmtTime } from "@/lib/calendar";
import { docStatus } from "@/lib/documents";
import { mock } from "./mock";
import { socialApi } from "./social";
import { projectsApi } from "./projects";
import { documentsApi } from "./documents";
import { calendarApi, type EvenementType } from "./calendar";
import type { PublicationType } from "./social";
import type { DocumentItem, EventItem, Mission, News, NewSuggestion, StatItem, Status } from "./types";

const PUBLICATION_LABEL = new Proxy({} as Record<PublicationType, string>, {
  get: (_, k: string) => tr(`labels.publicationTypes.${k}.label`),
});
const PUBLICATION_TAG = new Proxy({} as Record<PublicationType, string>, {
  get: (_, k: string) => tr(`labels.publicationTypes.${k}.filter`),
});
const EVENT_KIND: Record<EvenementType, EventItem["kind"]> = {
  reunion: "reunion",
  formation: "formation",
  atelier: "formation",
  mission: "mission",
  projet: "autre",
  evenement_interne: "autre",
  conge: "autre",
  autre: "autre",
};

export { accountsApi } from "./accounts";
export { organizationApi } from "./organization";
export { notificationsApi } from "./notifications";
export { socialApi } from "./social";
export { projectsApi } from "./projects";
export { documentsApi } from "./documents";
export { materielApi } from "./materiel";
export { calendarApi } from "./calendar";
export { gamificationApi } from "./gamification";
export { suggestionBoxApi } from "./suggestions";

export const contentApi = {
  // Publications : appelle l'API Django /api/social/publications/ avec fallback fluide sur mock
  news: async (): Promise<News[]> => {
    try {
      const live = await socialApi.publications({ page: 1 });
      if (live && live.results && live.results.length > 0) {
        return live.results.map((p, index) => ({
          id: index + 1,
          uuid: p.id_publication,
          title: p.titre,
          meta: `${p.auteur_nom || "Direction"} · ${PUBLICATION_LABEL[p.type_publication]}`,
          tag: PUBLICATION_TAG[p.type_publication],
          version: 1,
          priority: p.priorite,
        }));
      }
    } catch {
      // Ignorer et passer au fallback
    }
    return mock.news();
  },

  // Prochains rendez-vous : API /api/Calendrier_et_planning/evenements/timeline/ avec fallback
  events: async (): Promise<EventItem[]> => {
    const live = await calendarApi.timeline(new Date());
    if (live && live.length > 0) {
      return live.map((e) => {
        const d = new Date(e.date_debut);
        return {
          id: e.id_evenement,
          title: e.titre,
          day: d.toLocaleDateString(getDateLocale(), { day: "2-digit" }),
          month: d.toLocaleDateString(getDateLocale(), { month: "short" }),
          time: e.est_journee_entiere ? tr("labels.time.allDay") : fmtTime(e.date_debut),
          place: e.lieu?.nom || e.site_nom || e.departement_nom || "",
          kind: EVENT_KIND[e.type_evenement],
        };
      });
    }
    return mock.events();
  },

  // Documents : appelle l'API Django /api/documents/documents/ avec fallback
  documents: async (): Promise<DocumentItem[]> => {
    try {
      const live = await documentsApi.documents({ page: 1 });
      if (live && live.results && live.results.length > 0) {
        return live.results.map((d, index) => ({
          id: index + 1,
          title: d.titre,
          meta: `${d.departement_nom || tr("labels.general")} · ${d.taille_lisible || "PDF"} · ${d.auteur_nom || "Dokoti"}`,
          status: docStatus(d.statut).label,
        }));
      }
    } catch {
      // Ignorer
    }
    return mock.documents();
  },

  // Missions : appelle l'API Django /api/projects/missions/ avec fallback
  missions: async (): Promise<Mission[]> => {
    try {
      const live = await projectsApi.missions({ page: 1 });
      if (live && live.results && live.results.length > 0) {
        return live.results.map((m, index) => {
          const lat = typeof m.localisation?.latitude === "number"
            ? m.localisation.latitude
            : parseFloat(String(m.localisation?.latitude || "4.0511")) || 4.0511;
          const lng = typeof m.localisation?.longitude === "number"
            ? m.localisation.longitude
            : parseFloat(String(m.localisation?.longitude || "9.7085")) || 9.7085;

          const status: Status =
            m.statut === "en_cours"
              ? "en_cours"
              : m.statut === "captation_terminee" || m.statut === "livree"
              ? "terminee"
              : "a_venir";

          return {
            id: index + 1,
            title: m.titre,
            info: `${m.reference} · ${m.site_nom || "Site Dokoti"}`,
            team: m.responsable_nom || tr("labels.projectsTeam"),
            lat,
            lng,
            status,
          };
        });
      }
    } catch {
      // Ignorer
    }
    return mock.missions();
  },

  setMissionStatus: async (id: number, status: Status): Promise<Mission> => {
    return mock.setMissionStatus(id, status);
  },
};

export const suggestionsApi = {
  stats: async (): Promise<StatItem[]> => mock.suggestionStats(),
  create: async (s: NewSuggestion): Promise<void> => mock.createSuggestion(s),
};
