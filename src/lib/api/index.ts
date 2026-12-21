// Re-export central de toutes les APIs frontend connectées à Django
import { getDateLocale, tr } from "@/lib/i18n-core";
import { fmtTime } from "@/lib/calendar";
import { fetchAll } from "./client";
import { missionsApi } from "./projects";
import { calendarApi, type EvenementType } from "./calendar";
import type { PublicationItem, PublicationType } from "./social";
import type { EventItem, Mission, News, Status } from "./types";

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
  // Actualités : TOUTES les publications publiées (les compteurs de l'accueil ne doivent pas dépendre de la 1re page).
  news: async (): Promise<News[]> => {
    const items = await fetchAll<PublicationItem>("/social/publications", { statut: "publiee" });
    return items.map((p, index) => ({
      id: index + 1,
      uuid: p.id_publication,
      title: p.titre,
      meta: [p.auteur_nom, PUBLICATION_LABEL[p.type_publication]].filter(Boolean).join(" · "),
      tag: PUBLICATION_TAG[p.type_publication],
      version: 1,
      priority: p.priorite,
    }));
  },

  // Prochains rendez-vous : timeline du calendrier (données réelles uniquement).
  events: async (): Promise<EventItem[]> => {
    const live = await calendarApi.timeline(new Date());
    return (live ?? []).map((e) => {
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
  },

  // Missions : toutes les missions de l'API (statistiques de l'accueil exactes), sans coordonnées ni texte inventés.
  missions: async (): Promise<Mission[]> => {
    const items = await missionsApi.all();
    return items.map((m, index) => {
      const status: Status =
        m.statut === "en_cours" ? "en_cours" : m.statut === "captation_terminee" || m.statut === "livree" ? "terminee" : "a_venir";
      return {
        id: index + 1,
        title: m.titre,
        info: [m.reference, m.site_nom].filter(Boolean).join(" · "),
        team: m.responsable_nom || "",
        status,
      };
    });
  },
};
