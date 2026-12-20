"use client";
import { tr } from "@/lib/i18n-core";
import { Loader2, Mail, MessageSquare, Phone, Star } from "lucide-react";
import type { UserListItem } from "@/lib/api/types";
import { STATUT, deptColor, fullName } from "@/lib/directory";
import PersonAvatar from "./PersonAvatar";

/** Ouvrir la discussion directe avec la personne (absent sur sa propre fiche). */
export interface ChatAction {
  start: () => void;
  pending: boolean;
  error: string | null;
}

/** Carte d'un collègue : qui, quel rôle, quelle équipe, et le joindre en un geste. */
export default function PersonCard({
  u,
  lead,
  chat,
  onOpen,
}: {
  u: UserListItem;
  lead: boolean;
  chat?: ChatAction;
  onOpen: () => void;
}) {
  const dept = u.departements?.[0];
  const color = deptColor(dept);
  const away = STATUT[u.statut];

  return (
    <div className="card lift group relative flex flex-col !p-0">
      <button type="button" onClick={onOpen} className="flex flex-1 items-start gap-3.5 p-4 text-left">
        <PersonAvatar u={u} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px] font-semibold text-ink">{fullName(u)}</span>
          <span className="mt-0.5 line-clamp-2 block text-[15px] leading-snug text-soft">{u.fonction || "—"}</span>
          <span className="mt-2 flex flex-wrap items-center gap-1.5">
            {dept && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${color.chip}`}>{dept}</span>}
            {lead && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-accent-dark ring-1 ring-amber-200">
                <Star size={11} aria-hidden className="fill-current" /> {tr("labels.missionRoles.responsable")}
              </span>
            )}
            {away && <span className="text-xs font-medium text-soft">{away.label}</span>}
          </span>
        </span>
      </button>
      <div className="flex border-t border-line">
        {u.numero_de_telephone ? (
          <a href={`tel:${u.numero_de_telephone.replace(/\s+/g, "")}`} className="flex min-h-11 flex-1 items-center justify-center gap-2 text-sm font-medium text-soft transition-colors hover:bg-paper hover:text-ink">
            <Phone size={16} aria-hidden /> {tr("directory.call")}
          </a>
        ) : (
          <span className="flex min-h-11 flex-1 items-center justify-center text-sm text-soft/50">{tr("directory.noPhone")}</span>
        )}
        <a href={`mailto:${u.email}`} className="flex min-h-11 flex-1 items-center justify-center gap-2 border-l border-line text-sm font-medium text-soft transition-colors hover:bg-paper hover:text-ink">
          <Mail size={16} aria-hidden /> E-mail
        </a>
        {chat && (
          <button
            type="button"
            onClick={chat.start}
            disabled={chat.pending}
            aria-label={tr("directory.messageTo", { name: fullName(u) })}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 border-l border-line text-sm font-medium text-soft transition-colors hover:bg-paper hover:text-ink disabled:cursor-wait disabled:opacity-60"
          >
            {chat.pending ? <Loader2 size={16} aria-hidden className="animate-spin" /> : <MessageSquare size={16} aria-hidden />} {tr("chat.message")}
          </button>
        )}
      </div>
      {chat?.error && (
        <p role="alert" className="border-t border-line px-4 py-2 text-xs font-medium text-red-700">{chat.error}</p>
      )}
    </div>
  );
}
