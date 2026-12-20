// Données de démonstration — à remplacer par des appels à NEXT_PUBLIC_API_URL (FastAPI).
export type Status = "a_venir" | "en_cours" | "terminee";

export type Priority = "info" | "important" | "urgent";

export const news: { id: number; uuid?: string; title: string; meta: string; tag: string; version: number; priority: Priority }[] = [
  { id: 1, title: "Changement d’horaire — mission Dokoti IMMO du 9 octobre", meta: "Élodie Mamba · Note de service", tag: "Note", version: 2, priority: "urgent" },
  { id: 2, title: "Nouveau brief client — shooting corporate TechCam SARL", meta: "Dokoti Studio · Projet", tag: "Projet", version: 1, priority: "important" },
  { id: 3, title: "Mot du Directeur Général — bilan du premier mois", meta: "Orphée Noubissi · Direction", tag: "Direction", version: 1, priority: "info" },
];

export type EventKind = "reunion" | "mission" | "formation" | "publication" | "autre";

export const events: { id: string; title: string; day: string; month: string; time: string; place: string; kind: EventKind }[] = [
  { id: "1", title: "Réunion générale mensuelle", day: "07", month: "oct.", time: "9h00", place: "Salle principale", kind: "reunion" },
  { id: "2", title: "Mission Dokoti IMMO — Villa Bonapriso", day: "09", month: "oct.", time: "14h00", place: "Bonapriso, Douala", kind: "mission" },
  { id: "3", title: "Réunion hebdomadaire Dokoti Studio", day: "10", month: "oct.", time: "11h00", place: "Visioconférence", kind: "reunion" },
];

export const missions: { id: number; title: string; info: string; team: string; lat: number; lng: number; status: Status }[] = [
  { id: 1, title: "Inspection immeuble administratif — Centre Ville", info: "À venir · 10h00", team: "Pauline Ngassa, Idriss Balla", lat: 3.8704, lng: 11.5183, status: "a_venir" },
  { id: 2, title: "Shooting événementiel — Palais des Sports", info: "En cours depuis 8h30 · Ngoa-Ekelle", team: "Arnaud Dongo, Christelle Nomo", lat: 3.8575, lng: 11.5246, status: "en_cours" },
  { id: 3, title: "Séminaire MINSANTE — Hilton", info: "Terminée · Yaoundé Centre", team: "Équipe Projets", lat: 3.8740, lng: 11.5167, status: "terminee" },
];

export const documents = [
  { id: 1, title: "Fiche de mission — TechCam SARL", meta: "Dokoti Studio · v3 · Armand Bissa", status: "Validé" },
  { id: 2, title: "Cahier des charges — Mariage Efritha", meta: "Dokoti Events · v2 · Élodie Mamba", status: "En révision" },
  { id: 3, title: "Compte rendu — Réunion générale de septembre", meta: "Direction Générale · v1", status: "Validé" },
];

export const suggestionStats = [
  { label: "Reçues", value: 14 }, { label: "Traitées", value: 9 },
  { label: "En cours d’examen", value: 5 }, { label: "Anonymes", value: 6 },
];
