// Libellés FR + teinte de chaque statut du module (alignés sur les *_CHOICES de models.py).
// Utilisé par <StatusBadge> et pour remplir les <Select> de filtres (voir `options()`).
import type {
  ChecklistEtatGeneral, ChecklistType, EquipementEtat, MaintenanceStatut, MaintenanceType, ReservationStatut, TransfertStatut,
} from "@/lib/materiel/api/materiel";
import { tr } from "@/lib/i18n-core";

export type Tone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";
export type StatusMeta = { label: string; tone: Tone };

export const ETAT_EQUIPEMENT: Record<EquipementEtat, StatusMeta> = {
  disponible: { get label() { return tr("materiel.disponible", "Disponible"); }, tone: "success" },
  reserve: { get label() { return tr("materiel.reserve", "Réservé"); }, tone: "info" },
  en_mission: { get label() { return tr("materiel.en_mission", "En mission"); }, tone: "accent" },
  en_maintenance: { get label() { return tr("materiel.en_maintenance", "En maintenance"); }, tone: "warning" },
  hors_service: { get label() { return tr("materiel.hors_service", "Hors service"); }, tone: "danger" },
};

export const STATUT_RESERVATION: Record<ReservationStatut, StatusMeta> = {
  demandee: { get label() { return tr("materiel.demandee", "Demandée"); }, tone: "warning" },
  validee: { get label() { return tr("materiel.validee", "Validée"); }, tone: "info" },
  en_cours: { get label() { return tr("materiel.en_cours_sorti", "En cours (sorti)"); }, tone: "accent" },
  retournee: { get label() { return tr("materiel.retournee", "Retournée"); }, tone: "success" },
  annulee: { get label() { return tr("materiel.annulee", "Annulée"); }, tone: "neutral" },
  refusee: { get label() { return tr("materiel.refusee", "Refusée"); }, tone: "danger" },
};

export const STATUT_MAINTENANCE: Record<MaintenanceStatut, StatusMeta> = {
  signale: { get label() { return tr("materiel.signale", "Signalé"); }, tone: "warning" },
  en_cours: { get label() { return tr("materiel.en_cours", "En cours"); }, tone: "accent" },
  termine: { get label() { return tr("materiel.termine", "Terminé"); }, tone: "success" },
  annule: { get label() { return tr("materiel.annule", "Annulé"); }, tone: "neutral" },
};

export const TYPE_MAINTENANCE: Record<MaintenanceType, StatusMeta> = {
  preventive: { get label() { return tr("materiel.preventive", "Préventive"); }, tone: "info" },
  curative: { get label() { return tr("materiel.reparation_panne", "Réparation (panne)"); }, tone: "danger" },
  upgrade: { get label() { return tr("materiel.mise_a_niveau", "Mise à niveau"); }, tone: "accent" },
  inspection: { get label() { return tr("materiel.inspection", "Inspection"); }, tone: "neutral" },
};

export const STATUT_TRANSFERT: Record<TransfertStatut, StatusMeta> = {
  demande: { get label() { return tr("materiel.demande", "Demandé"); }, tone: "warning" },
  en_transit: { get label() { return tr("materiel.en_transit", "En transit"); }, tone: "accent" },
  recu: { get label() { return tr("materiel.recu", "Reçu"); }, tone: "success" },
  annule: { get label() { return tr("materiel.annule", "Annulé"); }, tone: "neutral" },
};

export const TYPE_CHECKLIST: Record<ChecklistType, StatusMeta> = {
  depart: { get label() { return tr("materiel.etat_au_depart", "État au départ"); }, tone: "info" },
  retour: { get label() { return tr("materiel.etat_au_retour", "État au retour"); }, tone: "accent" },
};

export const ETAT_GENERAL_CHECKLIST: Record<ChecklistEtatGeneral, StatusMeta> = {
  excellent: { get label() { return tr("materiel.excellent", "Excellent"); }, tone: "success" },
  bon: { get label() { return tr("materiel.bon", "Bon"); }, tone: "success" },
  acceptable: { get label() { return tr("materiel.acceptable", "Acceptable"); }, tone: "warning" },
  endommage: { get label() { return tr("materiel.endommage", "Endommagé"); }, tone: "danger" },
};

