import { tr } from "@/lib/i18n-core";
import type { AppartenanceItem, UserListItem, UserStatut } from "@/lib/api/types";

// Une teinte stable par département : on repère l'équipe d'un collègue d'un coup d'œil (l'or reste réservé aux actions).
const PALETTE = [
  { avatar: "bg-sky-100 text-sky-800", chip: "bg-sky-50 text-sky-800 ring-sky-200", bar: "bg-sky-500" },
  { avatar: "bg-emerald-100 text-emerald-800", chip: "bg-emerald-50 text-emerald-800 ring-emerald-200", bar: "bg-emerald-500" },
  { avatar: "bg-violet-100 text-violet-800", chip: "bg-violet-50 text-violet-800 ring-violet-200", bar: "bg-violet-500" },
  { avatar: "bg-rose-100 text-rose-800", chip: "bg-rose-50 text-rose-800 ring-rose-200", bar: "bg-rose-500" },
  { avatar: "bg-teal-100 text-teal-800", chip: "bg-teal-50 text-teal-800 ring-teal-200", bar: "bg-teal-500" },
  { avatar: "bg-indigo-100 text-indigo-800", chip: "bg-indigo-50 text-indigo-800 ring-indigo-200", bar: "bg-indigo-500" },
  { avatar: "bg-orange-100 text-orange-800", chip: "bg-orange-50 text-orange-800 ring-orange-200", bar: "bg-orange-500" },
];
const DIRECTION = { avatar: "bg-ink text-accent", chip: "bg-stone-900 text-accent ring-stone-900", bar: "bg-ink" };
const NONE = { avatar: "bg-paper text-ink", chip: "bg-paper text-soft ring-line", bar: "bg-stone-300" };

export const isDirection = (dept?: string) => !!dept && /direction/i.test(dept);

// Teintes fixes pour les pôles Dokoti (deux équipes ne doivent pas se confondre) ; hachage pour les autres
const KNOWN: [RegExp, number][] = [
  [/studio/i, 2], // violet
  [/events?/i, 3], // rose
  [/immo/i, 1], // émeraude
  [/ressources|rh\b/i, 0], // bleu ciel
  [/d[ée]veloppement|\bit\b|informatique/i, 6], // orange
  [/marketing|communication/i, 4], // sarcelle
];

export function deptColor(dept?: string) {
  if (!dept) return NONE;
  if (isDirection(dept)) return DIRECTION;
  const known = KNOWN.find(([re]) => re.test(dept));
  if (known) return PALETTE[known[1]];
  let h = 0;
  for (const c of dept) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export const STATUT: Record<UserStatut, { label: string; dot: string } | null> = {
  actif: null,
  conge: { get label() { return tr("labels.userStatus.conge"); }, dot: "bg-amber-500" },
  inactif: { get label() { return tr("labels.userStatus.inactif"); }, dot: "bg-stone-400" },
  suspendu: { get label() { return tr("labels.userStatus.suspendu"); }, dot: "bg-red-500" },
};

export const fullName = (u: Pick<UserListItem, "prenom" | "nom">) => `${u.prenom} ${u.nom}`.trim();
export const personInitials = (u: Pick<UserListItem, "prenom" | "nom">) => `${u.prenom?.[0] ?? ""}${u.nom?.[0] ?? ""}`.toUpperCase();

/** Le personnel visible dans l'annuaire : on écarte les comptes techniques (ni fonction ni département). */
export const staffOnly = (users: UserListItem[]) => users.filter((u) => u.fonction || u.departements?.length);

/** Identifiants des responsables de chaque département, d'après les appartenances (rôle « responsable »). */
export function leadsByDept(apps: AppartenanceItem[] = []) {
  const map = new Map<string, Set<string>>();
  for (const a of apps) {
    if (a.role !== "responsable") continue;
    if (!map.has(a.departement_nom)) map.set(a.departement_nom, new Set());
    map.get(a.departement_nom)!.add(a.utilisateur);
  }
  return map;
}
