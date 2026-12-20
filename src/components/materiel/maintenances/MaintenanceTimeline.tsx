import { Check, CircleDot, Flag, Wrench } from "lucide-react";
import type { ReactNode } from "react";
import type { Maintenance } from "@/lib/materiel/api";
import { cn } from "@/lib/materiel/cn";
import { fmtDateTime } from "@/lib/materiel/format";
import { tr } from "@/lib/i18n-core";

type Step = { key: string; label: string; date: string | null; who?: string | null; icon: ReactNode; state: "done" | "current" | "todo" };

/** Timeline signalé → en cours → terminé. */
export function MaintenanceTimeline({ m }: { m: Maintenance }) {
  const annule = m.statut === "annule";
  const order = { signale: 0, en_cours: 1, termine: 2, annule: -1 } as const;
  const idx = order[m.statut];
  const stateOf = (i: number, date: string | null): Step["state"] =>
    date || i < idx ? "done" : i === idx + 1 && !annule && idx < 2 ? "current" : "todo";

  const steps: Step[] = [
    { key: "signale", label: tr("materiel.signale", "Signalé"), date: m.date_signalement, who: m.signale_par_nom, icon: <Flag size={14} />, state: "done" },
    { key: "en_cours", label: tr("materiel.traitement_demarre", "Traitement démarré"), date: m.date_debut_traitement, who: m.traite_par_nom, icon: <Wrench size={14} />, state: stateOf(1, m.date_debut_traitement) },
    { key: "termine", label: tr("materiel.termine", "Terminé"), date: m.date_fin_traitement, icon: <Check size={14} />, state: stateOf(2, m.date_fin_traitement) },
  ];

  return (
    <ol className="relative">
      {steps.map((s, i) => (
        <li key={s.key} className="relative flex gap-3 pb-6 last:pb-0">
          {i < steps.length - 1 && (
            <span aria-hidden className={cn("absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-px", s.state === "done" && steps[i + 1].state === "done" ? "bg-success" : "bg-border")} />
          )}
          <span
            aria-hidden
            className={cn(
              "relative z-10 grid size-7 shrink-0 place-items-center rounded-full border",
              s.state === "done" && "border-success/50 bg-success-soft text-success",
              s.state === "current" && "border-accent-fg/60 bg-accent-soft text-accent-fg",
              s.state === "todo" && "border-border bg-surface-2 text-fg-subtle",
            )}
          >
            {s.state === "current" ? <CircleDot size={14} /> : s.icon}
          </span>
          <div className="min-w-0 pt-0.5">
            <p className={cn("text-sm font-medium", s.state === "todo" ? "text-fg-subtle" : "text-fg")}>
              {s.label}
              <span className="sr-only">{s.state === "done" ? " (fait)" : s.state === "current" ? tr("materiel.prochaine_etape", "(prochaine étape)") : tr("materiel.a_venir", "(à venir)")}</span>
            </p>
            {s.date ? (
              <p className="text-xs tabular-nums text-fg-muted">{fmtDateTime(s.date)}{s.who ? ` · ${s.who}` : ""}</p>
            ) : (
              <p className="text-xs text-fg-subtle">{s.state === "current" ? tr("materiel.en_attente", "En attente") : "—"}</p>
            )}
          </div>
        </li>
      ))}
      {annule && <li className="mt-4 text-sm text-fg-muted">{tr("materiel.cette_maintenance_a_ete_annulee", "Cette maintenance a été annulée.")}</li>}
    </ol>
  );
}
