"use client";
import { tr } from "@/lib/i18n-core";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUp, Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import AssistantMarkdown from "@/components/assistant/AssistantMarkdown";
import { assistantApi, type AssistantAction } from "@/lib/api/assistant";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import { can } from "@/lib/permissions";
import { useMe } from "@/lib/queries";

type Message =
  | { role: "user"; texte: string }
  | { role: "model"; texte: string; actions?: AssistantAction[] }
  | { role: "error"; texte: string; question: string };

// Identifiant de la conversation en cours : la retrouver après un rechargement de page.
// Le contenu reste côté serveur, qui l'efface après quelques heures.
const STORAGE_KEY = "dokotia:conversation";
const MAX_LENGTH = 2000;

// Questions d'amorce, proposées seulement si le profil permet d'en tirer une réponse utile
const SUGGESTIONS: { question: string; permission?: string }[] = [
  { get question() { return tr("assistant.q.missions"); }, permission: "missions.view" },
  { get question() { return tr("assistant.q.meeting"); }, permission: "calendar.create_event" },
  { get question() { return tr("assistant.q.tasks"); } },
  { get question() { return tr("assistant.q.equipment"); }, permission: "equipment.reserve" },
  { get question() { return tr("assistant.q.suggestion"); }, permission: "suggestions.create" },
];

/** Retire les lignes qui ne contiennent qu'un lien déjà proposé en bouton d'action sous la réponse. */
function withoutActionLines(texte: string, actions?: AssistantAction[]) {
  if (!actions?.length) return texte;
  const urls = new Set(actions.map((a) => a.url));
  return texte
    .split("\n")
    .filter((line) => {
      const link = /^\s*(?:[-*•]\s*)?\[[^\]]+\]\(([^)\s]+)\)\s*\.?\s*$/.exec(line);
      return !(link && urls.has(link[1]));
    })
    .join("\n");
}

const storage = {
  get: () => { try { return sessionStorage.getItem(STORAGE_KEY); } catch { return null; } },
  set: (id: string) => { try { sessionStorage.setItem(STORAGE_KEY, id); } catch { /* navigation privée */ } },
  clear: () => { try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* navigation privée */ } },
};