export type TypeSite = "siege" | "studio" | "agence" | "zone_intervention" | "autre";

export const TYPE_SITE: Record<TypeSite, StatusMeta> = {
  siege: { get label() { return tr("materiel.siege", "Siège"); }, tone: "accent" },
  studio: { get label() { return tr("materiel.studio", "Studio"); }, tone: "info" },
  agence: { get label() { return tr("materiel.agence", "Agence"); }, tone: "success" },
  zone_intervention: { get label() { return tr("materiel.zone_d_intervention", "Zone d'intervention"); }, tone: "warning" },
  autre: { get label() { return tr("materiel.autre", "Autre"); }, tone: "neutral" },
};

export type MissionStatut = "a_venir" | "en_cours" | "captation_terminee" | "post_production" | "livree" | "annulee";

export const STATUT_MISSION: Record<MissionStatut, StatusMeta> = {
  a_venir: { get label() { return tr("materiel.a_venir_3", "À venir"); }, tone: "info" },
  en_cours: { get label() { return tr("materiel.en_cours", "En cours"); }, tone: "accent" },
  captation_terminee: { get label() { return tr("materiel.captation_terminee", "Captation terminée"); }, tone: "warning" },
  post_production: { get label() { return tr("materiel.post_production", "Post-production"); }, tone: "accent" },
  livree: { get label() { return tr("materiel.livree", "Livrée"); }, tone: "success" },
  annulee: { get label() { return tr("materiel.annulee", "Annulée"); }, tone: "neutral" },
};

export type TypePrestation = "photo" | "video" | "evenementiel" | "immobilier" | "autre";

export const TYPE_PRESTATION: Record<TypePrestation, StatusMeta> = {
  photo: { get label() { return tr("materiel.photographie", "Photographie"); }, tone: "info" },
  video: { get label() { return tr("materiel.videographie", "Vidéographie"); }, tone: "accent" },
  evenementiel: { get label() { return tr("materiel.evenementiel", "Événementiel"); }, tone: "warning" },
  immobilier: { get label() { return tr("materiel.immobilier", "Immobilier"); }, tone: "success" },
  autre: { get label() { return tr("materiel.autre", "Autre"); }, tone: "neutral" },
};

export type RoleMission = "responsable" | "photographe" | "videaste" | "assistant" | "regisseur" | "autre";

export const ROLE_MISSION: Record<RoleMission, StatusMeta> = {
  responsable: { get label() { return tr("materiel.responsable", "Responsable"); }, tone: "accent" },
  photographe: { get label() { return tr("materiel.photographe", "Photographe"); }, tone: "info" },
  videaste: { get label() { return tr("materiel.videaste", "Vidéaste"); }, tone: "info" },
  assistant: { get label() { return tr("materiel.assistant", "Assistant"); }, tone: "neutral" },
  regisseur: { get label() { return tr("materiel.regisseur", "Régisseur"); }, tone: "warning" },
  autre: { get label() { return tr("materiel.autre", "Autre"); }, tone: "neutral" },
};

export const STATUS_MAPS = {
  equipement: ETAT_EQUIPEMENT,
  reservation: STATUT_RESERVATION,
  maintenance: STATUT_MAINTENANCE,
  maintenanceType: TYPE_MAINTENANCE,
  transfert: STATUT_TRANSFERT,
  checklistType: TYPE_CHECKLIST,
  checklistEtat: ETAT_GENERAL_CHECKLIST,
  typeSite: TYPE_SITE,
  mission: STATUT_MISSION,
  prestation: TYPE_PRESTATION,
  roleMission: ROLE_MISSION,
} as const;

export type StatusKind = keyof typeof STATUS_MAPS;

/** Libellé + teinte d'une valeur ; valeur inconnue → libellé brut, teinte neutre. */
export function statusMeta(kind: StatusKind, value: string | null | undefined): StatusMeta {
  const map = STATUS_MAPS[kind] as Record<string, StatusMeta>;
  return (value && map[value]) || { label: value || "—", tone: "neutral" };
}

/** Options { value, label } pour un <Select> (dans l'ordre du backend). */
export const options = (kind: StatusKind) =>
  Object.entries(STATUS_MAPS[kind] as Record<string, StatusMeta>).map(([value, m]) => ({ value, label: m.label }));
