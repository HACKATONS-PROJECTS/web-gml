"use client";
import { tr } from "@/lib/i18n-core";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { useRouter } from "next/navigation";
import { Bell, BellRing, CheckCheck, Loader2, Send } from "lucide-react";
import { useNotificationCenter } from "./NotificationProvider";
import { PRIORITY_BAR, TYPE_META } from "./meta";
import { getErrorMessage } from "@/lib/api/client";
import { fmtRelative } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useMarkAllRead, useMarkRead, useMe, useSendTestNotification } from "@/lib/queries";

/** Cloche de notifications : elle se balance et émet une onde à chaque nouvelle notification reçue. */
export default function NotificationBell({ className = "" }: { className?: string } = {}) {
  const { enabled, unread, ringKey } = useNotificationCenter();
  const [open, setOpen] = useState(false);
  const controls = useAnimationControls();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ringKey > 0) controls.start({ rotate: [0, -18, 15, -11, 7, -3, 0], transition: { duration: 0.95, ease: "easeInOut" } });
  }, [ringKey, controls]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  if (!enabled) return null;
  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={unread ? tr("notifications.unreadAria", { count: unread }) : tr("header.notifications")}
        aria-expanded={open}
        className={`group relative flex size-10 items-center justify-center rounded-xl border border-line bg-white text-ink transition-all duration-200 hover:border-accent/50 hover:bg-paper active:scale-95 ${className}`}
      >
        {ringKey > 0 && (
          <motion.span
            key={ringKey}
            aria-hidden
            initial={{ scale: 1, opacity: 0.55 }}
            animate={{ scale: 2.1, opacity: 0 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
            className="absolute inset-0 rounded-xl border-2 border-accent"
          />
        )}
        <motion.span animate={controls} style={{ originY: 0.1, display: "inline-grid" }}>
          {unread > 0 ? <BellRing size={18} className="text-accent-dark" /> : <Bell size={18} />}
        </motion.span>
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              key={unread}
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.3, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className="absolute -right-1 -top-1 grid min-w-4.5 h-4.5 place-items-center rounded-full bg-red-600 px-1 text-xs font-bold text-white shadow-xs"
            >
              {unread > 9 ? "9+" : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      <AnimatePresence>{open && <Panel onClose={() => setOpen(false)} />}</AnimatePresence>
    </div>
  );
}

function Panel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { items, unread } = useNotificationCenter();
  const { data: me } = useMe();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const send = useSendTestNotification();

  return (
    <motion.div
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      style={{ transformOrigin: "top right" }}
      className="fixed inset-x-3 top-16 z-50 max-h-[82vh] flex flex-col sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-96 overflow-hidden rounded-2xl border border-accent/30 bg-white/95 shadow-xl backdrop-blur-xl"
    >
      <div className="flex items-center justify-between gap-2 border-b border-accent/20 px-4 py-3 bg-paper">
        <h2 className="font-display text-sm font-bold text-ink">
          Notifications
          {unread > 0 && (
            <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent-dark">
              {tr("notifications.unreadCount", { count: unread })}
            </span>
          )}
        </h2>
        <button
          className="flex items-center gap-1.5 text-xs font-semibold text-accent-dark disabled:opacity-40 hover:underline"
          disabled={unread === 0 || markAll.isPending}
          onClick={() => markAll.mutate()}
        >
          <CheckCheck size={14} /> {tr("notifications.readAll")}
        </button>
      </div>
      <ul className="max-h-[22rem] overflow-y-auto divide-y divide-line">
        {items.length === 0 && (
          <li className="px-4 py-8 text-center text-xs text-soft">
            {tr("notifications.empty")}
          </li>
        )}
        {items.slice(0, 12).map((n, i) => {
          const meta = TYPE_META[n.type] ?? TYPE_META.info;
          const Icon = meta.icon;
          return (
            <motion.li
              key={n.id_notification}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.025, duration: 0.25 }}
            >
              <button
                onClick={() => {
                  if (!n.lu) markRead.mutate(n.id_notification);
                  onClose();
                  router.push(meta.href);
                }}
                className={`relative flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/10 ${
                  n.lu ? "" : "bg-accent/[0.05]"
                }`}
              >
                {!n.lu && (
                  <span
                    aria-hidden
                    className={`absolute inset-y-0 left-0 w-1 ${PRIORITY_BAR[n.priorite]}`}
                  />
                )}
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-ink text-accent-light">
                  <Icon size={14} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-xs leading-snug ${
                      n.lu ? "font-medium text-ink" : "font-semibold text-ink"
                    }`}
                  >
                    {n.titre || n.contenu}
                  </span>
                  {n.titre && (
                    <span className="line-clamp-2 block text-[12px] leading-snug text-soft mt-0.5">
                      {n.contenu}
                    </span>
                  )}
                  <span className="mt-1 block text-xs text-soft">
                    {meta.label} · {fmtRelative(n.date_creation)}
                  </span>
                </span>
              </button>
            </motion.li>
          );
        })}
      </ul>
      {can(me, "notifications.manage") && me && (
        <div className="border-t border-accent/20 p-3 bg-paper">
          {send.isError && (
            <p role="alert" className="mb-2 text-xs text-red-700">
              {getErrorMessage(send.error)}
            </p>
          )}
          <button
            className="btn-ghost !min-h-8 text-xs"
            disabled={send.isPending}
            onClick={() =>
              send.mutate({
                utilisateur: me.id_utilisateur,
                titre: tr("notifications.testTitle"),
                contenu: tr("notifications.testContent"),
                type: "info",
                priorite: "important",
              })
            }
          >
            {send.isPending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}{" "}
            {tr("notifications.sendTest")}
          </button>
        </div>
      )}
    </motion.div>
  );
}
