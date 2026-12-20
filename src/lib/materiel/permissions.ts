// Permissions du module matériel (accounts/constants.py, PERM_EQUIPMENT_*).
// L'API renvoie `permission_codes` dans /accounts/users/me (tous les codes pour un administrateur).
import type { Me } from "@/lib/materiel/api/types";

export const PERM = {
  /** Consulter l'inventaire, catégories, réservations, maintenances, historique, rapports. */
  VIEW: "equipment.view",
  /** Gérer le matériel : CRUD équipements/catégories, maintenances, mark-maintenance/available. */
  MANAGE: "equipment.manage",
  /** Réserver du matériel (créer / annuler ses réservations). */
  RESERVE: "equipment.reserve",
  /** Valider / refuser / sortir / retourner une réservation, checklists, transit/réception des transferts. */
  VALIDATE_RESERVATION: "equipment.validate_reservation",
  /** Suivre les transferts entre sites (liste, création). */
  TRANSFERS: "equipment.transfers",
  /** Consulter les sites et départements (organization/sites). */
  ORGANIZATION_VIEW: "organization.view",
  /** Gérer les sites et départements (création, modification, suppression). */
  ORGANIZATION_MANAGE: "organization.manage",
  /** Accès à tous les sites sans restriction d'affiliation. */
  ORGANIZATION_ALL_SITES: "organization.all_sites",
  /** Consulter les missions (projects/missions). */
  MISSIONS_VIEW: "missions.view",
  /** Créer une nouvelle mission. */
  MISSIONS_CREATE: "missions.create",
  /** Modifier une mission existante. */
  MISSIONS_EDIT: "missions.edit",
  /** Supprimer une mission. */
  MISSIONS_DELETE: "missions.delete",
  /** Affecter des collaborateurs à l'équipe de la mission. */
  MISSIONS_ASSIGN_TEAM: "missions.assign_team",
  /** Mettre à jour le statut d'avancement d'une mission. */
  MISSIONS_UPDATE_STATUS: "missions.update_status",
  /** Valider une mission (direction). */
  MISSIONS_VALIDATE: "missions.validate",
  /** Consulter les clients (projects/clients). */
  CLIENTS_VIEW: "clients.view",
  /** Gérer les clients. */
  CLIENTS_MANAGE: "clients.manage",
} as const;

export type PermCode = (typeof PERM)[keyof typeof PERM];

type WithPerms = Pick<Me, "permission_codes"> | null | undefined;

export const can = (me: WithPerms, code: PermCode | string) => Boolean(me?.permission_codes?.includes(code));
export const canAny = (me: WithPerms, codes: readonly string[]) => codes.some((c) => can(me, c));
export const canAll = (me: WithPerms, codes: readonly string[]) => codes.every((c) => can(me, c));
