import { getDateLocale, tr } from "@/lib/i18n-core";
import type { ApiMissionItem, MissionStatut } from "@/lib/api/projects";

// Code couleur : à venir (doré), en cours (rouge), terminée (gris), annulée (gris foncé, distinct du rouge)
export const MISSION_STATUS: Record<MissionStatut, { label: string; group: "a_venir" | "en_cours" | "terminee" | "annulee"; color: string; chip: string }> = {
  a_venir: { get label() { return tr("labels.missionStatus.a_venir"); }, group: "a_venir", color: "#2b66a6", chip: "bg-amber-50 text-accent-dark ring-amber-200" },
  en_cours: { get label() { return tr("labels.missionStatus.en_cours"); }, group: "en_cours", color: "#b42318", chip: "bg-red-50 text-urgent ring-red-200" },
  captation_terminee: { get label() { return tr("labels.missionStatus.captation_terminee"); }, group: "terminee", color: "#78716c", chip: "bg-stone-100 text-stone-700 ring-stone-200" },
  post_production: { get label() { return tr("labels.missionStatus.post_production"); }, group: "terminee", color: "#78716c", chip: "bg-stone-100 text-stone-700 ring-stone-200" },
  livree: { get label() { return tr("labels.missionStatus.livree"); }, group: "terminee", color: "#78716c", chip: "bg-stone-100 text-stone-700 ring-stone-200" },
  annulee: { get label() { return tr("labels.missionStatus.annulee"); }, group: "annulee", color: "#292524", chip: "bg-stone-800 text-white ring-stone-800" },
};
export const missionStatus = (s: string) => MISSION_STATUS[s as MissionStatut] ?? MISSION_STATUS.a_venir;

export const STATUS_FILTERS = [
  { id: "", get label() { return tr("labels.missionFilters.all"); } },
  { id: "a_venir", get label() { return tr("labels.missionFilters.a_venir"); } },
  { id: "en_cours", get label() { return tr("labels.missionFilters.en_cours"); } },
  { id: "terminee", get label() { return tr("labels.missionFilters.terminee"); } },
] as const;

/** Action « en un clic » proposée à l'équipe terrain selon le statut actuel. */
export const NEXT_STEP: Partial<Record<MissionStatut, { to: MissionStatut; label: string }>> = {
  a_venir: { to: "en_cours", get label() { return tr("labels.missionNextStep.a_venir"); } },
  en_cours: { to: "captation_terminee", get label() { return tr("labels.missionNextStep.en_cours"); } },
};

export const PRESTATIONS: Record<string, string> = {
  get photo() { return tr("labels.prestations.photo"); },
  get video() { return tr("labels.prestations.video"); },
  get evenementiel() { return tr("labels.prestations.evenementiel"); },
  get immobilier() { return tr("labels.prestations.immobilier"); },
  get autre() { return tr("labels.prestations.autre"); },
};

export type MapMission = ApiMissionItem & { lat: number; lng: number };

/** Missions géolocalisées (coordonnées valides uniquement). */
export function withCoords(missions: ApiMissionItem[]): MapMission[] {
  return missions.flatMap((m) => {
    const lat = Number(m.localisation?.latitude);
    const lng = Number(m.localisation?.longitude);
    return Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng) ? [{ ...m, lat, lng }] : [];
  });
}

const km = (a: MapMission, b: MapMission) => {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const day = (iso: string | null) => (iso ? new Date(iso).toDateString() : null);

/**
 * Alerte du cahier des charges : deux missions le même jour, dans la même zone (moins de 2 km), avec des équipes différentes.
 * Les missions terminées ou annulées sont ignorées.
 */
export function zoneConflicts(missions: MapMission[], radiusKm = 2) {
  const active = missions.filter((m) => ["a_venir", "en_cours"].includes(m.statut) && m.date_debut);
  const pairs: [MapMission, MapMission][] = [];
  for (let i = 0; i < active.length; i++)
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      const otherTeam = a.departement !== b.departement || a.responsable !== b.responsable;
      if (day(a.date_debut) === day(b.date_debut) && otherTeam && km(a, b) <= radiusKm) pairs.push([a, b]);
    }
  return pairs;
}

/** « 14:30 » → « 14h30 » en français uniquement. */
const fmtHour = (s: string) => (getDateLocale() === "fr-FR" ? s.replace(":", "h") : s);

export const fmtMissionTime = (iso: string | null) =>
  iso
    ? fmtHour(new Date(iso).toLocaleString(getDateLocale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))
    : tr("labels.time.toBeDefined");
