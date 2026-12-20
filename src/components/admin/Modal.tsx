"use client";
import { tr } from "@/lib/i18n-core";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "full";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  wide?: boolean;
  size?: ModalSize;
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

// Sur téléphone, toutes les tailles deviennent une feuille pleine largeur ancrée en bas
const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: "sm:w-full sm:max-w-md",
  md: "sm:w-full sm:max-w-xl",
  lg: "sm:w-full sm:max-w-3xl lg:max-w-4xl",
  xl: "sm:w-full sm:max-w-4xl lg:max-w-6xl",
  full: "sm:w-[95vw] sm:max-w-[1400px]",
};

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  wide = false,
  size,
  footer,
  className = "",
  bodyClassName = "",
  children,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // Synchronisation avec les méthodes natives de <dialog>
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
    } else if (!open && dialog.open) {
      dialog.close();
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Détermination de la taille responsive
  const effectiveSize: ModalSize = size || (wide ? "lg" : "md");
  const sizeClass = SIZE_CLASSES[effectiveSize];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) {
          onClose();
        }
      }}
      aria-label={typeof title === "string" ? title : undefined}
      className={`modal p-0 text-ink shadow-2xl backdrop-blur-xl border border-accent/30 overflow-hidden mx-0 mt-auto mb-0 w-full max-w-none rounded-t-2xl rounded-b-none max-h-[92dvh] sm:m-auto sm:rounded-3xl sm:max-h-[88dvh] ${sizeClass} ${className}`}
    >
      {open && (
        <div className="flex h-full max-h-[92dvh] sm:max-h-[88dvh] flex-col bg-surface/95">
          {/* En-tête uniforme et sticky */}
          <header className="sticky top-0 z-20 flex shrink-0 items-start justify-between gap-3 border-b border-line/70 bg-surface/90 px-4 py-3.5 sm:px-6 sm:py-4 backdrop-blur-md">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {icon && (
                <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent/10 border border-accent/25 text-accent-dark">
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="text-base sm:text-lg md:text-xl font-bold font-display text-ink truncate leading-tight">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-soft truncate">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={tr("modal.close")}
              className="grid size-8 sm:size-9 shrink-0 place-items-center rounded-full border border-line/80 bg-paper/70 text-soft transition-all hover:bg-accent/15 hover:text-ink hover:border-accent/40 active:scale-95 cursor-pointer"
            >
              <X size={17} />
            </button>
          </header>

          {/* Corps de modal défilable avec scroll fluide */}
          <main
            className={`modal-body flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-6 sidebar-scroll ${footer ? "" : "pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-6"} ${bodyClassName}`}
          >
            {children}
          </main>

          {/* Pied de modal optionnel sticky */}
          {footer && (
            <footer className="sticky bottom-0 z-20 shrink-0 border-t border-line/70 bg-surface/90 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-3.5 backdrop-blur-md">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
