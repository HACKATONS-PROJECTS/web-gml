"use client";
import { tr } from "@/lib/i18n-core";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { TYPE_META, PRIORITY_BAR } from "./meta";
import type { AppNotification, Paginated } from "@/lib/api/types";
import { can } from "@/lib/permissions";
import { qk, useMarkRead, useMe, useNotifications, useUnreadCount } from "@/lib/queries";

type Center = { enabled: boolean; items: AppNotification[]; unread: number; ringKey: number };
const Ctx = createContext<Center>({ enabled: false, items: [], unread: 0, ringKey: 0 });
export const useNotificationCenter = () => useContext(Ctx);

const MAX_TOASTS = 3;

/** Interroge l'API, fait sonner la cloche et affiche un toast pour chaque nouvelle notification non lue. */
export default function NotificationProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const enabled = can(me, "notifications.view");
  const list = useNotifications(enabled);
  const count = useUnreadCount(enabled);
  const [toasts, setToasts] = useState<AppNotification[]>([]);
  const [ringKey, setRingKey] = useState(0);

  // « Déjà vues » : la première réponse sert de point de départ (pas de rafale de toasts à la connexion).
  const seen = useRef<{ user: string; ids: Set<number> } | null>(null);
  const userId = me?.id_utilisateur ?? "";
  const userRef = useRef(userId);
  useEffect(() => { userRef.current = userId; }, [userId]);

  useEffect(() => {
    // Abonnement au cache : on réagit à chaque réponse de l'API, sans setState synchrone dans l'effet.
    return qc.getQueryCache().subscribe((event) => {
      if (event.type !== "updated" || event.action.type !== "success") return;
      const key = event.query.queryKey;
      if (key[0] !== "notifications" || key[1] !== "list") return;
      const data = event.query.state.data as Paginated<AppNotification> | undefined;
      if (!data || !userRef.current) return;
      if (!seen.current || seen.current.user !== userRef.current) {
        seen.current = { user: userRef.current, ids: new Set(data.results.map((n) => n.id_notification)) };
        return;
      }
      const known = seen.current.ids;
      const fresh = data.results.filter((n) => !known.has(n.id_notification) && !n.lu);
      data.results.forEach((n) => known.add(n.id_notification));
      if (fresh.length) {
        setToasts((t) => [...fresh, ...t].slice(0, MAX_TOASTS));
        setRingKey((k) => k + 1);
        qc.invalidateQueries({ queryKey: qk.unread });
      }
    });
  }, [qc]);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((n) => n.id_notification !== id)), []);

  const value = useMemo<Center>(
    () => ({ enabled, items: list.data?.results ?? [], unread: count.data ?? 0, ringKey }),
    [enabled, list.data, count.data, ringKey],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 top-3 z-[70] flex flex-col items-stretch gap-2.5 sm:inset-x-auto sm:right-5 sm:top-[5.25rem] sm:w-[24rem]">
        <AnimatePresence initial={false}>
          {toasts.map((n) => <Toast key={n.id_notification} n={n} onClose={() => dismiss(n.id_notification)} />)}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

function Toast({ n, onClose }: { n: AppNotification; onClose: () => void }) {
  const router = useRouter();
  const markRead = useMarkRead();
  const [paused, setPaused] = useState(false);
  const meta = TYPE_META[n.type] ?? TYPE_META.info;
  const Icon = meta.icon;

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(onClose, 8000);
    return () => clearTimeout(t);
  }, [paused, onClose]);

  const open = () => { markRead.mutate(n.id_notification); router.push(meta.href); onClose(); };

  return (
    <motion.div layout role={n.priorite === "urgent" ? "alert" : "status"}
      initial={{ opacity: 0, x: 60, scale: 0.94 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 60, scale: 0.94, transition: { duration: 0.22 } }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      className="toast glass pointer-events-auto overflow-hidden !bg-white/95">
      <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${PRIORITY_BAR[n.priorite]}`} />
      <div className="flex items-start gap-3 py-3.5 pl-5 pr-3">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-ink text-accent-light shadow-md"><Icon size={18} aria-hidden /></span>
        <button onClick={open} className="min-w-0 flex-1 text-left">
          <span className="kicker !text-xs">{meta.label}{n.priorite !== "info" && <span className="rounded-full bg-accent/15 px-2 py-px normal-case tracking-normal">{n.priorite === "urgent" ? tr("labels.priorities.urgent") : tr("labels.priorities.important")}</span>}</span>
          <span className="mt-0.5 block font-display text-[15px] font-semibold leading-snug">{n.titre || tr("notifications.new")}</span>
          <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-soft">{n.contenu}</span>
        </button>
        <button onClick={onClose} aria-label={tr("notifications.close")} className="grid size-8 shrink-0 place-items-center rounded-md text-soft hover:bg-sand"><X size={16} /></button>
      </div>
      <span aria-hidden className="toast-bar absolute inset-x-0 bottom-0 h-0.5 bg-accent/70" />
    </motion.div>
  );
}
