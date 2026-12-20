"use client";
import { tr } from "@/lib/i18n-core";
// Menu contextuel d'un message : ouvert au clic prolongé (tactile) ou au clic droit.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Loader2, Tag, Trash2 } from "lucide-react";
import { MESSAGE_TAGS, type MessageTag, type MessageView } from "@/lib/api/discussions";

const LONG_PRESS_MS = 500;
const MOVE_TOLERANCE = 10;

/**
 * Clic prolongé au doigt ou au stylet ; la souris passe par le clic droit (onContextMenu).
 * Renvoie une fabrique de gestionnaires, à appliquer à chaque élément de la liste.
 */
export function useLongPress<T>(onLongPress: (item: T, x: number, y: number) => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const callback = useRef(onLongPress);
  useEffect(() => {
    callback.current = onLongPress;
  });

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    start.current = null;
  };

  useEffect(() => cancel, []);

  return (item: T) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") return;
      const { clientX: x, clientY: y } = e;
      cancel();
      start.current = { x, y };
      timer.current = setTimeout(() => {
        timer.current = null;
        window.getSelection()?.removeAllRanges();
        navigator.vibrate?.(15);
        callback.current(item, x, y);
      }, LONG_PRESS_MS);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!start.current) return;
      if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > MOVE_TOLERANCE) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
  });
}

export interface MessageMenuState {
  msg: MessageView;
  x: number;
  y: number;
}

export default function MessageMenu({
  state,
  quickEmojis,
  canDelete,
  onClose,
  onReact,
  onToggleTag,
  onDelete,
  onCopied,
}: {
  state: MessageMenuState;
  quickEmojis: string[];
  canDelete: boolean;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onToggleTag?: (tag: MessageTag) => void;
  onDelete?: () => Promise<void>;
  onCopied: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: state.x, top: state.y });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { msg } = state;

  // Le menu reste entièrement visible, même ouvert près d'un bord
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const margin = 8;
    setPos({
      left: Math.max(margin, Math.min(state.x, window.innerWidth - width - margin)),
      top: Math.max(margin, Math.min(state.y, window.innerHeight - height - margin)),
    });
  }, [state.x, state.y, confirmDelete]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onClose);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onClose);
    };
  }, [onClose]);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[role=menuitem], [role=menuitemcheckbox]")?.focus();
  }, []);

  const item = "flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-paper focus-visible:bg-paper focus-visible:outline-none";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(msg.content);
      onCopied();
    } catch {
      // presse-papiers indisponible (contexte non sécurisé) : rien à faire
    }
    onClose();
  };

  return createPortal(
    <div
      ref={ref}
      role="menu"
      aria-label={tr("chat.messageActions")}
      style={{ left: pos.left, top: pos.top }}
      className="fixed z-[90] max-h-[calc(100dvh-16px)] w-60 overflow-y-auto overscroll-contain rounded-xl border border-line bg-white py-1 shadow-xl"
      onContextMenu={(e) => e.preventDefault()}
    >
      {!msg.pending && !msg.failed && (
        <div className="flex items-center justify-between gap-0.5 border-b border-line px-2 pb-1.5 pt-1">
          {quickEmojis.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={tr("chat.reactWith", { emoji })}
              onClick={() => {
                onReact(emoji);
                onClose();
              }}
              className="grid size-8 place-items-center rounded-full text-lg transition-transform hover:scale-125 hover:bg-paper"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {msg.content && (
        <button type="button" role="menuitem" onClick={copy} className={item}>
          <Copy size={16} className="text-soft" /> {tr("chat.copyText")}
        </button>
      )}

      {onToggleTag && !msg.pending && !msg.failed && (
        <div className="border-t border-line py-1">
          <p className="flex items-center gap-1.5 px-3 pb-1 pt-1.5 text-xs font-semibold uppercase tracking-wide text-soft">
            <Tag size={12} /> {tr("chat.tag")}
          </p>
          {MESSAGE_TAGS.map((t) => {
            const active = msg.tags.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                role="menuitemcheckbox"
                aria-checked={active}
                aria-label={t.label}
                onClick={() => {
                  onToggleTag(t.id);
                  onClose();
                }}
                className={item}
              >
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${t.className}`}>{t.label}</span>
                {active && <Check size={15} className="ml-auto text-ink" />}
              </button>
            );
          })}
        </div>
      )}

      {canDelete && onDelete && !msg.pending && (
        <div className="border-t border-line pt-1">
          {confirmDelete ? (
            <div className="px-3 py-2">
              <p className="mb-2 text-sm text-ink">{msg.isMe ? tr("chat.deleteForAll") : tr("chat.deleteModeration")}</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirmDelete(false)} className="btn-ghost flex-1 justify-center py-1.5 text-sm">
                  {tr("common.cancel")}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={async () => {
                    setDeleting(true);
                    try {
                      await onDelete();
                    } finally {
                      onClose();
                    }
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-urgent px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} {tr("common.delete")}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" role="menuitem" onClick={() => setConfirmDelete(true)} className={`${item} text-urgent`}>
              <Trash2 size={16} /> {tr("common.delete")}
            </button>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
