"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { AlertCircle, MessageSquare, Plus, RotateCcw, Search, X } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { PHOTOS } from "@/lib/images";
import { getDateLocale, tr } from "@/lib/i18n-core";
import CreateConversationModal from "@/components/chat/CreateConversationModal";
import { KIND_ICON } from "@/components/chat/ChatWindow";
import { useConversations, useMarkRead, type ConversationView } from "@/lib/useDiscussions";
import { KIND_LABEL } from "@/lib/api/discussions";
import { getErrorMessage } from "@/lib/api/client";
import { avatarTone, conversationInitials, personInitials } from "@/lib/chat-avatar";
import { useTranslation } from "@/lib/i18n";

type Filter = "all" | "unread" | "terrain" | "equipes" | "groupes";

const FILTERS: { id: Filter; label: string; match: (c: ConversationView) => boolean }[] = [
  { id: "all", get label() { return tr("chat.filters.all"); }, match: () => true },
  { id: "unread", get label() { return tr("chat.filters.unread"); }, match: (c) => c.unread > 0 },
  { id: "terrain", get label() { return tr("chat.filters.field"); }, match: (c) => c.kind === "mission" || c.kind === "projet" },
  { id: "equipes", get label() { return tr("chat.filters.teams"); }, match: (c) => c.kind === "departement" || c.kind === "site" || c.kind === "entreprise" },
  { id: "groupes", get label() { return tr("chat.filters.groups"); }, match: (c) => c.kind === "groupe" || c.kind === "prive" },
];

