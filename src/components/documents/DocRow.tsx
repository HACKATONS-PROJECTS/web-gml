"use client";
import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
import type { DocListItem } from "@/lib/api/documents";
import { docHref, docStatus, fileType } from "@/lib/documents";
import { fmtDate } from "@/lib/format";

/** Ligne de la liste : type de fichier, titre, rattachement, version et statut bien visible. */
export default function DocRow({ d }: { d: DocListItem }) {
  const type = fileType(d.type_fichier);
  const status = docStatus(d.statut);
  const TypeIcon = type.icon;
  const StatusIcon = status.icon;

  return (
    <Link href={docHref(d.id_document)} className="group flex items-center gap-4 rounded-xl px-3 py-3.5 transition-colors hover:bg-paper sm:px-4">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ring-1 sm:size-12 ${type.tile}`}>
        <TypeIcon size={20} aria-hidden />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block font-medium leading-snug text-ink sm:text-[17px]">{d.titre}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-soft">
          {d.categorie_nom && <span className="font-medium text-ink/80">{d.categorie_nom}</span>}
          {d.departement_nom && <span>· {d.departement_nom}</span>}
          <span>· v{d.version_courante}</span>
          <span className="hidden sm:inline">· {d.auteur_nom ?? "—"}, {fmtDate(d.date_modification)}</span>
          {d.nb_commentaires > 0 && (
            <span className="inline-flex items-center gap-1">
              · <MessageCircle size={14} aria-hidden /> {d.nb_commentaires}
            </span>
          )}
        </span>
        {/* Statut sous le titre sur mobile */}
        <span className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 sm:hidden ${status.badge}`}>
          <StatusIcon size={13} aria-hidden /> {status.label}
        </span>
      </span>

      <span className={`hidden shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 sm:inline-flex ${status.badge}`}>
        <StatusIcon size={15} aria-hidden /> {status.label}
      </span>
      <ChevronRight size={18} aria-hidden className="hidden shrink-0 text-soft/50 transition-transform group-hover:translate-x-0.5 sm:block" />
    </Link>
  );
}