// Couche transversale : visible sur toutes les pages, absente de la navigation.
export default function AssistButton() {
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const restored = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const openPanel = () => {
    setOpen(true);
    // Reprise de la conversation en cours à la première ouverture
    if (restored.current) return;
    restored.current = true;
    const id = storage.get();
    if (!id) return;
    setRestoring(true);
    assistantApi
      .conversation(id)
      .then((data) => {
        setConversationId(id);
        setMessages(data.messages.map((m) => ({ role: m.role, texte: m.texte })));
      })
      .catch(() => storage.clear()) // expirée ou inconnue : on repart de zéro
      .finally(() => setRestoring(false));
  };

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const send = useCallback(
    async (question: string) => {
      const texte = question.trim();
      if (!texte || pending) return;
      setInput("");
      setMessages((prev) => [...prev.filter((m) => m.role !== "error"), { role: "user", texte }]);
      setPending(true);
      try {
        const reply = await assistantApi.ask(texte, conversationId);
        setConversationId(reply.conversation_id);
        storage.set(reply.conversation_id);
        setMessages((prev) => [...prev, { role: "model", texte: reply.reponse, actions: reply.actions }]);
      } catch (err) {
        const message =
          err instanceof ApiError && err.status === 429
            ? tr("assistant.rateLimited")
            : getErrorMessage(err);
        // La question n'a pas été conservée par le serveur : elle reste affichée, avec la possibilité de la renvoyer
        setMessages((prev) => [...prev, { role: "error", texte: message, question: texte }]);
      } finally {
        setPending(false);
        inputRef.current?.focus();
      }
    },
    [conversationId, pending],
  );

  const retry = (question: string) => {
    setMessages((prev) => prev.slice(0, -2)); // la question en échec et son erreur, renvoyées ci-dessous
    send(question);
  };

  const reset = () => {
    if (conversationId) assistantApi.forget(conversationId).catch(() => undefined);
    storage.clear();
    setConversationId(null);
    setMessages([]);
    setInput("");
    inputRef.current?.focus();
  };

  const close = () => setOpen(false);
  const empty = messages.length === 0 && !restoring;
  const suggestions = SUGGESTIONS.filter((s) => !s.permission || can(me, s.permission))
    .slice(0, 4)
    .map((s) => s.question);

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label={tr("assistant.aria")}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: "bottom right" }}
            className="fixed inset-0 z-[60] flex flex-col bg-cream sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(40rem,calc(100dvh-3rem))] sm:w-[25rem] sm:overflow-hidden sm:rounded-2xl sm:border sm:border-line sm:shadow-[0_24px_48px_-16px_rgba(1,22,39,0.3)]"
          >
            {/* ── En-tête ── */}
            <header className="flex items-center gap-3 border-b border-line bg-white px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:pt-3">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-[image:var(--accent-grad)] text-white">
                <Sparkles size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-semibold leading-tight text-ink">dokotIA</p>
                <p className="truncate text-xs text-soft">{tr("assistant.tagline")}</p>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={reset}
                  disabled={pending}
                  title={tr("assistant.newConversation")}
                  aria-label={tr("assistant.newConversation")}
                  className="grid size-10 place-items-center rounded-lg text-soft transition-colors hover:bg-paper hover:text-ink disabled:opacity-40"
                >
                  <RotateCcw size={18} />
                </button>
              )}
              <button
                type="button"
                onClick={close}
                aria-label={tr("assistant.close")}
                className="grid size-10 place-items-center rounded-lg text-soft transition-colors hover:bg-paper hover:text-ink"
              >
                <X size={20} />
              </button>
            </header>

            {/* ── Fil de discussion ── */}
            <div ref={scrollRef} className="chat-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
              {restoring && (
                <p className="flex items-center justify-center gap-2 py-6 text-sm text-soft">
                  <Loader2 size={16} className="animate-spin" aria-hidden /> {tr("assistant.resuming")}
                </p>
              )}

              {empty && (
                <div className="space-y-4 pt-2">
                  <div className="rounded-2xl border border-line bg-white p-4 text-sm leading-relaxed text-ink">
                    <p className="font-semibold">{tr("assistant.hello")}</p>
                    <p className="mt-1 text-soft">
                      {tr("assistant.intro")}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-soft">{tr("assistant.toStart")}</p>
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => send(s)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-line bg-white px-3.5 py-2.5 text-left text-sm text-ink transition-colors hover:border-accent/50 hover:bg-paper"
                      >
                        {s} <ArrowRight size={15} className="shrink-0 text-soft" aria-hidden />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="ml-10 whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-ink px-3.5 py-2.5 text-sm leading-relaxed text-white">
                    {m.texte}
                  </div>
                ) : m.role === "model" ? (
                  <div key={i} className="mr-6 space-y-2.5">
                    <div className="break-words rounded-2xl rounded-bl-md border border-line bg-white px-3.5 py-3 text-sm leading-relaxed text-ink">
                      <AssistantMarkdown text={withoutActionLines(m.texte, m.actions)} onNavigate={close} />
                    </div>
                    {m.actions && m.actions.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {m.actions.map((a) => (
                          <Link
                            key={a.url}
                            href={a.url}
                            onClick={close}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-accent/50 bg-white px-3.5 text-sm font-semibold text-accent-dark transition-colors hover:bg-accent/10"
                          >
                            {a.libelle} <ArrowRight size={14} aria-hidden />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div key={i} role="alert" className="mr-6 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-urgent">
                    <p>{m.texte}</p>
                    <button type="button" onClick={() => retry(m.question)} disabled={pending} className="mt-2 font-semibold underline underline-offset-2">
                      {tr("common.retry")}
                    </button>
                  </div>
                ),
              )}

              {pending && (
                <div className="mr-6 inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3.5" aria-label={tr("assistant.typing")}>
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="size-2 animate-bounce rounded-full bg-soft/60" style={{ animationDelay: `${d * 0.15}s` }} />
                  ))}
                </div>
              )}
            </div>

            {/* ── Saisie ── */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="border-t border-line bg-white px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3"
            >
              <div className="flex items-end gap-2 rounded-2xl border border-[#c5d3e0] bg-white px-3 py-1.5 transition-shadow focus-within:border-accent focus-within:shadow-[0_0_0_3px_rgba(43,102,166,0.15)]">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                  rows={1}
                  maxLength={MAX_LENGTH}
                  placeholder={tr("assistant.placeholder")}
                  aria-label={tr("assistant.inputAria")}
                  className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-base text-ink outline-none [field-sizing:content] placeholder:text-soft/75 sm:text-sm"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || pending}
                  aria-label={tr("common.send")}
                  className="mb-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-[image:var(--accent-grad)] text-white transition-opacity disabled:opacity-35"
                >
                  {pending ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={17} />}
                </button>
              </div>
              <p className="mt-2 text-center text-xs text-soft">{tr("assistant.ephemeral")}</p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── Bouton flottant ── */}
      {!open && (
        <motion.button
          type="button"
          onClick={openPanel}
          aria-label={tr("assistant.open")}
          title="Assistant"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="fixed bottom-20 right-4 z-40 flex h-12 items-center gap-2.5 rounded-full bg-accent pl-5 pr-2 text-sm font-semibold text-white shadow-md transition-shadow hover:shadow-lg sm:right-6 lg:bottom-6"
        >
          <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-accent/20 [animation-duration:3s]" />
          <span className="relative">Chat</span>
          <span className="relative grid size-9 place-items-center rounded-full bg-white/15"><Sparkles size={19} /></span>
        </motion.button>
      )}
    </>
  );
}
