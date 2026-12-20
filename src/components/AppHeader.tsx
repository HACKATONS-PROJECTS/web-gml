"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "@/lib/useSidebar";
import { NAV, ADMIN_NAV } from "@/lib/nav";
import { useMe } from "@/lib/queries";
import { useTranslation } from "@/lib/i18n";
import { SearchButton } from "./SearchModal";
import NotificationBell from "./notifications/NotificationBell";
import LanguageSwitcher from "./LanguageSwitcher";

/** Barre supérieure : transparente sur l'accueil au repos, devient opaque au scroll ; opaque fixe sur toutes les autres pages. */
export default function AppHeader() {
  const { isExpanded } = useSidebar();
  const pathname = usePathname();
  const { data: me } = useMe();
  const { t } = useTranslation();
  const [isScrolled, setIsScrolled] = useState(false);
  const isHome = pathname === "/";

  useEffect(() => {
    if (!isHome) {
      setIsScrolled(false);
      return;
    }
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  const current = [...NAV, ...ADMIN_NAV].find((n) =>
    n.href === "/" || n.href === "/admin" ? pathname === n.href : pathname.startsWith(n.href),
  );
  const PageIcon = current?.icon;
  const initials = me ? `${me.prenom?.[0] ?? ""}${me.nom?.[0] ?? ""}`.toUpperCase() : "";

  // Sur l'accueil en haut de page uniquement : en-tête transparent
  const isTransparent = isHome && !isScrolled;

  return (
    <header
      className={`fixed top-0 right-0 z-30 flex h-16 items-center justify-between gap-3 px-4 transition-[left,box-shadow,border-color,background-color] duration-300 sm:px-6 lg:px-8 ${
        isExpanded ? "left-0 lg:left-68" : "left-0 lg:left-[4.5rem]"
      } ${
        isTransparent
          ? "border-b border-transparent bg-transparent shadow-none"
          : "border-b border-white/10 bg-ink/95 shadow-[0_1px_8px_-2px_rgba(1,22,39,0.35)] backdrop-blur-sm"
      }`}
    >
      {/* ── Gauche : logo (mobile) + rubrique courante ── */}
      <div className="flex min-w-0 items-center gap-2.5">
        <Link
          href="/"
          aria-label={t("sidebar.homeAria")}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-extrabold text-white lg:hidden"
        >
          G
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          {PageIcon && (
            <PageIcon
              size={18}
              aria-hidden
              className={`hidden shrink-0 sm:block transition-colors duration-200 ${
                "text-sky-300"
              }`}
            />
          )}
          <span
            className={`truncate font-display text-base font-semibold transition-colors duration-200 ${
              "text-white"
            }`}
          >
            {current?.translationKey ? t(current.translationKey, current.label) : current?.label ?? t("header.intranet", "Intranet")}
          </span>
        </div>
      </div>

      {/* ── Droite : recherche, notifications, langue, profil ── */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <SearchButton
          className="!border-white/20 !bg-white/5 !text-white hover:!bg-white/10 hover:!border-accent-light/60"
        />
        <NotificationBell
          className="!border-white/20 !bg-white/5 !text-white hover:!bg-white/10 hover:!border-accent-light/60"
        />
        <LanguageSwitcher
          className="!border-white/20 !bg-white/5 !text-white hover:!bg-white/10 hover:!border-accent-light/60"
        />
        {me ? (
          <Link
            href="/profil"
            title={t("header.myProfile", "Mon profil")}
            className={`group flex items-center gap-2.5 rounded-xl p-1 transition-colors sm:pr-3 ${
              "hover:bg-white/10"
            }`}
          >
            <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white ring-1 ring-white/20">
              <span className="relative size-full rounded-full overflow-hidden flex items-center justify-center">
                {me.photo_profil ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={me.photo_profil}
                    alt={`${me.prenom} ${me.nom}`}
                    className="size-full object-cover"
                  />
                ) : (
                  initials
                )}
              </span>
              <span aria-label={t("header.online", "En ligne")} className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-ink" />
            </span>
            <span className="hidden text-left xl:block">
              <span
                className={`block text-sm font-semibold leading-tight transition-colors duration-200 ${
                  "text-white"
                }`}
              >
                {me.prenom} {me.nom}
              </span>
              <span
                className={`block text-xs leading-tight transition-colors duration-200 ${
                  "text-white/70"
                }`}
              >
                {me.fonction || me.departements?.[0] || t("header.defaultRole", "Collaborateur")}
              </span>
            </span>
          </Link>
        ) : (
          <div className="size-9 animate-pulse rounded-full bg-paper" />
        )}
      </div>
    </header>
  );
}
