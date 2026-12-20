"use client";
import { tr } from "@/lib/i18n-core";
import { useState } from "react";
import { ChevronDown, EyeOff, Loader2, MessageSquareReply } from "lucide-react";
import { getErrorMessage } from "@/lib/api/client";
import type { SuggestionItem, SuggestionStatut } from "@/lib/api/suggestions";
import { fmtDate } from "@/lib/format";
import { fmtDateTime } from "@/lib/publications";
import { PROCESS_CHOICES, SUGGESTION_STATUS, authorLabel, suggestionStatus } from "@/lib/suggestions";
import { useProcessSuggestion, useSuggestionDetail } from "@/lib/queries";

/** Une suggestion : sujet, statut, et en dépliant le détail et la réponse de la Direction (+ traitement pour RH / Direction). */
export default function SuggestionCard({ s, canProcess, color }: { s: SuggestionItem; canProcess: boolean; color?: string }) {
  const [open, setOpen] = useState(false);
  const detail = useSuggestionDetail(s.id_suggestion, open);
  const status = suggestionStatus(s.statut);
  const d = detail.data;

  return (
    <article className="card !p-0">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: color ?? "#a8a29e" }} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${status.chip}`}>{status.label}</span>
            {s.categorie_nom && <span className="text-xs font-medium text-soft">{s.categorie_nom}</span>}
          </span>
          <span className="mt-1.5 block text-[17px] font-medium leading-snug text-ink">{s.titre}</span>
          <span className={`mt-1 block text-[15px] leading-relaxed text-soft ${open ? "" : "line-clamp-2"}`}>{s.description}</span>
          <span className="mt-2 flex items-center gap-1.5 text-sm text-soft">
            {s.est_anonyme && <EyeOff size={14} aria-hidden />}
            {authorLabel(s)} · {fmtDate(s.date_creation)}
          </span>
        </span>
        <ChevronDown size={18} aria-hidden className={`mt-1 shrink-0 text-soft transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="space-y-3 border-t border-line px-4 pb-4 pt-3">
          {detail.isPending && <div className="skeleton h-12" />}
          {d && (d.reponse_direction ? (
            <div className="rounded-xl bg-paper p-3.5 ring-1 ring-line">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <MessageSquareReply size={16} aria-hidden /> {d.valide_par_nom ? tr("suggestions.answerFrom", { name: d.valide_par_nom }) : tr("suggestions.answerFromManagement")}
                {d.date_traitement && <span className="font-normal text-soft">· {fmtDateTime(d.date_traitement)}</span>}
              </p>
              <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed text-ink">{d.reponse_direction}</p>
            </div>
          ) : (
            <p className="text-sm text-soft">{tr("suggestions.noAnswerYet")}</p>
          ))}
          {d?.departement_nom && <p className="text-sm text-soft">{tr("suggestions.concernedDept")} <span className="font-medium text-ink">{d.departement_nom}</span></p>}
          {canProcess && d && <ProcessForm id={s.id_suggestion} current={s.statut} reponse={d.reponse_direction ?? ""} />}
        </div>
      )}
    </article>
  );
}

function ProcessForm({ id, current, reponse }: { id: string; current: SuggestionStatut; reponse: string }) {
  const process = useProcessSuggestion();
  const [statut, setStatut] = useState<SuggestionStatut>(current === "nouvelle" ? "en_etude" : current);
  const [text, setText] = useState(reponse);
  return (
    <form
      className="space-y-3 rounded-xl border border-dashed border-accent/50 p-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        process.mutate({ id, statut, reponse: text.trim() });
      }}
    >
      <p className="text-sm font-semibold text-ink">{tr("suggestions.process")}</p>
      <div className="flex flex-wrap gap-1.5">
        {PROCESS_CHOICES.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={statut === c}
            onClick={() => setStatut(c)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors ${statut === c ? SUGGESTION_STATUS[c].chip + " !ring-2" : "bg-white text-soft ring-line hover:text-ink"}`}
          >
            {SUGGESTION_STATUS[c].label}
          </button>
        ))}
      </div>
      <textarea
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="field !text-[15px]"
        aria-label={tr("suggestions.answerAria")}
        placeholder={tr("suggestions.answerPlaceholder")}
      />
      {process.isError && <p role="alert" className="text-sm text-urgent">{getErrorMessage(process.error)}</p>}
      {process.isSuccess && <p role="status" className="text-sm font-medium text-ok">{tr("suggestions.answerPublished")}</p>}
      <div className="flex justify-end">
        <button type="submit" className="btn" disabled={process.isPending || !text.trim()}>
          {process.isPending && <Loader2 size={16} className="animate-spin" aria-hidden />} {tr("suggestions.publishAnswer")}
        </button>
      </div>
    </form>
  );
}
