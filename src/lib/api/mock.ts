// Faux backend en mémoire pour les modules de contenu pas encore branchés (réinitialisé à chaque rechargement).
import { documents, events, missions, news, suggestionStats } from "@/lib/data";
import { ApiError } from "./client";
// import type { NewSuggestion, Status } from "./types";
import type { Status } from "./types";

const wait = (ms = 350) => new Promise<void>((r) => setTimeout(r, ms));
const db = { missions: structuredClone(missions), stats: structuredClone(suggestionStats) };
const LABEL: Record<Status, string> = { a_venir: "À venir", en_cours: "En cours", terminee: "Terminée" };

export const mock = {
  async news() { await wait(); return structuredClone(news); },
  async events() { await wait(); return structuredClone(events); },
  async documents() { await wait(); return structuredClone(documents); },
  async missions() { await wait(); return structuredClone(db.missions); },
  async setMissionStatus(id: number, status: Status) {
    await wait();
    const m = db.missions.find((x) => x.id === id);
    if (!m) throw new ApiError("Mission introuvable.", 404);
    m.status = status;
    m.info = `${LABEL[status]} · ${m.info.replace(/^[^·]*·\s*/, "")}`;
    return { ...m };
  },
  async suggestionStats() { await wait(); return structuredClone(db.stats); },
  // async createSuggestion(s: NewSuggestion) {
  //   await wait();
  //   if (!s.description.trim()) throw new ApiError("Décrivez votre suggestion avant de l’envoyer.", 422);
  //   const bump = (label: string) => { const row = db.stats.find((r) => r.label === label); if (row) row.value += 1; };
  //   bump("Reçues");
  //   if (s.anonymous) bump("Anonymes");
  // },
};
