"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Building2, CalendarClock, Compass, FolderTree, LayoutDashboard, Package, Truck, Wrench, type LucideIcon } from "lucide-react";
import { PERM } from "@/lib/materiel/permissions";
import { usePermissions } from "@/lib/materiel/queries";
import { cn } from "@/lib/materiel/cn";
import { tr } from "@/lib/i18n-core";

type Item = { href: string; label: string; icon: LucideIcon; anyOf: readonly string[] };

const ITEMS: Item[] = [
  { href: "/materiel", get label() { return tr("materiel.tableau_de_bord", "Tableau de bord"); }, icon: LayoutDashboard, anyOf: [PERM.VIEW] },
  { href: "/materiel/equipements", get label() { return tr("materiel.equipements", "Équipements"); }, icon: Package, anyOf: [PERM.VIEW] },
  { href: "/materiel/reservations", get label() { return tr("materiel.reservations", "Réservations"); }, icon: CalendarClock, anyOf: [PERM.VIEW] },
  { href: "/materiel/missions", get label() { return tr("materiel.missions", "Missions"); }, icon: Compass, anyOf: [PERM.MISSIONS_VIEW, PERM.VIEW] },
  { href: "/materiel/maintenances", get label() { return tr("materiel.maintenances", "Maintenances"); }, icon: Wrench, anyOf: [PERM.VIEW] },
  { href: "/materiel/transferts", get label() { return tr("materiel.transferts", "Transferts"); }, icon: Truck, anyOf: [PERM.TRANSFERS] },
  { href: "/materiel/categories", get label() { return tr("materiel.categories", "Catégories"); }, icon: FolderTree, anyOf: [PERM.VIEW] },
  { href: "/materiel/sites", get label() { return tr("materiel.sites", "Sites"); }, icon: Building2, anyOf: [PERM.ORGANIZATION_VIEW, PERM.VIEW] },
  { href: "/materiel/rapports", get label() { return tr("materiel.rapports", "Rapports"); }, icon: BarChart3, anyOf: [PERM.VIEW] },
];

/** Sous-navigation du module matériel : défile horizontalement sur téléphone, n'affiche que les rubriques autorisées. */
export function MaterielSubNav() {
  const pathname = usePathname();
  const { canAny } = usePermissions();
  const items = ITEMS.filter((i) => canAny(i.anyOf));

  return (
    <nav aria-label={tr("materiel.rubriques_du_materiel", "Rubriques du matériel")} className="-mx-1 overflow-x-auto pb-1">
      <ul className="flex min-w-max gap-1.5 px-1">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/materiel" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                  active ? "bg-accent text-white shadow-sm" : "bg-surface text-fg-muted ring-1 ring-border hover:bg-surface-3 hover:text-fg",
                )}
              >
                <Icon size={16} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
