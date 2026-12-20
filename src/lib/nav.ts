import {
  Building2,
  CalendarDays,
  Contact,
  FileText,
  FolderKanban,
  Handshake,
  KeyRound,
  LayoutDashboard,
  Lightbulb,
  MapPinned,
  MessageSquare,
  Newspaper,
  Package,
  ShieldCheck,
  Trophy,
  UserCog,
  type LucideIcon,
} from "lucide-react";
import { ADMIN_ACCESS, ADMIN_SECTIONS } from "@/lib/permissions";

export type NavItem = {
  readonly href: string;
  readonly label: string;
  readonly translationKey?: string;
  readonly icon: LucideIcon;
  readonly badge?: number;
  readonly permissions?: readonly string[];
};

export type NavGroup = {
  readonly label: string;
  readonly translationKey?: string;
  readonly items: readonly NavItem[];
};

// Rubriques de l'intranet Dokoti, regroupées par usage pour garder une navigation courte et lisible.
export const NAV_GROUPS: readonly NavGroup[] = [
  {
    label: "Au quotidien",
    translationKey: "nav.groups.daily",
    items: [
      { href: "/", label: "Accueil", translationKey: "nav.home", icon: LayoutDashboard },
      { href: "/actualites", label: "Actualités & notes", translationKey: "nav.news", icon: Newspaper, badge: 3, permissions: ["social.view"] },
      { href: "/discussions", label: "Discussions", translationKey: "nav.discussions", icon: MessageSquare },
      { href: "/calendrier", label: "Calendrier", translationKey: "nav.calendar", icon: CalendarDays, permissions: ["calendar.view"] },
      { href: "/carte-missions", label: "Carte des missions", translationKey: "nav.missionMap", icon: MapPinned, badge: 2, permissions: ["missions.view"] },
      { href: "/projets", label: "Projets", translationKey: "nav.projects", icon: FolderKanban, permissions: ["projects.view"] },
    ],
  },
  {
    label: "Ressources",
    translationKey: "nav.groups.resources",
    items: [
      { href: "/documents", label: "Documents", translationKey: "nav.documents", icon: FileText, permissions: ["documents.view"] },
      { href: "/annuaire", label: "Annuaire", translationKey: "nav.directory", icon: Contact, permissions: ["users.view"] },
      { href: "/partage", label: "Espace de partage", translationKey: "nav.shareSpace", icon: FolderKanban, permissions: ["documents.view"] },
      { href: "/materiel", label: "Matériel & parc", translationKey: "nav.equipment", icon: Package, permissions: ["equipment.view"] },
    ],
  },
  {
    label: "Vie d’équipe",
    translationKey: "nav.groups.teamLife",
    items: [
      { href: "/suggestions", label: "Boîte à suggestions", translationKey: "nav.suggestions", icon: Lightbulb, permissions: ["suggestions.view"] },
      { href: "/animation", label: "Animation", translationKey: "nav.animation", icon: Trophy, permissions: ["gamification.view"] },
    ],
  },
];

export const NAV: readonly NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

// Section visible pour les profils ayant un droit d'administration.
export const ADMIN_NAV: readonly NavItem[] = [
  { href: "/admin", label: "Vue d’ensemble", translationKey: "nav.adminOverview", icon: ShieldCheck, permissions: ADMIN_ACCESS },
  {
    href: "/admin/utilisateurs",
    label: "Utilisateurs",
    translationKey: "nav.adminUsers",
    icon: UserCog,
    permissions: ADMIN_SECTIONS.utilisateurs,
  },
  {
    href: "/admin/roles",
    label: "Rôles & droits",
    translationKey: "nav.adminRoles",
    icon: KeyRound,
    permissions: ADMIN_SECTIONS.roles,
  },
  {
    href: "/admin/organisation",
    label: "Sites & Départements",
    translationKey: "nav.adminOrg",
    icon: Building2,
    permissions: ADMIN_SECTIONS.organisation,
  },
  {
    href: "/admin/projets",
    label: "Projets",
    translationKey: "nav.adminProjects",
    icon: FolderKanban,
    permissions: ADMIN_SECTIONS.projets,
  },
  {
    href: "/admin/clients",
    label: "Clients",
    translationKey: "nav.adminClients",
    icon: Handshake,
    permissions: ADMIN_SECTIONS.clients,
  },
  {
    href: "/admin/missions",
    label: "Missions",
    translationKey: "nav.adminMissions",
    icon: MapPinned,
    permissions: ADMIN_SECTIONS.missions,
  },
  {
    href: "/admin/materiel",
    label: "Matériel & Parc",
    translationKey: "nav.adminEquipment",
    icon: Package,
    permissions: ADMIN_SECTIONS.materiel,
  },
  {
    href: "/admin/animation",
    label: "Animation & Défis",
    translationKey: "nav.adminAnimation",
    icon: Trophy,
    permissions: ADMIN_SECTIONS.animation,
  },
];
