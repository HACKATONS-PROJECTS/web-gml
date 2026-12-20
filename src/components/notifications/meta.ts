import { tr } from "@/lib/i18n-core";
import { Award, Briefcase, CalendarDays, FileText, Info, Lightbulb, Newspaper, Settings, type LucideIcon } from "lucide-react";
import type { NotifPriority, NotifType } from "@/lib/api/types";

export const TYPE_META: Record<NotifType, { icon: LucideIcon; label: string; href: string }> = {
  info: { icon: Info, get label() { return tr("labels.notifTypes.info"); }, href: "/" },
  mission: { icon: Briefcase, get label() { return tr("labels.notifTypes.mission"); }, href: "/carte-missions" },
  publication: { icon: Newspaper, get label() { return tr("labels.notifTypes.publication"); }, href: "/actualites" },
  document: { icon: FileText, get label() { return tr("labels.notifTypes.document"); }, href: "/documents" },
  evenement: { icon: CalendarDays, get label() { return tr("labels.notifTypes.evenement"); }, href: "/calendrier" },
  badge: { icon: Award, get label() { return tr("labels.notifTypes.badge"); }, href: "/animation" },
  suggestion: { icon: Lightbulb, get label() { return tr("labels.notifTypes.suggestion"); }, href: "/suggestions" },
  systeme: { icon: Settings, get label() { return tr("labels.notifTypes.systeme"); }, href: "/" },
};

// Barre de couleur : or pour l'information, orange pour l'important, rouge pour l'urgent.
export const PRIORITY_BAR: Record<NotifPriority, string> = {
  info: "bg-accent", important: "bg-orange-500", urgent: "bg-red-600",
};