/** Heure du jour, « Hier », jour de la semaine ou date courte. */
function shortDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const days = Math.floor((new Date(now.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 86_400_000);
  if (days === 0) return d.toLocaleTimeString(getDateLocale(), { hour: "2-digit", minute: "2-digit" });
  if (days === 1) return tr("chat.yesterday");
  if (days < 7) return d.toLocaleDateString(getDateLocale(), { weekday: "short" });
  return d.toLocaleDateString(getDateLocale(), { day: "numeric", month: "short" });
}

export default function DiscussionsListPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { conversations, totalUnread, isLoading, isError, error, refetch } = useConversations();
  const markRead = useMarkRead();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, conversations.filter(f.match).length])) as Record<Filter, number>,
    [conversations],
  );

  const active = FILTERS.find((f) => f.id === filter)!;
  const q = search.trim().toLowerCase();
  const filtered = conversations.filter(
    (c) =>
      active.match(c) &&
      (!q ||
        [c.title, c.description, c.context ?? "", c.last?.text ?? "", c.last?.senderName ?? "", c.participantNames.join(" ")]
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );

  const open = (id: string) => {
    markRead(id);
    router.push(`/discussions/${id}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        width="max-w-5xl"
        kicker={t("discussionsPage.kicker", "Messagerie d'équipe")}
        title={t("discussionsPage.title", "Espaces d'échanges")}
        description={
          isLoading
            ? t("chat.list.loading")
            : totalUnread > 0
              ? t(totalUnread > 1 ? "chat.list.unreadMany" : "chat.list.unreadOne", { count: totalUnread })
              : t("chat.list.upToDate")
        }
      >
        <button data-dokotia="nouvelle-discussion" type="button" onClick={() => setIsCreateOpen(true)} className="btn">
          <Plus size={16} />
          {t("discussionsPage.newDiscussion", "Nouvelle discussion")}
        </button>
      </PageHeader>

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label={t("chat.list.filterAria")}
            className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {FILTERS.map((item) => {
              const isActive = filter === item.id;
              if (item.id !== "all" && counts[item.id] === 0 && !isActive) return null;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setFilter(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                    isActive ? "border-accent/50 bg-accent/10 font-semibold text-ink" : "border-line bg-white text-soft hover:border-stone-300 hover:text-ink"
                  }`}
                >
                  {item.label}
                  <span className={`text-xs ${isActive ? "text-accent-dark" : "text-stone-400"}`}>{counts[item.id]}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("chat.list.search")}
              aria-label={t("chat.list.search")}
              className="field pl-9 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label={t("common.clearSearch")}
                className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-stone-400 hover:bg-paper hover:text-ink"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <ul className="overflow-hidden rounded-2xl border border-line bg-white" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className={`flex items-center gap-4 px-5 py-4 ${i > 0 ? "border-t border-line" : ""}`}>
                <span className="skeleton size-12 shrink-0 !rounded-2xl" />
                <span className="flex-1 space-y-2">
                  <span className="skeleton block h-4 w-1/2" />
                  <span className="skeleton block h-3.5 w-3/4" />
                </span>
              </li>
            ))}
          </ul>
        ) : isError ? (
          <div className="card flex flex-col items-center px-6 py-12 text-center">
            <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-red-50 text-urgent">
              <AlertCircle size={20} />
            </div>
            <p className="text-sm font-semibold text-ink">{t("chat.list.loadError")}</p>
            <p className="mt-1 max-w-sm text-sm text-soft">{getErrorMessage(error)}</p>
            <button type="button" onClick={() => refetch()} className="btn-ghost mt-4 !w-auto">
              <RotateCcw size={15} /> {t("common.retry")}
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card flex flex-col items-center justify-center px-6 py-12 text-center">
            {conversations.length === 0 ? (
              <div className="relative mb-4 aspect-[16/9] w-full max-w-xs overflow-hidden rounded-2xl">
                <Image src={PHOTOS.team.src} alt={PHOTOS.team.alt} fill sizes="320px" className="object-cover object-[50%_30%]" />
              </div>
            ) : (
              <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-paper text-stone-500">
                <MessageSquare size={20} />
              </div>
            )}
            <p className="text-sm font-semibold text-ink">
              {conversations.length === 0 ? t("chat.list.emptyTitle") : t("chat.list.noResults")}
            </p>
            <p className="mt-1 max-w-sm text-sm text-soft">
              {conversations.length === 0
                ? t("chat.list.emptyText")
                : t("chat.list.tryOther")}
            </p>
            {conversations.length === 0 && (
              <button type="button" onClick={() => setIsCreateOpen(true)} className="btn mt-4">
                <Plus size={16} />
                {t("discussionsPage.newDiscussion")}
              </button>
            )}
          </div>
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(1,22,39,0.04)]">
            {filtered.map((c, i) => {
              const TypeIcon = KIND_ICON[c.kind];
              const isUnread = c.unread > 0;
              const isPrivate = c.kind === "prive";
              return (
                <li key={c.id} className={i > 0 ? "border-t border-line" : ""}>
                  <button
                    type="button"
                    onClick={() => open(c.id)}
                    className="group relative flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-paper/70 focus-visible:bg-paper/70 focus-visible:outline-none sm:gap-4 sm:px-5 sm:py-4"
                  >
                    {isUnread && <span aria-hidden className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-accent" />}

                    <div className="relative shrink-0">
                      <div
                        className={`grid size-12 place-items-center font-display text-base font-bold tracking-wide ${
                          isPrivate ? "rounded-full" : "rounded-2xl"
                        } ${avatarTone(c.id)}`}
                        aria-hidden
                      >
                        {isPrivate ? personInitials(c.title) : conversationInitials(c.title)}
                      </div>
                      {!isPrivate && (
                        <span
                          className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full border-2 border-white bg-white text-soft shadow-sm"
                          title={KIND_LABEL[c.kind]}
                        >
                          <TypeIcon size={11} strokeWidth={2.4} />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className={`truncate text-[15px] text-ink ${isUnread ? "font-bold" : "font-semibold"}`}>{c.title}</p>
                        <time className={`shrink-0 text-xs ${isUnread ? "font-semibold text-accent-dark" : "text-stone-400"}`}>
                          {shortDate(c.last?.date ?? c.lastActivity)}
                        </time>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-3">
                        <p className={`min-w-0 truncate text-sm ${isUnread ? "text-ink" : "text-soft"}`}>
                          {c.last ? (
                            <>
                              {!isPrivate || c.last.senderName === "Vous" ? <span className="font-medium">{c.last.senderName} : </span> : null}
                              {c.last.text}
                            </>
                          ) : (
                            <span className="italic text-stone-400">{t("chat.list.noMessage")}</span>
                          )}
                        </p>
                        {isUnread && (
                          <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-ink px-1.5 text-xs font-bold text-white">
                            {c.unread > 99 ? "99+" : c.unread}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex min-w-0 items-center gap-2 text-xs text-stone-500">
                        <span className="inline-flex shrink-0 items-center gap-1">
                          <TypeIcon size={12} aria-hidden /> {KIND_LABEL[c.kind]}
                        </span>
                        {c.context && c.context !== c.title && (
                          <>
                            <span className="text-stone-300">·</span>
                            <span className="truncate">{c.context.replace(/^[^:]+:\s*/, "")}</span>
                          </>
                        )}
                        {!isPrivate && (
                          <span className="ml-auto hidden shrink-0 sm:inline">
                            {c.participantCount} membre{c.participantCount > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <CreateConversationModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={(id) => router.push(`/discussions/${id}`)}
        existing={conversations}
      />
    </div>
  );
}
