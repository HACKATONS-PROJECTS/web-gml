"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MapPinned, Menu, MessageSquare, Newspaper } from "lucide-react";
import { useSidebar } from "@/lib/useSidebar";
import { useTranslation } from "@/lib/i18n";

// Les quatre rubriques les plus utilisées sur le terrain ; « Menu » ouvre le tiroir avec toutes les autres.
const TABS = [
  { href: "/", label: "Accueil", translationKey: "mobile.home", icon: LayoutDashboard },
  { href: "/actualites", label: "Actualités", translationKey: "mobile.news", icon: Newspaper },
  { href: "/carte-missions", label: "Missions", translationKey: "mobile.missions", icon: MapPinned },
  { href: "/discussions", label: "Discussions", translationKey: "mobile.discussions", icon: MessageSquare },
] as const;

/** Barre d'onglets fixe en bas de l'écran, sur téléphone et tablette (< lg). */
export default function MobileTabBar() {
  const pathname = usePathname();
  const { open } = useSidebar();
  const { t } = useTranslation();

  const item = "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors";

  return (
    <nav
      aria-label={t("mobile.quickNav")}
      className="fixed inset-x-0 bottom-0 z-45 flex border-t border-white/10 bg-ink/97 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
    >
      {TABS.map(({ href, label, translationKey, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        const tabLabel = t(translationKey, label);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`${item} ${active ? "text-white" : "text-white/60"}`}>
            <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${active ? "bg-accent" : ""}`}>
              <Icon size={20} aria-hidden strokeWidth={active ? 2.2 : 1.8} />
            </span>
            {tabLabel}
          </Link>
        );
      })}
      <button type="button" onClick={open} className={`${item} text-white/60`}>
        <span className="grid h-7 w-12 place-items-center rounded-full">
          <Menu size={20} aria-hidden strokeWidth={1.8} />
        </span>
        {t("mobile.menu", "Menu")}
      </button>
    </nav>
  );
}
