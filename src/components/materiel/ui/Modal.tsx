"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/materiel/cn";
import { tr } from "@/lib/i18n-core";

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Boutons d'action, alignés à droite. */
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  /** false = empêche la fermeture (Échap, clic extérieur, croix) pendant une action en cours. */
  dismissible?: boolean;
};

const SIZES = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

/** Boîte de dialogue modale (<dialog> natif : focus piégé, Échap, couche supérieure). */
export function Modal({ open, onClose, title, description, children, footer, size = "md", dismissible = true }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  // Ouvre/ferme le <dialog>. Le nettoyage le ferme aussi quand la route est masquée par <Activity>.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    return () => {
      if (d.open) d.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (dismissible) onClose();
      }}
      onClick={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose(); // clic sur le fond
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] rounded-2xl border border-line bg-white p-0 text-ink shadow-overlay",
        "max-h-[calc(100dvh-2rem)] open:flex open:flex-col",
        SIZES[size],
      )}
    >
      {open && (
        <>
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div className="min-w-0">
              <h2 id={titleId} className="font-display text-base font-bold text-ink">{title}</h2>
              {description && <div id={descId} className="mt-1 text-xs text-soft">{description}</div>}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={!dismissible}
              className="-mr-1 rounded-md p-1 text-fg-subtle hover:bg-surface-2 hover:text-fg disabled:opacity-40"
              aria-label={tr("materiel.fermer", "Fermer")}
            >
              <X size={18} aria-hidden />
            </button>
          </header>
          {children && <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>}
          {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}
        </>
      )}
    </dialog>
  );
}
