"use client";
import { tr } from "@/lib/i18n-core";
import { useState } from "react";
import { CheckCircle2, Circle, Clock, Loader2, MessageSquareText, Pencil, Play, ShieldCheck, Trash2, Undo2, X } from "lucide-react";
import Modal from "@/components/admin/Modal";
import ConfirmModal from "@/components/admin/ConfirmModal";
import { getErrorMessage } from "@/lib/api/client";
import type { Tache, TacheStatut } from "@/lib/api/taches";
import { fmtMissionTime } from "@/lib/missions";
import { useDeclarerTache, useDeleteTache, useDemarrerTache, useRefuserTache, useValiderTache } from "@/lib/queries";

// Couleurs de statut (l'or reste réservé aux actions)
export const TACHE_STATUS: Record<TacheStatut, { label: string; chip: string; dot: string }> = {
  a_faire: { get label() { return tr("tasks.status.a_faire"); }, chip: "bg-stone-100 text-stone-700 ring-stone-200", dot: "bg-stone-400" },
  en_cours: { get label() { return tr("tasks.status.en_cours"); }, chip: "bg-sky-50 text-sky-800 ring-sky-200", dot: "bg-sky-500" },
  a_valider: { get label() { return tr("tasks.status.a_valider"); }, chip: "bg-violet-50 text-violet-800 ring-violet-200", dot: "bg-violet-500" },
  terminee: { get label() { return tr("tasks.status.terminee"); }, chip: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" },
};

export function TacheBadge({ statut }: { statut: TacheStatut }) {
  const s = TACHE_STATUS[statut] ?? TACHE_STATUS.a_faire;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${s.chip}`}>
      <span className={`size-2 rounded-full ${s.dot}`} aria-hidden /> {s.label}
    </span>
  );
}

/** Avancement « 1/3 parts terminées » et une pastille par personne affectée. */
function Avancement({ t }: { t: Tache }) {
  if (!t.affectations.length) return <p className="text-xs italic text-soft">{tr("tasks.nobodyAssigned")}</p>;
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-soft">
        {tr("tasks.progress", { done: t.nb_declarees, total: t.nb_affectes })}
      </p>
      <ul className="flex flex-wrap gap-1.5">
        {t.affectations.map((a) => (
          <li
            key={a.id_affectation}
            title={a.declare_terminee_le ? `${tr("tasks.doneOn", { date: fmtMissionTime(a.declare_terminee_le) })}${a.commentaire ? ` — ${a.commentaire}` : ""}` : tr("tasks.status.en_cours")}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs ring-1 ${
              a.declare_terminee_le ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-white text-ink ring-line"
            }`}
          >
            {a.declare_terminee_le ? <CheckCircle2 size={13} aria-hidden /> : <Circle size={13} aria-hidden className="text-soft" />}
            {a.utilisateur_nom}
            {a.commentaire && <MessageSquareText size={12} aria-label={tr("tasks.comment")} className="text-soft" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

type Dialog = null | "declarer" | "refuser" | "supprimer";

/**
 * Carte d'une tâche : statut, avancement par personne et actions selon le rôle de la personne connectée
 * (« J'ai terminé » pour une personne affectée, Valider / Refuser pour le chef, Modifier / Supprimer pour qui gère).
 */
export function TacheCard({ t, showContext = false, onEdit }: { t: Tache; showContext?: boolean; onEdit?: (t: Tache) => void }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const demarrer = useDemarrerTache();
  const valider = useValiderTache();
  const remove = useDeleteTache();
  const error = demarrer.error ?? valider.error;

  const maPart = t.ma_part;
  const peutDeclarer = maPart && !maPart.declare_terminee_le && t.statut !== "terminee";

  return (
    <article className="rounded-xl border border-line bg-white p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <TacheBadge statut={t.statut} />
            {t.echeance && (
              <span className="inline-flex items-center gap-1 text-xs text-soft">
                <Clock size={13} aria-hidden /> {fmtMissionTime(t.echeance)}
              </span>
            )}
          </div>
          <h3 className="mt-1.5 font-semibold leading-snug text-ink">{t.titre}</h3>
          {showContext && (t.mission_reference || t.projet_nom) && (
            <p className="text-xs text-soft">
              {t.mission_reference ? `${t.mission_reference} · ${t.mission_titre ?? ""}` : t.projet_nom}
              {t.chef_nom && <> · {tr("tasks.lead", { name: t.chef_nom })}</>}
            </p>
          )}
          {t.description && <p className="mt-1 whitespace-pre-line text-sm text-soft">{t.description}</p>}
        </div>
        {t.peut_gerer && (
          <div className="flex shrink-0 gap-1">
            {onEdit && (
              <button type="button" onClick={() => onEdit(t)} className="grid size-8 place-items-center rounded-lg text-soft hover:bg-paper hover:text-ink" aria-label={tr("tasks.edit")} title={tr("tasks.editAssign")}>
                <Pencil size={15} />
              </button>
            )}
            <button type="button" onClick={() => setDialog("supprimer")} className="grid size-8 place-items-center rounded-lg text-soft hover:bg-red-50 hover:text-urgent" aria-label={tr("tasks.delete")} title={tr("common.delete")}>
              <Trash2 size={15} />
            </button>
          </div>
        )}
      </div>

      <div className="mt-2.5">
        <Avancement t={t} />
      </div>

      {t.statut === "en_cours" && t.motif_refus && t.refusee_le && (
        <p className="mt-2.5 flex gap-2 rounded-lg bg-amber-50 p-2.5 text-sm text-amber-900 ring-1 ring-amber-200">
          <Undo2 size={15} aria-hidden className="mt-0.5 shrink-0" />
          <span><span className="font-semibold">{tr("tasks.toRedo")}</span> {t.motif_refus}</span>
        </p>
      )}
      {t.statut === "terminee" && t.validee_par_nom && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-800">
          <ShieldCheck size={14} aria-hidden /> {tr("tasks.validatedBy", { name: t.validee_par_nom })}{t.validee_le && <> {tr("tasks.onDate", { date: fmtMissionTime(t.validee_le) })}</>}
        </p>
      )}
      {maPart?.declare_terminee_le && t.statut !== "terminee" && (
        <p className="mt-2.5 text-xs text-soft">{t.statut === "a_valider" ? tr("tasks.waitingLead") : tr("tasks.waitingOthers")}</p>
      )}

      {(peutDeclarer || t.peut_valider) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {peutDeclarer && t.statut === "a_faire" && (
            <button type="button" className="btn-ghost !w-auto" disabled={demarrer.isPending} onClick={() => demarrer.mutate(t.id_tache)}>
              {demarrer.isPending ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Play size={15} aria-hidden />} {tr("tasks.start")}
            </button>
          )}
          {peutDeclarer && (
            <button type="button" className="btn" onClick={() => setDialog("declarer")}>
              <CheckCircle2 size={16} aria-hidden /> {tr("tasks.iFinished")}
            </button>
          )}
          {t.peut_valider && (
            <>
              <button type="button" className="btn" disabled={valider.isPending} onClick={() => valider.mutate(t.id_tache)}>
                {valider.isPending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <ShieldCheck size={16} aria-hidden />} {tr("tasks.validate")}
              </button>
              <button type="button" className="btn-ghost !w-auto" onClick={() => setDialog("refuser")}>
                <X size={15} aria-hidden /> {tr("tasks.refuse")}
              </button>
            </>
          )}
        </div>
      )}
      {error && <p role="alert" className="mt-2 rounded-lg bg-red-50 p-2.5 text-sm text-urgent ring-1 ring-red-200">{getErrorMessage(error)}</p>}

      {/* Montée seulement quand elle s'ouvre : le texte et l'erreur repartent de zéro */}
      {(dialog === "declarer" || dialog === "refuser") && (
        <TexteModal onClose={() => setDialog(null)} tache={t} mode={dialog} />
      )}
      <ConfirmModal
        open={dialog === "supprimer"}
        onClose={() => setDialog(null)}
        onConfirm={() => remove.mutateAsync(t.id_tache)}
        title={tr("tasks.delete")}
        message={tr("tasks.deleteMessage", { title: t.titre })}
        confirmLabel={tr("common.delete")}
      />
    </article>
  );
}

