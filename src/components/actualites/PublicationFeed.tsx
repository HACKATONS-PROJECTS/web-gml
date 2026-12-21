"use client";
import { useState } from "react";
import { Plus, Search, X } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import QueryBoundary from "@/components/QueryBoundary";
import type { PublicationItem, PublicationType } from "@/lib/api/social";
import { can } from "@/lib/permissions";
import { PUBLICATION_TYPES, TYPE_ORDER } from "@/lib/publications";
import { useMe, useAllPublications } from "@/lib/queries";
import { useDebounced } from "@/lib/useDebounced";
import { useTranslation } from "@/lib/i18n";
import PublicationCard from "./PublicationCard";
import PublishModal from "./PublishModal";
import { TablePager, usePaged } from "@/components/TablePager";

type Tab = PublicationType | "" | "brouillon";

/** Fil des actualités et notes de service : filtres par catégorie, recherche, non lues, brouillons. */
export default function PublicationFeed() {
  const { data: me } = useMe();
  const { t } = useTranslation();
  const canWrite = can(me, "social.create");
  const [tab, setTab] = useState<Tab>("");
  const [search, setSearch] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const q = useDebounced(search.trim());

  const drafts = tab === "brouillon";
  const list = useAllPublications({ type: drafts ? "" : tab, statut: drafts ? "brouillon" : "publiee", search: q || undefined });

  const tabs: { id: Tab; label: string }[] = [
    { id: "", label: t("news.all", "Tout") },
    ...TYPE_ORDER.map((tItem) => ({ id: tItem as Tab, label: PUBLICATION_TYPES[tItem].filter })),
    ...(canWrite ? [{ id: "brouillon" as Tab, label: t("news.myDrafts", "Mes brouillons") }] : []),
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        kicker={t("news.kicker", "Communication officielle")}
        title={t("news.title", "Actualités et notes de service")}
        width="max-w-4xl"
        description={t("news.description", "Les consignes, annonces et mots de la Direction, datés et signés, consultables à tout moment.")}
      >
        {canWrite && (
          <button data-gmlia="publier" type="button" className="btn" onClick={() => setPublishing(true)}>
            <Plus size={17} strokeWidth={2.2} aria-hidden /> {t("news.publish", "Publier")}
          </button>
        )}
      </PageHeader>

      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 sm:px-6 lg:px-8">
        {/* ── Filtres ── */}
        <div className="space-y-3">
          <div className="relative">
            <Search size={18} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("news.searchPlaceholder", "Rechercher une note, un auteur…")}
              aria-label={t("news.searchPlaceholder", "Rechercher une publication")}
              className="field !min-h-12 !rounded-xl !pl-11 !text-[15px]"
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} aria-label={t("common.clearSearch")} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-soft hover:bg-paper">
                <X size={16} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div role="tablist" aria-label={t("documents.categories")} className="-mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
              {tabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id || "all"}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      active ? "bg-ink text-white" : "bg-white text-soft ring-1 ring-line hover:text-ink hover:ring-stone-300"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm font-medium text-soft">
              <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} className="size-4 accent-[#2b66a6]" />
              {t("news.unreadOnly", "Non lues")}
            </label>
          </div>
        </div>

        {/* ── Fil ── */}
        <QueryBoundary query={list}>
          {(all) => (
            <Feed all={all} unreadOnly={unreadOnly} drafts={drafts} q={q} resetKey={`${tab}|${q}|${unreadOnly}`} />
          )}
        </QueryBoundary>
      </div>

      {canWrite && <PublishModal open={publishing} onClose={() => setPublishing(false)} canPublish={can(me, "social.publish")} canPin={can(me, "social.pin")} />}
    </div>
  );
}

/** Fil des publications : filtre « non lues » et compteurs sur l'ensemble des résultats, affichage paginé. */
function Feed({ all, unreadOnly, drafts, q, resetKey }: { all: PublicationItem[]; unreadOnly: boolean; drafts: boolean; q: string; resetKey: string }) {
  const { t } = useTranslation();
  const filtered = unreadOnly ? all.filter((p) => p.lecture_info?.lue === false) : all;
  const toConfirm = all.filter((p) => p.confirmation_lecture_requise && !p.lecture_info?.confirmee).length;
  const paged = usePaged(filtered, resetKey);
  if (!filtered.length) {
    return (
      <div className="card py-12 text-center">
        <p className="font-medium text-ink">{drafts ? t("news.feed.noDrafts") : q ? t("news.feed.noResultsFor", { q }) : t("news.feed.emptyC")}</p>
        <p className="mt-1 text-sm text-soft">{unreadOnly ? t("news.feed.allRead") : t("news.feed.willAppear")}</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {toConfirm > 0 && !drafts && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-[15px] text-accent-dark ring-1 ring-amber-200">
          {toConfirm > 1
            ? t("notices.news.confirmNoticePlural", { count: toConfirm }, `${toConfirm} consignes demandent une confirmation de lecture.`)
            : t("notices.news.confirmNoticeSingular", { count: toConfirm }, `${toConfirm} consigne demande une confirmation de lecture.`)}
        </p>
      )}
      {paged.pageItems.map((p) => (
        <PublicationCard key={p.id_publication} p={p} />
      ))}
      <TablePager page={paged.page} pages={paged.pages} total={paged.total} onChange={paged.setPage} className="card !py-3" />
      <p className="pt-1 text-center text-sm text-soft">
        {filtered.length} publication{filtered.length > 1 ? "s" : ""}
      </p>
    </div>
  );
}
