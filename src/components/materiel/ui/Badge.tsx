import type { ReactNode } from "react";
import { cn } from "@/lib/materiel/cn";
import type { Tone } from "@/lib/materiel/status";

const TONES: Record<Tone, string> = {
  neutral: "bg-neutral-soft text-neutral",
  accent: "bg-accent-soft text-accent-fg",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
};
const DOTS: Record<Tone, string> = {
  neutral: "bg-neutral", accent: "bg-accent-fg", success: "bg-success", warning: "bg-warning", danger: "bg-danger", info: "bg-info",
};

export type BadgeProps = { tone?: Tone; dot?: boolean; className?: string; children: ReactNode };

/** Pastille / étiquette. Le texte porte l'information (pas seulement la couleur). */
export function Badge({ tone = "neutral", dot, className, children }: BadgeProps) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold", TONES[tone], className)}>
      {dot && <span aria-hidden className={cn("size-1.5 rounded-full", DOTS[tone])} />}
      {children}
    </span>
  );
}