/** « J'ai terminé » (commentaire facultatif) ou refus de validation (motif obligatoire). */
function TexteModal({ onClose, tache, mode }: { onClose: () => void; tache: Tache; mode: "declarer" | "refuser" }) {
  const [texte, setTexte] = useState("");
  const declarer = useDeclarerTache();
  const refuser = useRefuserTache();
  const m = mode === "declarer" ? declarer : refuser;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "declarer") await declarer.mutateAsync({ id: tache.id_tache, commentaire: texte.trim() });
    else await refuser.mutateAsync({ id: tache.id_tache, motif: texte.trim() });
    onClose();
  };

  const isDeclarer = mode === "declarer";
  const formId = `tache-${mode}-${tache.id_tache}`;
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={isDeclarer ? tr("tasks.declareTitle") : tr("tasks.refuseTitle")}
      subtitle={tache.titre}
      icon={isDeclarer ? <CheckCircle2 size={18} /> : <Undo2 size={18} />}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost !w-auto" onClick={onClose}>{tr("common.cancel")}</button>
          <button type="submit" form={formId} className="btn" disabled={m.isPending || (!isDeclarer && !texte.trim())}>
            {m.isPending && <Loader2 size={16} className="animate-spin" aria-hidden />}
            {isDeclarer ? tr("tasks.declareSubmit") : tr("tasks.refuseSubmit")}
          </button>
        </div>
      }
    >
      <form id={formId} onSubmit={(e) => { submit(e).catch(() => {}); }} className="space-y-3">
        <p className="text-sm text-soft">
          {isDeclarer
            ? tr("tasks.declareHelp")
            : tr("tasks.refuseHelp")}
        </p>
        <label className="block text-sm font-medium text-ink">
          {isDeclarer ? tr("tasks.commentOptional") : tr("tasks.refuseReason")}
          <textarea
            className="field mt-1 min-h-24"
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            required={!isDeclarer}
            maxLength={2000}
            placeholder={isDeclarer ? tr("tasks.commentPlaceholder") : tr("tasks.refusePlaceholder")}
          />
        </label>
        {m.isError && <p role="alert" className="rounded-lg bg-red-50 p-2.5 text-sm text-urgent ring-1 ring-red-200">{getErrorMessage(m.error)}</p>}
      </form>
    </Modal>
  );
}
