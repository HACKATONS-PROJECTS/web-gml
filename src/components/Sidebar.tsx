"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { ADMIN_NAV, NAV_GROUPS, type NavItem } from "@/lib/nav";
import { ADMIN_ACCESS, canAny } from "@/lib/permissions";
import { useLogout, useMe } from "@/lib/queries";
import { useSidebar } from "@/lib/useSidebar";
import { useConversations } from "@/lib/useDiscussions";
import { useTranslation } from "@/lib/i18n";
import Logo from "./Logo";
import DecoArches from "./DecoArches";

export default function Sidebar() {
  const pathname = usePathname();
  const { isOpen, close, isExpanded, toggleExpanded } = useSidebar();
  const { data: me } = useMe();
  const router = useRouter();
  const logout = useLogout();
  const { t } = useTranslation();
  // Messages non lus réels pour l'entrée « Discussions »
  const { totalUnread } = useConversations();

  // Bulle d'aide du mode réduit, rendue hors de la barre pour ne pas créer de défilement horizontal
  // (rattachée à la page et à l'état de la barre : elle disparaît dès que l'un des deux change)
  const tipKey = `${pathname}|${isExpanded}`;
  const [tip, setTooltip] = useState<{ label: string; top: number; left: number; key: string } | null>(null);
  const tooltip = tip?.key === tipKey ? tip : null;

  const showTooltip = (e: React.MouseEvent<HTMLElement>, label: string) => {
    if (isExpanded || window.innerWidth < 1024) return;
    const r = e.currentTarget.getBoundingClientRect();
    setTooltip({ label, top: r.top + r.height / 2, left: r.right + 12, key: tipKey });
  };
  const hideTooltip = () => setTooltip(null);
  const signOut = () => logout.mutate(undefined, { onSettled: () => router.push("/login") });

  const initials = me ? `${me.prenom?.[0] ?? ""}${me.nom?.[0] ?? ""}`.toUpperCase() : "";
  // Libellés visibles : toujours dans le tiroir mobile, selon l'état sur bureau
  const showLabel = isExpanded ? "" : "lg:hidden";

  const isItemVisible = (n: NavItem) => {
    if (!n.permissions || n.permissions.length === 0) return true;
    return canAny(me, n.permissions);
  };

  const renderItem = (n: NavItem) => {
    const active = n.href === "/" || n.href === "/admin" ? pathname === n.href : pathname.startsWith(n.href);
    const Icon = n.icon;
    const badge = n.href === "/discussions" ? (totalUnread > 0 ? (totalUnread > 99 ? "99+" : totalUnread) : undefined) : n.badge;
    const itemLabel = n.translationKey ? t(n.translationKey, n.label) : n.label;
    return (
      <Link
        key={n.href}
        href={n.href}
        aria-current={active ? "page" : undefined}
        aria-label={itemLabel}
        onClick={close}
        onMouseEnter={(e) => showTooltip(e, itemLabel)}
        onMouseLeave={hideTooltip}
        className={`group relative flex min-h-11 items-center gap-3 rounded-full px-3 transition-colors ${
          active ? "" : "hover:bg-white/[0.07]"
        } ${isExpanded ? "" : "lg:justify-center lg:px-0"}`}
      >
        {active && (
          <motion.span
            layoutId="nav-pill"
            aria-hidden
            className="nav-pill absolute inset-0"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          />
        )}
        <span className="relative z-10 shrink-0">
          <Icon size={20} aria-hidden className={active ? "text-white" : "text-white/70 group-hover:text-white"} />
          {!isExpanded && badge !== undefined && (
            <span className="absolute -right-1.5 -top-1 hidden size-2.5 rounded-full bg-accent-light ring-2 ring-ink lg:block" />
          )}
        </span>
        <span className={`relative z-10 flex-1 truncate text-[15px] ${active ? "font-semibold text-white" : "text-white/85 group-hover:text-white"} ${showLabel}`}>
          {itemLabel}
        </span>
        {badge !== undefined && (
          <span
            className={`relative z-10 grid min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold ${
              active ? "bg-white text-accent-dark" : "bg-accent-light text-ink"
            } ${showLabel}`}
          >
            {badge}
          </span>
        )}
      </Link>
    );
  };

  const groupTitle = (label: string, first = false) => (
    <>
      <p className={`px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-white/40 ${first ? "pt-1" : "pt-5"} ${showLabel}`}>{label}</p>
      {!isExpanded && !first && <div aria-hidden className="mx-auto my-3 hidden h-px w-6 bg-white/15 lg:block" />}
    </>
  );

  return (
    <>
      {/* ── Voile du tiroir mobile ── */}
      <div
        aria-hidden="true"
        onClick={close}
        className={`fixed inset-0 z-40 bg-black/55 transition-opacity duration-300 lg:hidden ${
          isOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        aria-label={t("sidebar.mainNavigation", "Navigation principale")}
        className={`sidebar-surface fixed left-0 top-0 z-50 flex h-full w-72 flex-col overflow-hidden px-3 py-4 transition-all duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:translate-x-0
          ${isExpanded ? "lg:w-68" : "lg:w-[4.5rem] lg:px-2"}`}
      >
        <DecoArches className="-bottom-4 -left-8 -z-10 w-[280px] opacity-[0.22]" />

        {/* ── En-tête : logo + réduire (bureau) ou fermer (mobile) ── */}
        <div className={`flex shrink-0 items-center justify-between px-1 pb-4 ${isExpanded ? "" : "lg:flex-col lg:gap-3"}`}>
          {isExpanded ? (
            <Logo className="w-fit" tone="dark" />
          ) : (
            <>
              <Logo className="w-fit lg:hidden" tone="dark" />
              <Link href="/" aria-label={t("sidebar.homeAria", "Accueil GML")} className="hidden size-10 place-items-center rounded-full bg-accent font-display text-sm font-extrabold text-white lg:grid">
                G
              </Link>
            </>
          )}
          <button onClick={close} aria-label={t("sidebar.closeMenu", "Fermer le menu")} className="grid size-9 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white lg:hidden">
            <X size={18} />
          </button>
          <button
            type="button"
            onClick={toggleExpanded}
            onMouseEnter={(e) => showTooltip(e, isExpanded ? t("sidebar.collapseMenu", "Réduire le menu") : t("sidebar.expandMenu", "Agrandir le menu"))}
            onMouseLeave={hideTooltip}
            aria-label={isExpanded ? t("sidebar.collapseMenu", "Réduire le menu") : t("sidebar.expandMenu", "Agrandir le menu")}
            className="hidden size-8 place-items-center rounded-lg text-white/50 hover:bg-white/10 hover:text-white lg:grid"
          >
            {isExpanded ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
          </button>
        </div>

        {/* ── Rubriques par groupe ── */}
        <nav aria-label={t("sidebar.sections", "Rubriques")} onScroll={hideTooltip} className="sidebar-scroll flex flex-1 flex-col gap-0.5 overflow-y-auto overflow-x-hidden">
          {NAV_GROUPS.map((g, i) => {
            const visibleItems = g.items.filter(isItemVisible);
            if (visibleItems.length === 0) return null;
            const groupName = g.translationKey ? t(g.translationKey, g.label) : g.label;
            return (
              <div key={g.label} className="flex flex-col gap-0.5">
                {groupTitle(groupName, i === 0)}
                {visibleItems.map(renderItem)}
              </div>
            );
          })}
          {canAny(me, ADMIN_ACCESS) && (() => {
            const visibleAdminItems = ADMIN_NAV.filter(isItemVisible);
            if (visibleAdminItems.length === 0) return null;
            return (
              <div className="flex flex-col gap-0.5">
                {groupTitle(t("nav.administration", "Administration"))}
                {visibleAdminItems.map(renderItem)}
              </div>
            );
          })()}
        </nav>

        {/* ── Profil et déconnexion ── */}
        <div className={`mt-3 flex shrink-0 items-center gap-2 border-t border-white/10 pt-3 ${isExpanded ? "" : "lg:flex-col"}`}>
          <Link
            href="/profil"
            onClick={close}
            aria-label={t("header.myProfile", "Mon profil")}
            onMouseEnter={(e) => showTooltip(e, me ? `${me.prenom} ${me.nom}` : t("header.myProfile", "Mon profil"))}
            onMouseLeave={hideTooltip}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-white/[0.07]"
          >
            <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold text-accent-light ring-1 ring-accent/40 overflow-hidden">
              {me?.photo_profil ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={me.photo_profil}
                  alt={me ? `${me.prenom} ${me.nom}` : ""}
                  className="size-full object-cover"
                />
              ) : (
                initials
              )}
            </span>
            <span className={`min-w-0 ${showLabel}`}>
              <span className="block truncate text-sm font-semibold text-white">{me ? `${me.prenom} ${me.nom}` : "…"}</span>
              <span className="block truncate text-xs text-white/50">{me?.roles[0]?.designation ?? me?.fonction ?? ""}</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={signOut}
            onMouseEnter={(e) => showTooltip(e, t("sidebar.logout", "Se déconnecter"))}
            onMouseLeave={hideTooltip}
            aria-label={t("sidebar.logout", "Se déconnecter")}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-accent-light"
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      {tooltip &&
        !isExpanded &&
        createPortal(
          <div
            role="tooltip"
            style={{ position: "fixed", top: tooltip.top, left: tooltip.left, transform: "translateY(-50%)" }}
            className="pointer-events-none z-[99999] whitespace-nowrap rounded-lg bg-ink px-3 py-1.5 text-sm font-medium text-white shadow-xl"
          >
            {tooltip.label}
          </div>,
          document.body,
        )}
    </>
  );
}
