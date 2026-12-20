// Rôles et droits d'accès — issus de la section « Droits d'accès par profil » des specs.
// Le rôle « admin » est technique (gestion des comptes) : il n'existe pas dans les specs, à valider.
export type Role = "personnel" | "responsable" | "com" | "rh" | "direction" | "admin";

export const ROLES: Record<Role, { label: string; desc: string }> = {
  personnel: { label: "Personnel", desc: "Lecture, dépôt de suggestions, statut de ses propres missions." },
  responsable: { label: "Responsable de département", desc: "Lecture + publication de notes, fiches de mission et documents de son département." },
  com: { label: "Chargée de Communication", desc: "Administration éditoriale : publication sur toutes les rubriques, modération, bulletin, paramétrage de Dokoti Assist." },
  rh: { label: "Responsable RH", desc: "Mise à jour de l’annuaire et des plannings de mission, traitement des suggestions." },
  direction: { label: "Direction Générale", desc: "Visibilité sur tous les contenus, traitement des suggestions, validation du périmètre de Dokoti Assist." },
  admin: { label: "Administrateur", desc: "Gestion des comptes utilisateurs. Aucun accès aux suggestions ni aux discussions." },
};
export const ROLE_ORDER = Object.keys(ROLES) as Role[];

export const DEPARTMENTS = ["Dokoti Studio", "Dokoti Events", "Dokoti IMMO", "Marketing", "RH", "Direction Générale"] as const;

export type Level = "none" | "L" | "D" | "P" | "A";
export const LEVELS: Record<Exclude<Level, "none">, { label: string; hint: string }> = {
  L: { label: "Lecture", hint: "Consulte les contenus" },
  D: { label: "Dépôt", hint: "Dépose ou met à jour ses propres éléments" },
  P: { label: "Publication", hint: "Publie dans son périmètre" },
  A: { label: "Administration", hint: "Gère et modère la rubrique" },
};

// Colonnes dans l'ordre de ROLE_ORDER : personnel, responsable, com, rh, direction, admin.
// Les cellules non précisées par les specs (Partage, Discussions, Animation…) sont des propositions à valider.
export const MATRIX: { rubrique: string; levels: Level[] }[] = [
  { rubrique: "Actualités & notes", levels: ["L", "P", "A", "P", "P", "L"] },
  { rubrique: "Discussions", levels: ["D", "D", "D", "D", "D", "none"] },
  { rubrique: "Calendrier", levels: ["L", "P", "P", "A", "P", "L"] },
  { rubrique: "Carte des missions", levels: ["D", "P", "P", "A", "L", "L"] },
  { rubrique: "Documents administratifs", levels: ["L", "P", "P", "L", "L", "L"] },
  { rubrique: "Annuaire du personnel", levels: ["L", "L", "P", "A", "L", "L"] },
  { rubrique: "Espace de partage", levels: ["D", "P", "P", "L", "L", "L"] },
  { rubrique: "Boîte à suggestions", levels: ["D", "D", "D", "A", "A", "none"] },
  { rubrique: "Animation", levels: ["L", "L", "A", "L", "L", "L"] },
  { rubrique: "Dokoti Assist (paramétrage)", levels: ["none", "none", "A", "none", "A", "none"] },
  { rubrique: "Comptes utilisateurs", levels: ["none", "none", "none", "none", "none", "A"] },
];
