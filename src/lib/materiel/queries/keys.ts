// Clés de cache React Query. Hiérarchiques : invalider ["materiel","equipements"] invalide listes + détails + historiques.
import type {
  CategorieFilters, EquipementFilters, MaintenanceFilters, ReservationFilters, TransfertFilters,
} from "@/lib/materiel/api/materiel";
import type { MissionFilters } from "@/lib/materiel/api/referentiels";

const M = "materiel" as const;

export const qk = {
  me: ["me"] as const,

  categories: {
    all: [M, "categories"] as const,
    list: (f?: CategorieFilters) => [M, "categories", "list", f ?? {}] as const,
    detail: (id: string) => [M, "categories", "detail", id] as const,
  },
  equipements: {
    all: [M, "equipements"] as const,
    list: (f?: EquipementFilters) => [M, "equipements", "list", f ?? {}] as const,
    listAll: (f?: Omit<EquipementFilters, "page">) => [M, "equipements", "listAll", f ?? {}] as const,
    detail: (id: string) => [M, "equipements", "detail", id] as const,
    history: (id: string) => [M, "equipements", "history", id] as const,
    disponibles: [M, "equipements", "disponibles"] as const,
  },
  reservations: {
    all: [M, "reservations"] as const,
    list: (f?: ReservationFilters) => [M, "reservations", "list", f ?? {}] as const,
    detail: (id: string) => [M, "reservations", "detail", id] as const,
    mine: [M, "reservations", "mine"] as const,
  },
  checklists: {
    all: [M, "checklists"] as const,
    byReservation: (reservationId: string) => [M, "checklists", reservationId] as const,
  },
  transferts: {
    all: [M, "transferts"] as const,
    list: (f?: TransfertFilters) => [M, "transferts", "list", f ?? {}] as const,
    detail: (id: string) => [M, "transferts", "detail", id] as const,
  },
  maintenances: {
    all: [M, "maintenances"] as const,
    list: (f?: MaintenanceFilters) => [M, "maintenances", "list", f ?? {}] as const,
    detail: (id: string) => [M, "maintenances", "detail", id] as const,
  },

  sites: {
    all: ["org", "sites"] as const,
    list: (f?: Record<string, unknown>) => ["org", "sites", "list", f ?? {}] as const,
    detail: (id: string) => ["org", "sites", "detail", id] as const,
    departements: (id: string) => ["org", "sites", "departements", id] as const,
    affiliations: (id: string) => ["org", "sites", "affiliations", id] as const,
    ref: ["ref", "sites"] as const,
  },
  departements: {
    all: ["org", "departements"] as const,
    list: (f?: Record<string, unknown>) => ["org", "departements", "list", f ?? {}] as const,
  },

  missions: {
    all: ["proj", "missions"] as const,
    list: (f?: Record<string, unknown>) => ["proj", "missions", "list", f ?? {}] as const,
    detail: (id: string) => ["proj", "missions", "detail", id] as const,
    team: (id: string) => ["proj", "missions", "team", id] as const,
    map: (f?: Record<string, unknown>) => ["proj", "missions", "map", f ?? {}] as const,
    ref: (f?: MissionFilters) => ["ref", "missions", f ?? {}] as const,
  },
  clients: {
    all: ["proj", "clients"] as const,
  },
};
