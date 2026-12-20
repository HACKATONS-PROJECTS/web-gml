"use client";
import { tr } from "@/lib/i18n-core";
import MediaGallery from "./MediaGallery";
import Link from "next/link";
import { CheckCircle2, Heart, MessageCircle, Paperclip, Pin } from "lucide-react";
import type { PublicationItem } from "@/lib/api/social";
import { fmtRelative } from "@/lib/format";
import { PRIORITIES, PUBLICATION_TYPES, initials, publicationHref } from "@/lib/publications";

/** Carte d'une publication dans le fil : catégorie, priorité, état de lecture, auteur et réactions. */
export default function PublicationCard({ p }: { p: PublicationItem }) {
  const type = PUBLICATION_TYPES[p.type_publication];
  const prio = PRIORITIES[p.priorite];
  const TypeIcon = type.icon;
  const unread = p.statut === "publiee" && p.lecture_info?.lue === false;
  const toConfirm = p.confirmation_lecture_requise && !p.lecture_info?.confirmee;

  return (
    <Link
      href={publicationHref(p.id_publication)}
      className="card lift group relative flex gap-4 overflow-hidden !p-4 sm:!p-5"
    >
      <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${prio.bar}`} />

      <span className={`hidden size-11 shrink-0 place-items-center rounded-xl ring-1 sm:grid ${type.tile}`}>
        <TypeIcon size={20} aria-hidden />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-soft">{type.label}</span>
          {prio.badge && <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${prio.badge}`}>{prio.label}</span>}
          {p.est_epinglee && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-soft">
              <Pin size={13} aria-hidden className="rotate-45" /> {tr("news.card.pinned")}
            </span>
          )}
          {p.statut === "brouillon" && <span className="rounded-full bg-paper px-2 py-0.5 text-xs font-semibold text-soft ring-1 ring-line">{tr("labels.docStatus.brouillon.label")}</span>}
          {unread && (
            <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-accent-dark">
              <span className="size-2 rounded-full bg-accent" /> {tr("news.card.unread")}
            </span>
          )}
        </span>

        <span className={`mt-1.5 block text-[17px] leading-snug text-ink ${unread ? "font-semibold" : "font-medium"}`}>{p.titre}</span>
        {p.resume && <span className="mt-1 line-clamp-2 block text-[15px] leading-relaxed text-soft">{p.resume}</span>}

        {p.pieces_jointes && p.pieces_jointes.length > 0 && (
          <div className="mt-2.5" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
            <MediaGallery attachments={p.pieces_jointes} compact />
          </div>
        )}

        {toConfirm && (
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-sm font-medium text-accent-dark ring-1 ring-amber-200">
            <CheckCircle2 size={15} aria-hidden /> {tr("news.card.toConfirm")}
          </span>
        )}

        <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-soft">
          <span className="inline-flex items-center gap-2">
            <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-accent-light overflow-hidden">
              {p.auteur_photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.auteur_photo} alt="" className="size-full object-cover" />
              ) : (
                initials(p.auteur_nom)
              )}
            </span>
            <span className="font-medium text-ink">{p.auteur_nom ?? "Dokoti"}</span>
            {p.date_publication && <span>· {fmtRelative(p.date_publication)}</span>}
          </span>
          {p.departements_noms.length > 0 && (
            <span className="hidden truncate sm:inline">{p.departements_noms.join(", ")}</span>
          )}
          <span className="ml-auto flex items-center gap-3">
            {p.pieces_jointes_count > 0 && (
              <span className="inline-flex items-center gap-1" title={tr("news.card.attachments")}>
                <Paperclip size={15} aria-hidden /> {p.pieces_jointes_count}
              </span>
            )}
            <span className="inline-flex items-center gap-1" title={tr("news.card.comments")}>
              <MessageCircle size={15} aria-hidden /> {p.commentaires_count}
            </span>
            <span className={`inline-flex items-center gap-1 ${p.liked_by_user ? "text-urgent" : ""}`} title={tr("news.card.likes")}>
              <Heart size={15} aria-hidden className={p.liked_by_user ? "fill-current" : ""} /> {p.nb_likes}
            </span>
          </span>
        </span>
      </span>
    </Link>
  );
}
