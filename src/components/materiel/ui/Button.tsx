import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/materiel/cn";
import { Spinner } from "./Spinner";
import { tr } from "@/lib/i18n-core";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-accent text-white shadow-sm hover:bg-accent-hover",
  secondary: "bg-white text-accent-dark border border-accent/40 hover:border-accent hover:bg-accent/5",
  ghost: "text-soft hover:bg-paper hover:text-ink",
  danger: "bg-danger-strong text-white hover:bg-danger-strong-hover",
};
const SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3.5 text-xs gap-1.5",
  md: "h-9 px-4 text-xs gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Affiche un spinner et désactive le bouton. */
  loading?: boolean;
  /** Icône avant le texte (ex. <Plus size={16} />). */
  icon?: ReactNode;
  ref?: React.Ref<HTMLButtonElement>;
};

/** Classes d'un bouton, réutilisables sur un <Link> ou un <a>. */
export const buttonClasses = (variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) =>
  cn(
    "inline-flex shrink-0 items-center justify-center rounded-full font-semibold transition-colors select-none",
    "disabled:pointer-events-none disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    className,
  );

export function Button({ variant = "primary", size = "md", loading, icon, disabled, className, children, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClasses(variant, size, className)} {...rest}>
      {loading ? <Spinner size={size === "sm" ? 14 : 16} label={tr("materiel.en_cours_2", "En cours…")} /> : icon}
      {children}
    </button>
  );
}
