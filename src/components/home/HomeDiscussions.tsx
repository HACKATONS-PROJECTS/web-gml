"use client";
import Link from "next/link";
import { useConversations } from "@/lib/useDiscussions";
import { avatarTone, conversationInitials, personInitials } from "@/lib/chat-avatar";
import { useTranslation } from "@/lib/i18n";
import Section from "./Section";

/** Les fils de discussion les plus récents, non lus en tête. */
export default function HomeDiscussions() {
  const { conversations, isLoading } = useConversations();
  const { t, locale } = useTranslation();
  const shown = [...conversations].sort((a, b) => b.unread - a.unread).slice(0, 3);

  const time = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    const dateLocale = locale === "en" ? "en-US" : "fr-FR";
    return d.toDateString() === new Date().toDateString()
      ? d.toLocaleTimeString(dateLocale, { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString(dateLocale, { day: "numeric", month: "short" });
  };

  return (
    <Section title={t("home.discussionsTitle", "Discussions")} href="/discussions" linkLabel={t("nav.discussions", "Discussions")}>
      {isLoading ? (
        <ul className="space-y-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex items-center gap-3 px-2 py-2.5">
              <span className="skeleton size-10 shrink-0 !rounded-full" />
              <span className="flex-1 space-y-2">
                <span className="skeleton block h-3.5 w-2/3" />
                <span className="skeleton block h-3 w-1/2" />
              </span>
            </li>
          ))}
        </ul>
      ) : shown.length === 0 ? (
        <p className="px-2 py-4 text-sm text-soft">{t("home.noDiscussions", "Aucune discussion pour l'instant.")}</p>
      ) : (
        <ul className="space-y-0.5">
          {shown.map((c) => {
            const unread = c.unread;
            const isPrivate = c.kind === "prive";
            return (
              <li key={c.id}>
                <Link href={`/discussions/${c.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-paper">
                  <span
                    className={`grid size-10 shrink-0 place-items-center font-display text-sm font-bold ${isPrivate ? "rounded-full" : "rounded-xl"} ${avatarTone(c.id)}`}
                    aria-hidden
                  >
                    {isPrivate ? personInitials(c.title) : conversationInitials(c.title)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`truncate text-[15px] text-ink ${unread ? "font-semibold" : "font-medium"}`}>{c.title}</span>
                      <span className="shrink-0 text-xs text-soft">{time(c.last?.date ?? c.lastActivity)}</span>
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-2">
                      <span className={`truncate text-sm ${unread ? "text-ink" : "text-soft"}`}>
                        {c.last ? `${c.last.senderName} : ${c.last.text}` : t("home.noMessages", "Aucun message")}
                      </span>
                      {unread > 0 && (
                        <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-accent px-1.5 text-xs font-bold text-white">{unread}</span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
