"use client";
import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";
import { cn } from "@/lib/materiel/cn";

type ControlProps = { id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string; required?: boolean };

export type FieldProps = {
  label: ReactNode;
  /** Message d'erreur (string ou tableau DRF : ApiError.fields?.nom). */
  error?: string | string[] | null;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  /** Un seul contrôle (Input, Select, Textarea…) : id, aria-invalid et aria-describedby sont injectés. */
  children: ReactElement<ControlProps>;
};

/** Libellé + contrôle + aide + erreur, correctement reliés pour l'accessibilité. */
export function Field({ label, error, hint, required, className, children }: FieldProps) {
  const auto = useId();
  const id = (isValidElement(children) && children.props.id) || auto;
  const err = Array.isArray(error) ? error.join(" ") : error;
  const hintId = hint && !err ? `${id}-hint` : undefined;
  const errId = err ? `${id}-error` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-xs font-semibold text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger" aria-hidden>*</span>}
      </label>
      {isValidElement(children)
        ? cloneElement(children, { id, "aria-invalid": err ? true : undefined, "aria-describedby": describedBy, required: required || children.props.required })
        : children}
      {hintId && <p id={hintId} className="text-[11px] text-soft">{hint}</p>}
      {err && <p id={errId} role="alert" className="text-[11px] text-danger">{err}</p>}
    </div>
  );
}
