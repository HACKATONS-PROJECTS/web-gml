import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/materiel/cn";

const control =
  "w-full rounded-xl border border-stone-200 bg-paper text-xs text-ink placeholder:text-soft transition-colors " +
  "hover:border-accent/50 focus:border-accent focus:outline-none focus-visible:outline-none " +
  "disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/30";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement>; invalid?: boolean };

export function Input({ className, invalid, ...rest }: InputProps) {
  return <input aria-invalid={invalid || rest["aria-invalid"] || undefined} className={cn(control, "h-9 px-3", className)} {...rest} />;
}

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: React.Ref<HTMLTextAreaElement>; invalid?: boolean };

export function Textarea({ className, invalid, rows = 4, ...rest }: TextareaProps) {
  return <textarea rows={rows} aria-invalid={invalid || rest["aria-invalid"] || undefined} className={cn(control, "px-3 py-2", className)} {...rest} />;
}

export type SelectOption = { value: string; label: string; disabled?: boolean };
export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  ref?: React.Ref<HTMLSelectElement>;
  invalid?: boolean;
  /** Options (sinon passer des <option> en children). */
  options?: SelectOption[];
  /** Première option vide (ex. « Tous les états »). */
  placeholder?: string;
  children?: ReactNode;
};

export function Select({ className, invalid, options, placeholder, children, ...rest }: SelectProps) {
  return (
    <div className="relative">
      <select aria-invalid={invalid || rest["aria-invalid"] || undefined} className={cn(control, "h-9 appearance-none pl-3 pr-9", className)} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options?.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
        {children}
      </select>
      <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
    </div>
  );
}
