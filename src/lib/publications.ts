import { getDateLocale, tr } from "@/lib/i18n-core";
import { CalendarDays, ClipboardList, FolderKanban, Landmark, Newspaper, Users, type LucideIcon } from "lucide-react";
import type { PublicationPriorite, PublicationType } from "@/lib/api/social";

// Catégories du cahier des charges : notes de service, annonces RH, projets, mots de la Direction (+ actualités, événements).
export const PUBLICATION_TYPES: Record<PublicationType, { label: string; filter: string; icon: LucideIcon; tile: string }> = {
  note_service: { get label() { return tr("labels.publicationTypes.note_service.label"); }, get filter() { return tr("labels.publicationTypes.note_service.filter"); }, icon: ClipboardList, tile: "bg-sky-50 text-sky-700 ring-sky-100" },
  annonce_rh: { get label() { return tr("labels.publicationTypes.annonce_rh.label"); }, get filter() { return tr("labels.publicationTypes.annonce_rh.filter"); }, icon: Users, tile: "bg-violet-50 text-violet-700 ring-violet-100" },
  communication_projet: { get label() { return tr("labels.publicationTypes.communication_projet.label"); }, get filter() { return tr("labels.publicationTypes.communication_projet.filter"); }, icon: FolderKanban, tile: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
  message_institutionnel: { get label() { return tr("labels.publicationTypes.message_institutionnel.label"); }, get filter() { return tr("labels.publicationTypes.message_institutionnel.filter"); }, icon: Landmark, tile: "bg-stone-900 text-accent ring-stone-900" },
  actualite: { get label() { return tr("labels.publicationTypes.actualite.label"); }, get filter() { return tr("labels.publicationTypes.actualite.filter"); }, icon: Newspaper, tile: "bg-teal-50 text-teal-700 ring-teal-100" },
  evenement: { get label() { return tr("labels.publicationTypes.evenement.label"); }, get filter() { return tr("labels.publicationTypes.evenement.filter"); }, icon: CalendarDays, tile: "bg-indigo-50 text-indigo-700 ring-indigo-100" },
};
export const TYPE_ORDER = Object.keys(PUBLICATION_TYPES) as PublicationType[];

export const PRIORITIES: Record<PublicationPriorite, { label: string; badge: string | null; bar: string }> = {
  urgent: { get label() { return tr("labels.priorities.urgent"); }, badge: "bg-red-50 text-urgent ring-red-200", bar: "bg-urgent" },
  important: { get label() { return tr("labels.priorities.important"); }, badge: "bg-amber-50 text-accent-dark ring-amber-200", bar: "bg-accent" },
  info: { get label() { return tr("labels.priorities.info"); }, badge: null, bar: "bg-transparent" },
};

// Fiche d'une publication. L'identifiant passe en paramètre de requête (et non dans le chemin) : la coque lit le chemin
// courant, qui doit rester connu au pré-rendu (Cache Components).
export const publicationHref = (id: string) => `/actualites/publication?id=${id}`;

/** « 28 oct. 2026 à 18h43 » */
export function fmtDateTime(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  const loc = getDateLocale();
  const date = d.toLocaleDateString(loc, { day: "numeric", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
  return tr("labels.time.dateAt", { date, time: loc === "fr-FR" ? time.replace(":", "h") : time });
}

export const initials = (name: string | null | undefined) =>
  (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "D";
