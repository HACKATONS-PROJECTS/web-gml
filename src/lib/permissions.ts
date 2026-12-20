import type { UserDetail } from "@/lib/api/types";

/** L'API renvoie la liste des codes de permission de l'utilisateur (accounts/constants.py). */
export const can = (me: UserDetail | undefined, code: string) =>
  Boolean(me?.permission_codes?.includes(code));

export const canAny = (me: UserDetail | undefined, codes: readonly string[] | string[]) =>
  codes.some((c) => can(me, c));

export const canAll = (me: UserDetail | undefined, codes: readonly string[] | string[]) =>
  codes.every((c) => can(me, c));

/**
 * Droits donnant accès au menu ou à au moins un sous-module d'administration.
 * Les permissions simples de consultation générale (ex: users.view pour l'annuaire,
 * projects.view pour le catalogue de projets) en sont exclues pour ne pas
 * afficher le menu d'administration aux collaborateurs simples.
 */
export const ADMIN_ACCESS = [
  "admin.dashboard",
  "admin.settings",
  "admin.stats",
  "users.create",
  "users.edit",
  "users.edit_all",
  "users.delete",
  "users.assign_role",
  "rbac.view",
  "rbac.manage",
  "equipment.manage",
  "equipment.validate_reservation",
  "missions.create",
  "missions.edit",
  "missions.delete",
  "missions.assign_team",
  "missions.validate",
  "projects.create",
  "projects.edit",
  "projects.delete",
  "projects.validate",
  "clients.view",
  "clients.manage",
  "organization.manage",
  "gamification.manage",
  "gamification.moderate",
] as const;

/**
 * Droits ouvrant chaque section d'administration : une seule source pour le menu,
 * la garde de la page et la vue d'ensemble. Pas de droit de consultation générale
 * (users.view, organization.view sont donnés à tous les rôles pour l'annuaire).
 */
export const ADMIN_SECTIONS = {
  utilisateurs: ["users.create", "users.edit", "users.edit_all", "users.delete", "users.assign_role"],
  roles: ["rbac.view", "rbac.manage"],
  organisation: ["organization.manage"],
  projets: ["projects.create", "projects.edit", "projects.delete", "projects.validate"],
  clients: ["clients.view", "clients.manage"],
  missions: ["missions.create", "missions.edit", "missions.delete", "missions.assign_team", "missions.validate"],
  materiel: ["equipment.manage", "equipment.validate_reservation"],
  animation: ["gamification.manage", "gamification.moderate"],
} as const satisfies Record<string, readonly (typeof ADMIN_ACCESS)[number][]>;
