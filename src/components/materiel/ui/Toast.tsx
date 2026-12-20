"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/materiel/cn";
import { tr } from "@/lib/i18n-core";

export type ToastTone = "success" | "error" | "info";
export type ToastInput = { title: ReactNode; description?: ReactNode; tone?: ToastTone; /** ms, défaut 4000 (erreurs : 6000). */ duration?: number };
type ToastItem = ToastInput & { id: number };

type ToastApi = {
  toast: (t: ToastInput) => void;
  success: (title: ReactNode, description?: ReactNode) => void;
  error: (title: ReactNode, description?: ReactNode) => void;
  info: (title: ReactNode, description?: ReactNode) => void;
};

const Ctx = createContext<ToastApi | null>(null);

const STYLES: Record<ToastTone, { icon: ReactNode; cls: string }> = {
  success: { icon: <CheckCircle2 size={18} aria-hidden className="text-success" />, cls: "border-success/40" },
  error: { icon: <AlertTriangle size={18} aria-hidden className="text-danger" />, cls: "border-danger/40" },
  info: { icon: <Info size={18} aria-hidden className="text-info" />, cls: "border-info/40" },
};

let seq = 0;

/** Fournisseur des notifications éphémères (monté dans app/providers.tsx). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), []);

  const toast = useCallback(
    (t: ToastInput) => {
      const id = ++seq;
      setItems((l) => [...l.slice(-3), { ...t, id }]);
      setTimeout(() => dismiss(id), t.duration ?? (t.tone === "error" ? 6000 : 4000));
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      toast,
      success: (title, description) => toast({ title, description, tone: "success" }),
      error: (title, description) => toast({ title, description, tone: "error" }),
      info: (title, description) => toast({ title, description, tone: "info" }),
    }),
    [toast],
  );

  return (
    <Ctx.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 sm:items-end">
        {items.map((t) => {
          const s = STYLES[t.tone ?? "info"];
          return (
            <div
              key={t.id}
              role={t.tone === "error" ? "alert" : "status"}
              className={cn("animate-toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border bg-surface-2 p-3 shadow-overlay", s.cls)}
            >
              {s.icon}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-fg">{t.title}</p>
                {t.description && <p className="mt-0.5 text-sm text-fg-muted">{t.description}</p>}
              </div>
              <button type="button" onClick={() => dismiss(t.id)} className="rounded p-0.5 text-fg-subtle hover:text-fg" aria-label={tr("materiel.fermer_la_notification", "Fermer la notification")}>
                <X size={16} aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

/** const toast = useToast(); toast.success("Équipement créé"); toast.error(getErrorMessage(e)); */
export function useToast(): ToastApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error(tr("materiel.usetoast_doit_etre_utilise_sous", "useToast doit être utilisé sous <ToastProvider>."));
  return ctx;
}
