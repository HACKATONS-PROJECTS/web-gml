"use client";
import { tr } from "@/lib/i18n-core";
// Contenu de la fenêtre « Membres » d'une conversation : liste, ajout et retrait manuels.
import { useState } from "react";
import { Check, Loader2, Search, UserMinus, UserPlus, X } from "lucide-react";
import { avatarTone, personInitials } from "@/lib/chat-avatar";
import { getErrorMessage } from "@/lib/api/client";
import type { ChatMember } from "./ChatWindow";

function Avatar({ member, size = "size-10" }: { member: ChatMember; size?: string }) {
  return (
    <span className={`relative grid ${size} shrink-0 place-items-center rounded-full text-sm font-bold ${avatarTone(member.id)}`}>
      {personInitials(member.name)}
      {member.online && <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-ok ring-2 ring-white" />}
    </span>
  );
}

function Subtitle({ member }: { member: ChatMember }) {
  if (!member.role && !member.department) return null;
  return <span className="block truncate text-xs text-soft">{[member.role, member.department].filter(Boolean).join(" · ")}</span>;
}

export default function MembersPanel({
  members,
  candidates,
  isAutomaticRoom,
  onAdd,
  onRemove,
}: {
  members: ChatMember[];
  candidates: ChatMember[];
  /** Salon de mission, projet, site, département ou entreprise */
  isAutomaticRoom: boolean;
  onAdd?: (ids: string[]) => Promise<unknown>;
  onRemove?: (id: string) => Promise<unknown>;
}) {
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (action: () => Promise<unknown>, after: () => void) => {
    setBusy(true);
    setError("");
    try {
      await action();
      after();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (adding && onAdd) {
    const q = query.trim().toLowerCase();
    const visible = q ? candidates.filter((p) => `${p.name} ${p.role} ${p.department}`.toLowerCase().includes(q)) : candidates;
    const toggle = (id: string) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    return (
      <div>
        <div className="relative mb-2">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr("chat.searchPeople")}
            className="field pl-9"
          />
        </div>
        <ul className="max-h-72 divide-y divide-line overflow-y-auto overscroll-contain rounded-xl border border-line sidebar-scroll">
          {visible.map((p) => {
            const checked = selected.includes(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggle(p.id)}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${checked ? "bg-accent/[0.07]" : "hover:bg-paper"}`}
                >
                  <Avatar member={p} size="size-9" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                    <Subtitle member={p} />
                  </span>
                  <span
                    className={`grid size-5 shrink-0 place-items-center rounded-md border transition-colors ${
                      checked ? "border-accent bg-accent text-white" : "border-stone-300 bg-white"
                    }`}
                  >
                    {checked && <Check size={13} strokeWidth={3} />}
                  </span>
                </button>
              </li>
            );
          })}
          {visible.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-soft">
              {candidates.length === 0 ? tr("chat.allAlreadyIn") : tr("chat.noneFound")}
            </li>
          )}
        </ul>
        {error && <p className="mt-3 text-sm text-urgent">{error}</p>}
        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setAdding(false);
              setSelected([]);
              setError("");
            }}
          >
            {tr("common.cancel")}
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy || selected.length === 0}
            onClick={() =>
              run(
                () => onAdd(selected),
                () => {
                  setAdding(false);
                  setSelected([]);
                  setQuery("");
                },
              )
            }
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
            {tr("common.add")}{selected.length ? ` (${selected.length})` : ""}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {onAdd && (
        <button type="button" className="btn mb-3 w-full justify-center" onClick={() => setAdding(true)}>
          <UserPlus size={16} /> {tr("chat.addParticipants")}
        </button>
      )}
      {onAdd && isAutomaticRoom && (
        <p className="mb-3 text-xs leading-relaxed text-soft">
          {tr("chat.autoRoomHint")}
        </p>
      )}
      {error && <p className="mb-3 text-sm text-urgent">{error}</p>}
      {members.length === 0 ? (
        <p className="py-6 text-center text-sm text-soft">{tr("chat.loadingMembers")}</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
          {members.map((p) => (
            <li key={p.id} className="flex items-center gap-3 bg-white px-3 py-2.5">
              <Avatar member={p} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">
                  {p.name}
                  {p.isMe && <span className="font-normal text-soft"> {tr("chat.youParen")}</span>}
                </span>
                <Subtitle member={p} />
              </span>
              {isAutomaticRoom && p.auto === false && (
                <span className="shrink-0 rounded-full bg-paper px-2 py-0.5 text-xs text-soft">{tr("chat.addedManually")}</span>
              )}
              {p.online && <span className="shrink-0 text-xs font-medium text-ok">{tr("common.online")}</span>}
              {onRemove && p.removable && !p.isMe && (
                confirmId === p.id ? (
                  <span className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => run(() => onRemove(p.id), () => setConfirmId(null))}
                      className="rounded-lg bg-urgent px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-60"
                    >
                      {busy ? <Loader2 size={13} className="animate-spin" /> : tr("chat.remove")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      aria-label={tr("chat.cancelRemove")}
                      className="grid size-7 place-items-center rounded-lg text-soft hover:bg-paper"
                    >
                      <X size={14} />
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmId(p.id)}
                    aria-label={tr("chat.removeFromConv", { name: p.name })}
                    title={tr("chat.removeFromConvShort")}
                    className="grid size-8 shrink-0 place-items-center rounded-lg text-soft transition-colors hover:bg-urgent/10 hover:text-urgent"
                  >
                    <UserMinus size={16} />
                  </button>
                )
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
