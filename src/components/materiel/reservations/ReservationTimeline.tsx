"use client";
import { Ban, Check, CircleDashed, XCircle } from "lucide-react";
import type { ReservationDetail } from "@/lib/materiel/api/materiel";
import { cn } from "@/lib/materiel/cn";
import { fmtDateTime } from "@/lib/materiel/format";
import { tr } from "@/lib/i18n-core";

type StepState = "done" | "current" | "todo" | "refused" | "cancelled";
type Step = { key: string; label: string; date?: string | null; detail?: string | null; state: StepState };

const FLOW = ["demandee", "validee", "en_cours", "retournee"] as const;

/** Étape atteinte avant une annulation (déduite des dates renseignées). */
function reachedBeforeCancel(r: ReservationDetail): number {
  if (r.date_sortie_reelle) return 2;
  if (r.date_validation) return 1;
  return 0;
}

function buildSteps(r: ReservationDetail): Step[] {
  const base: Omit<Step, "state">[] = [
    { key: "demandee", label: tr("materiel.demandee", "Demandée"), date: r.date_creation, detail: r.demandeur_nom ? `par ${r.demandeur_nom}` : null },
    { key: "validee", label: tr("materiel.validee", "Validée"), date: r.date_validation, detail: r.valide_par_nom ? `par ${r.valide_par_nom}` : null },
    { key: "en_cours", label: tr("materiel.sortie_du_materiel", "Sortie du matériel"), date: r.date_sortie_reelle },
    { key: "retournee", label: tr("materiel.retournee", "Retournée"), date: r.date_retour_reelle },
  ];

  if (r.statut === "refusee") {
    return [
      { ...base[0], state: "done" },
      { key: "refusee", label: tr("materiel.refusee", "Refusée"), date: r.date_modification, detail: r.motif_refus || tr("materiel.aucun_motif_indique", "Aucun motif indiqué."), state: "refused" },
    ];
  }
  if (r.statut === "annulee") {
    const reached = reachedBeforeCancel(r);
    return [
      ...base.slice(0, reached + 1).map((s) => ({ ...s, state: "done" as const })),
      { key: "annulee", label: tr("materiel.annulee", "Annulée"), date: r.date_modification, state: "cancelled" },
    ];
  }

  const idx = FLOW.indexOf(r.statut as (typeof FLOW)[number]);
  return base.map((s, i) => ({
    ...s,
    state: i < idx || (i === idx && r.statut === "retournee") ? "done" : i === idx ? "current" : "todo",
  }));
}

const ICON: Record<StepState, { icon: React.ReactNode; cls: string }> = {
  done: { icon: <Check size={14} aria-hidden />, cls: "bg-success-soft text-success border-success/40" },
  current: { icon: <Check size={14} aria-hidden />, cls: "bg-accent-soft text-accent-fg border-accent-fg/50" },
  todo: { icon: <CircleDashed size={14} aria-hidden />, cls: "bg-surface-2 text-fg-subtle border-border" },
  refused: { icon: <XCircle size={14} aria-hidden />, cls: "bg-danger-soft text-danger border-danger/40" },
  cancelled: { icon: <Ban size={14} aria-hidden />, cls: "bg-neutral-soft text-neutral border-border-strong" },
};

const SR_STATE: Record<StepState, string> = {
  get done() { return tr("materiel.terminee", "terminée"); }, get current() { return tr("materiel.etape_actuelle", "étape actuelle"); }, get todo() { return tr("materiel.a_venir_2", "à venir"); }, get refused() { return tr("materiel.refusee_2", "refusée"); }, get cancelled() { return tr("materiel.annulee_2", "annulée"); },
};

/** Workflow : demandée → validée → en cours → retournée (ou refusée / annulée). */
export function ReservationTimeline({ reservation }: { reservation: ReservationDetail }) {
  const steps = buildSteps(reservation);
  return (
    <ol className="relative space-y-5">
      {steps.map((s, i) => (
        <li key={s.key} className="relative flex gap-3" aria-current={s.state === "current" ? "step" : undefined}>
          {i < steps.length - 1 && (
            <span aria-hidden className={cn("absolute left-[13px] top-7 h-[calc(100%-4px)] w-px", s.state === "done" ? "bg-success/40" : "bg-border")} />
          )}
          <span className={cn("relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border", ICON[s.state].cls)}>
            {ICON[s.state].icon}
          </span>
          <div className="min-w-0 pt-0.5">
            <p className={cn("text-sm font-medium", s.state === "todo" ? "text-fg-subtle" : "text-fg")}>
              {s.label} <span className="sr-only">({SR_STATE[s.state]})</span>
            </p>
            {s.state !== "todo" && s.date && <p className="text-xs tabular-nums text-fg-muted">{fmtDateTime(s.date)}</p>}
            {s.detail && s.state !== "todo" && (
              <p className={cn("mt-0.5 text-xs", s.state === "refused" ? "whitespace-pre-line text-danger" : "text-fg-subtle")}>{s.detail}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
