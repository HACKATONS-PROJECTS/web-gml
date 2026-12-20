"use client";
import { tr } from "@/lib/i18n-core";
import type { EvenementItem } from "@/lib/api/calendar";
import { eventType, fmtTime } from "@/lib/calendar";

/** Événement dans une case du calendrier : heure + titre, couleur du type. */
export default function EventChip({ e, onOpen, compact = false }: { e: EvenementItem; onOpen: () => void; compact?: boolean }) {
  const t = eventType(e.type_evenement);
  const cancelled = e.statut === "annule";
  return (
    <button
      type="button"
      onClick={onOpen}
      title={e.titre}
      className={`block w-full rounded-lg px-2 py-1.5 text-left ring-1 transition-[filter] hover:brightness-95 ${t.chip} ${cancelled ? "opacity-60 line-through" : ""}`}
    >
      <span className={`block text-xs font-semibold ${compact ? "truncate" : ""}`}>
        {e.est_journee_entiere ? tr("labels.time.allDay") : fmtTime(e.date_debut)}
        {e.est_en_cours && <span className="ml-1.5 rounded bg-white/70 px-1 text-[0.7rem] font-bold uppercase">{tr("calendar.items.ongoingShort")}</span>}
      </span>
      <span className={`block text-sm font-medium leading-snug ${compact ? "truncate" : "line-clamp-3"}`}>{e.titre}</span>
    </button>
  );
}
