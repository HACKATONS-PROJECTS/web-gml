"use client";
import { getDateLocale, tr } from "@/lib/i18n-core";

import { useEffect, useRef, useState, useCallback, useMemo, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  Building2,
  CheckCheck,
  Clock3,
  Download,
  FileText,
  FolderKanban,
  Globe2,
  Image as ImageIcon,
  Loader2,
  Lock,
  MapPin,
  Mic,
  Paperclip,
  Pause,
  Play,
  RotateCcw,
  Search,
  Send,
  Smile,
  SmilePlus,
  Trash2,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import Modal from "@/components/admin/Modal";
import MembersPanel from "./MembersPanel";
import MessageMenu, { useLongPress, type MessageMenuState } from "./MessageMenu";
import MessageText from "./MessageText";
import { avatarTone, conversationInitials, personInitials } from "@/lib/chat-avatar";
import { getErrorMessage } from "@/lib/api/client";
import { KIND_LABEL, MESSAGE_TAGS, type ConversationKind, type MessageTag, type MessageView } from "@/lib/api/discussions";
import type { ConversationView } from "@/lib/useDiscussions";

const QUICK_EMOJIS = ["👍", "❤️", "🔥", "👏", "🎯", "🙌"];
const EMOJI_PICKER_LIST = [
  "👍", "👏", "🙌", "🤝", "💪", "👌",
  "❤️", "🔥", "⭐", "🎉", "🚀", "💡",
  "✅", "⚠️", "📌", "📋", "📊", "🎯",
  "😊", "🙏", "👀", "🛠️", "📸", "📝",
];
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const DOC_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.zip";

export const KIND_ICON: Record<ConversationKind, typeof MapPin> = {
  prive: Lock,
  groupe: UsersRound,
  mission: MapPin,
  projet: FolderKanban,
  departement: Building2,
  site: Building2,
  entreprise: Globe2,
};

export interface ChatMember {
  id: string;
  name: string;
  role: string;
  department: string;
  online: boolean;
  isMe: boolean;
  /** Membre de droit d'un salon automatique */
  auto?: boolean;
  /** Le gestionnaire peut le retirer */
  removable?: boolean;
}

interface ChatWindowProps {
  conversation: ConversationView;
  messages: MessageView[];
  members: ChatMember[];
  /** Collaborateurs qui peuvent être ajoutés */
  candidates?: ChatMember[];
  /** Présents seulement si l'utilisateur gère les participants */
  onAddMembers?: (ids: string[]) => Promise<unknown>;
  onRemoveMember?: (id: string) => Promise<unknown>;
  isLoading?: boolean;
  hasOlder?: boolean;
  isLoadingOlder?: boolean;
  onLoadOlder?: () => Promise<unknown> | void;
  onSendText: (text: string) => void;
  onSendFile: (file: File, caption: string) => void;
  onRetry: (msg: MessageView) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  /** Suppression (logique) ; rejette en cas de refus du serveur */
  onDelete?: (msg: MessageView) => Promise<void>;
  onToggleTag?: (msg: MessageView, tag: MessageTag) => Promise<void>;
  /** Le gestionnaire de la conversation peut supprimer les messages des autres */
  canModerate?: boolean;
  isConnected?: boolean;
  typingUsers?: Map<string, string>;
  onTyping?: () => void;
  onStopTyping?: () => void;
}

const EMPTY_MAP = new Map<string, string>();
const noopSubscribe = () => () => {};

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString(getDateLocale(), { hour: "2-digit", minute: "2-digit" });
const dayKey = (iso: string) => new Date(iso).toDateString();
function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return tr("common.today");
  if (d.toDateString() === yesterday.toDateString()) return tr("chat.yesterday");
  return d.toLocaleDateString(getDateLocale(), {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(d.getFullYear() !== today.getFullYear() ? { year: "numeric" } : {}),
  });
}
const formatSize = (b: number) =>
  !b ? "" : b < 1024 * 1024 ? tr("labels.size.kb", { n: Math.max(1, Math.round(b / 1024)) }) : tr("labels.size.mb", { n: (b / 1024 / 1024).toFixed(1) });
const formatSeconds = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Lecteur de note vocale (fichier audio réel). */
function AudioBubble({ src, isMe }: { src: string; isMe: boolean }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };

  return (
    <div className="flex min-w-[220px] items-center gap-3 py-0.5">
      <audio
        ref={ref}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
          setCurrent(0);
        }}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => {
          const a = e.currentTarget;
          setCurrent(a.currentTime);
          if (Number.isFinite(a.duration) && a.duration > 0) setProgress((a.currentTime / a.duration) * 100);
        }}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? tr("chat.pause") : tr("chat.playVoice")}
        className={`grid size-9 shrink-0 place-items-center rounded-full transition-transform active:scale-95 ${
          isMe ? "bg-white text-ink" : "bg-ink text-white"
        }`}
      >
        {playing ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
      </button>
      <div className="flex-1">
        <div
          className={`relative h-1.5 cursor-pointer rounded-full ${isMe ? "bg-white/25" : "bg-stone-200"}`}
          onClick={(e) => {
            const a = ref.current;
            if (!a || !Number.isFinite(a.duration)) return;
            const r = e.currentTarget.getBoundingClientRect();
            a.currentTime = ((e.clientX - r.left) / r.width) * a.duration;
          }}
        >
          <span className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${progress}%` }} />
        </div>
        <span className={`mt-1.5 block text-xs tabular-nums ${isMe ? "text-white/75" : "text-soft"}`}>
          🎤 {playing || current > 0 ? formatSeconds(current) : duration ? formatSeconds(duration) : tr("labels.attachments.audio")}
        </span>
      </div>
    </div>
  );
}

export default function ChatWindow({
  conversation,
  messages,
  members,
  candidates = [],
  onAddMembers,
  onRemoveMember,
  isLoading = false,
  hasOlder = false,
  isLoadingOlder = false,
  onLoadOlder,
  onSendText,
  onSendFile,
  onRetry,
  onToggleReaction,
  onDelete,
  onToggleTag,
  canModerate = false,
  isConnected = false,
  typingUsers = EMPTY_MAP,
  onTyping,
  onStopTyping,
}: ChatWindowProps) {
  const [inputText, setInputText] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [openPopover, setOpenPopover] = useState<"attach" | "emoji" | null>(null);
  const [reactionTarget, setReactionTarget] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<{ file: File; preview?: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Enregistrement vocal
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const discardRef = useRef(false);
  // Détecté après le montage pour que le rendu serveur et le premier rendu client soient identiques
  const canRecord = useSyncExternalStore(
    noopSubscribe,
    () => !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined",
    () => false,
  );

  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [menu, setMenu] = useState<MessageMenuState | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const longPress = useLongPress<MessageView>((msg, x, y) => setMenu({ msg, x, y }));
  const tagLabel = useMemo(() => new Map(MESSAGE_TAGS.map((t) => [t.id, t])), []);

  // Défilement
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState(false);
  const [unreadWhileScrolled, setUnreadWhileScrolled] = useState(0);
  const isNearBottomRef = useRef(true);
  const lastMessageIdRef = useRef<string | null>(null);
  const didInitialScrollRef = useRef(false);

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  const TypeIcon = KIND_ICON[conversation.kind];
  const kindLabel = KIND_LABEL[conversation.kind];
  const onlineCount = members.filter((m) => m.online).length;
  const subtitle = conversation.context && conversation.context !== conversation.title ? conversation.context : kindLabel;

  const scrollToBottom = useCallback((smooth = true) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    setUnreadWhileScrolled(0);
  }, []);

  // Premier affichage de l'historique : directement en bas
  useEffect(() => {
    if (isLoading || didInitialScrollRef.current) return;
    didInitialScrollRef.current = true;
    lastMessageIdRef.current = messages[messages.length - 1]?.id ?? null;
    requestAnimationFrame(() => scrollToBottom(false));
  }, [isLoading, messages, scrollToBottom]);

  // Nouveau message en bas du fil (le chargement de messages plus anciens n'est pas concerné)
  useEffect(() => {
    if (!didInitialScrollRef.current) return;
    const last = messages[messages.length - 1];
    if (!last || last.id === lastMessageIdRef.current) return;
    lastMessageIdRef.current = last.id;
    if (last.isMe || isNearBottomRef.current) requestAnimationFrame(() => scrollToBottom(true));
    else setUnreadWhileScrolled((n) => n + 1);
  }, [messages, scrollToBottom]);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const isNear = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    isNearBottomRef.current = isNear;
    setShowScrollBottomBtn(!isNear);
    if (isNear) setUnreadWhileScrolled(0);
  }, []);

  const loadOlder = async () => {
    const el = scrollContainerRef.current;
    if (!el || !onLoadOlder) return;
    const prevHeight = el.scrollHeight;
    const prevTop = el.scrollTop;
    await onLoadOlder();
    // On garde le même message sous les yeux après l'ajout en haut du fil
    requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight - prevHeight + prevTop;
    });
  };

  // Fermer les menus flottants au clic extérieur / Échap
  useEffect(() => {
    if (!openPopover && !reactionTarget) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (openPopover && composerRef.current && !composerRef.current.contains(target)) setOpenPopover(null);
      if (reactionTarget && !target.closest?.("[data-reaction-zone]")) setReactionTarget(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenPopover(null);
        setReactionTarget(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openPopover, reactionTarget]);

  useEffect(() => {
    if (!selectedImage) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelectedImage(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selectedImage]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  // Libérer l'aperçu local du fichier choisi
  useEffect(() => {
    const url = pendingFile?.preview;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [pendingFile]);

  // Chronomètre d'enregistrement
  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isRecording]);

  // Arrêt du micro si on quitte la page pendant un enregistrement
  useEffect(
    () => () => {
      discardRef.current = true;
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    },
    [],
  );

  const resizeTextarea = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 144)}px`;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    resizeTextarea();
    if (onTyping) {
      if (!typingTimeoutRef.current) onTyping();
      else clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        onStopTyping?.();
        typingTimeoutRef.current = null;
      }, 2500);
    }
  };

  const stopTypingNow = () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
      onStopTyping?.();
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = inputText.trim();
    if (pendingFile) {
      onSendFile(pendingFile.file, clean);
      setPendingFile(null);
    } else if (clean) {
      onSendText(clean);
    } else return;
    setInputText("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    stopTypingNow();
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const pickFile = (files: FileList | null) => {
    setOpenPopover(null);
    const file = files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setNotice(tr("chat.fileTooBig"));
      return;
    }
    setPendingFile({ file, preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined });
    textareaRef.current?.focus();
  };

  const startRecording = async () => {
    setOpenPopover(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"].find(
        (m) => MediaRecorder.isTypeSupported?.(m),
      );
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      discardRef.current = false;
      rec.ondataavailable = (ev) => ev.data.size > 0 && chunksRef.current.push(ev.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsRecording(false);
        if (discardRef.current || chunksRef.current.length === 0) return;
        const type = rec.mimeType || "audio/webm";
        const ext = type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : "webm";
        const blob = new Blob(chunksRef.current, { type });
        onSendFile(new File([blob], `note-vocale-${Date.now()}.${ext}`, { type }), "");
      };
      recorderRef.current = rec;
      rec.start();
      setRecordingSeconds(0);
      setIsRecording(true);
    } catch {
      setNotice(tr("chat.micDenied"));
    }
  };

  const stopRecording = (discard: boolean) => {
    discardRef.current = discard;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    else setIsRecording(false);
  };

  const handleAddEmoji = (emoji: string) => {
    const ta = textareaRef.current;
    if (ta && typeof ta.selectionStart === "number") {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      setInputText((prev) => prev.slice(0, start) + emoji + prev.slice(end));
      requestAnimationFrame(() => {
        ta.focus();
        ta.setSelectionRange(start + emoji.length, start + emoji.length);
      });
    } else {
      setInputText((prev) => prev + emoji);
    }
  };

  const filteredMessages = useMemo(() => {
    if (!searchQuery.trim()) return messages;
    const q = searchQuery.toLowerCase();
    return messages.filter(
      (m) =>
        m.content.toLowerCase().includes(q) ||
        m.senderName.toLowerCase().includes(q) ||
        (m.attachment?.name.toLowerCase().includes(q) ?? false),
    );
  }, [messages, searchQuery]);

  const typingList = Array.from(typingUsers.values());
  const typingText =
    typingList.length === 1
      ? tr("chat.typingOne", { name: typingList[0].split(" ")[0] })
      : typingList.length > 1
        ? tr("chat.typingMany", { names: typingList.slice(0, 2).map((n) => n.split(" ")[0]).join(", ") })
        : "";

  const iconBtn =
    "grid size-10 shrink-0 place-items-center rounded-full text-soft transition-colors hover:bg-paper hover:text-ink active:scale-95";
  const canSend = !!inputText.trim() || !!pendingFile;

  return (
    <div className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-cream">
      {/* ── En-tête ── */}
      <header className="z-20 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-white px-2 sm:gap-3 sm:px-4">
        <Link href="/discussions" aria-label={tr("chat.backToList")} title={tr("chat.backToList")} className={iconBtn}>
          <ArrowLeft size={20} />
        </Link>

        <button
          type="button"
          onClick={() => setShowMembersModal(true)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1 pr-2 text-left transition-colors hover:bg-paper/70"
          title={tr("chat.seeMembers")}
        >
          <span className="relative shrink-0">
            <span
              className={`grid size-10 place-items-center font-display text-sm font-bold ${
                conversation.kind === "prive" ? "rounded-full" : "rounded-xl"
              } ${avatarTone(conversation.id)}`}
              aria-hidden
            >
              {conversation.kind === "prive" ? personInitials(conversation.title) : conversationInitials(conversation.title)}
            </span>
            <span
              className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-white ${isConnected ? "bg-ok" : "bg-stone-300"}`}
              title={isConnected ? tr("chat.connected") : tr("chat.connecting")}
            />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold leading-tight text-ink">{conversation.title}</span>
            <span className="mt-0.5 block truncate text-xs text-soft">
              {typingText ? (
                <span className="font-medium text-accent-dark">{typingText}</span>
              ) : (
                <>
                  <TypeIcon size={12} className="mr-1 inline -translate-y-px" aria-hidden />
                  {subtitle} · {tr(conversation.participantCount > 1 ? "chat.membersMany" : "chat.membersOne", { count: conversation.participantCount })}
                  {onlineCount > 1 ? ` · ${tr("chat.onlineCount", { count: onlineCount })}` : ""}
                </>
              )}
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setIsSearching((v) => !v);
              if (isSearching) setSearchQuery("");
            }}
            aria-label={tr("chat.searchMessages")}
            aria-pressed={isSearching}
            title={tr("chat.searchMessages")}
            className={`${iconBtn} ${isSearching ? "!bg-accent/15 !text-accent-dark" : ""}`}
          >
            <Search size={18} />
          </button>

          <button
            type="button"
            onClick={() => setShowMembersModal(true)}
            aria-label={tr("chat.seeParticipants")}
            title={tr("chat.members")}
            className="hidden h-10 items-center gap-2 rounded-full border border-line bg-white pl-1.5 pr-3 transition-colors hover:bg-paper sm:flex"
          >
            <span className="flex -space-x-2">
              {members.slice(0, 3).map((p) => (
                <span key={p.id} className={`grid size-7 place-items-center rounded-full text-xs font-bold ring-2 ring-white ${avatarTone(p.id)}`}>
                  {personInitials(p.name)}
                </span>
              ))}
            </span>
            <span className="text-sm font-medium text-ink">{conversation.participantCount}</span>
          </button>
          <button type="button" onClick={() => setShowMembersModal(true)} aria-label={tr("chat.seeParticipants")} className={`${iconBtn} sm:hidden`}>
            <Users size={18} />
          </button>
        </div>
      </header>

      {isSearching && (
        <div className="z-10 flex shrink-0 items-center gap-2 border-b border-line bg-white px-4 py-2">
          <Search size={16} className="shrink-0 text-stone-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr("chat.filterPlaceholder")}
            autoFocus
            className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-ink placeholder:text-stone-400 focus:outline-none"
          />
          {searchQuery && (
            <span className="shrink-0 text-xs font-medium text-soft">
              {tr("chat.results", { count: filteredMessages.length })}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setIsSearching(false);
              setSearchQuery("");
            }}
            aria-label={tr("chat.closeSearch")}
            className="grid size-8 place-items-center rounded-full text-stone-500 hover:bg-paper hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* ── Fil de messages ── */}
      <div className="relative min-h-0 flex-1">
        <div ref={scrollContainerRef} onScroll={handleScroll} className="chat-scroll h-full overflow-y-auto overscroll-contain">
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-end px-3 pb-4 pt-5 sm:px-6">
            {hasOlder && !searchQuery ? (
              <div className="mb-4 flex justify-center">
                <button
                  type="button"
                  onClick={loadOlder}
                  disabled={isLoadingOlder}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-1.5 text-sm font-medium text-soft shadow-sm transition-colors hover:bg-paper hover:text-ink disabled:opacity-60"
                >
                  {isLoadingOlder && <Loader2 size={14} className="animate-spin" />}
                  {tr("chat.olderMessages")}
                </button>
              </div>
            ) : (
              !isLoading && (
                <div className="mb-6 flex flex-col items-center text-center">
                  <span
                    className={`grid size-14 place-items-center font-display text-lg font-bold ${
                      conversation.kind === "prive" ? "rounded-full" : "rounded-2xl"
                    } ${avatarTone(conversation.id)}`}
                    aria-hidden
                  >
                    {conversation.kind === "prive" ? personInitials(conversation.title) : conversationInitials(conversation.title)}
                  </span>
                  <h3 className="mt-3 font-display text-base font-semibold text-ink">{conversation.title}</h3>
                  {conversation.description && (
                    <p className="mt-1 max-w-md text-sm leading-relaxed text-soft">{conversation.description}</p>
                  )}
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs text-soft">
                    <TypeIcon size={12} aria-hidden />
                    {kindLabel}
                    {conversation.context && conversation.context !== conversation.title ? ` · ${conversation.context}` : ""}
                    {` · ${tr("chat.createdOn", { date: new Date(conversation.createdAt).toLocaleDateString(getDateLocale(), { day: "numeric", month: "long" }) })}`}
                  </span>
                </div>
              )
            )}

            {isLoading && (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-soft">
                <Loader2 size={16} className="animate-spin" /> {tr("chat.loadingMessages")}
              </div>
            )}

            {!isLoading && messages.length === 0 && (
              <p className="pb-6 text-center text-sm text-soft">{tr("chat.noMessages")}</p>
            )}

            {searchQuery && filteredMessages.length === 0 && (
              <p className="py-8 text-center text-sm text-soft">{tr("chat.noMatch", { q: searchQuery })}</p>
            )}

            {filteredMessages.map((msg, index) => {
              const isMe = msg.isMe;
              const prevMsg = index > 0 ? filteredMessages[index - 1] : null;
              const nextMsg = index < filteredMessages.length - 1 ? filteredMessages[index + 1] : null;
              const newDay = !prevMsg || dayKey(prevMsg.date) !== dayKey(msg.date);
              const closeInTime = !!prevMsg && new Date(msg.date).getTime() - new Date(prevMsg.date).getTime() < 5 * 60_000;
              const isConsecutive = !newDay && !!prevMsg && prevMsg.senderId === msg.senderId && closeInTime;
              const nextIsSame =
                !!nextMsg &&
                nextMsg.senderId === msg.senderId &&
                dayKey(nextMsg.date) === dayKey(msg.date) &&
                new Date(nextMsg.date).getTime() - new Date(msg.date).getTime() < 5 * 60_000;
              const isLastOfGroup = !nextIsSame;
              const subText = isMe ? "text-white/75" : "text-soft";
              const showPicker = reactionTarget === msg.id;
              const att = msg.attachment;
              const media = att && (att.kind === "image" || att.kind === "video");

              return (
                <div key={msg.id}>
                  {newDay && (
                    <div className="my-4 flex items-center justify-center">
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-medium capitalize text-soft shadow-sm ring-1 ring-line">
                        {dayLabel(msg.date)}
                      </span>
                    </div>
                  )}

                  <div className={`group flex items-end gap-2 ${isMe ? "justify-end" : "justify-start"} ${isConsecutive ? "mt-1" : "mt-4"}`}>
                    {!isMe && (
                      <div className="w-8 shrink-0">
                        {isLastOfGroup && (
                          <span className={`grid size-8 place-items-center rounded-full text-xs font-bold ${avatarTone(msg.senderId)}`} title={msg.senderName}>
                            {personInitials(msg.senderName)}
                          </span>
                        )}
                      </div>
                    )}

                    <div className={`flex max-w-[82%] flex-col sm:max-w-[68%] ${isMe ? "items-end" : "items-start"}`}>
                      {!isMe && !isConsecutive && conversation.kind !== "prive" && (
                        <span className="mb-1 ml-3 text-xs font-semibold text-ink">{msg.senderName}</span>
                      )}

                      <div className="relative flex items-center gap-1" data-reaction-zone>
                        {!msg.pending && !msg.failed && (
                          <button
                            type="button"
                            onClick={() => setReactionTarget(showPicker ? null : msg.id)}
                            aria-label={tr("chat.react")}
                            className={`grid size-8 shrink-0 place-items-center rounded-full text-stone-400 opacity-0 transition-opacity hover:bg-white hover:text-ink focus-visible:opacity-100 group-hover:opacity-100 ${
                              isMe ? "order-first" : "order-last"
                            } ${showPicker ? "opacity-100" : ""}`}
                          >
                            <SmilePlus size={16} />
                          </button>
                        )}

                        {showPicker && (
                          <div
                            className={`absolute -top-11 z-20 flex items-center gap-0.5 rounded-full border border-line bg-white px-1.5 py-1 shadow-lg ${
                              isMe ? "right-0" : "left-0"
                            }`}
                          >
                            {QUICK_EMOJIS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => {
                                  onToggleReaction(msg.id, emoji);
                                  setReactionTarget(null);
                                }}
                                className="grid size-8 place-items-center rounded-full text-lg transition-transform hover:scale-125 hover:bg-paper"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}

                        <div
                          onDoubleClick={() => !msg.pending && setReactionTarget(msg.id)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setReactionTarget(null);
                            setMenu({ msg, x: e.clientX, y: e.clientY });
                          }}
                          {...longPress(msg)}
                          style={{ WebkitTouchCallout: "none" }}
                          className={`min-w-0 rounded-2xl px-3.5 py-2.5 ${msg.pending ? "opacity-70" : ""} ${menu?.msg.id === msg.id ? "ring-2 ring-accent/60" : ""} ${
                            isMe
                              ? `bg-ink text-white ${isLastOfGroup ? "rounded-br-md" : ""}`
                              : `border border-line bg-white text-ink shadow-[0_1px_1px_rgba(1,22,39,0.04)] ${isLastOfGroup ? "rounded-bl-md" : ""}`
                          }`}
                        >
                          {msg.replyToText && (
                            <div className={`mb-2 rounded-lg border-l-2 border-accent px-2.5 py-1.5 text-xs ${isMe ? "bg-white/10 text-white/80" : "bg-paper text-soft"}`}>
                              {msg.replyToText}
                            </div>
                          )}

                          {att?.kind === "image" && (
                            <button
                              type="button"
                              onClick={() => setSelectedImage(att.url)}
                              className="-mx-1.5 -mt-1 mb-2 block overflow-hidden rounded-xl"
                              aria-label={tr("chat.enlargePhoto")}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={att.url} alt={att.name} className="max-h-72 w-full object-cover transition-transform duration-300 hover:scale-[1.02]" />
                            </button>
                          )}

                          {att?.kind === "video" && (
                            <div className="-mx-1.5 -mt-1 mb-2 overflow-hidden rounded-xl bg-black">
                              <video controls preload="metadata" src={att.url} className="max-h-64 w-full" />
                            </div>
                          )}

                          {att?.kind === "audio" && <AudioBubble src={att.url} isMe={isMe} />}

                          {att?.kind === "file" && (
                            <a
                              href={msg.pending ? undefined : att.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={att.name}
                              className={`mb-1.5 flex items-center gap-3 rounded-xl p-2.5 transition-colors ${
                                isMe ? "bg-white/10 hover:bg-white/15" : "border border-line bg-paper/60 hover:bg-paper"
                              }`}
                            >
                              <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${isMe ? "bg-white/15" : "bg-white text-urgent"}`}>
                                <FileText size={20} />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold">{att.name}</span>
                                <span className={`block text-xs ${subText}`}>
                                  {[formatSize(att.size), att.name.split(".").pop()?.toUpperCase()].filter(Boolean).join(" · ")}
                                </span>
                              </span>
                              <Download size={16} className="shrink-0 opacity-70" />
                            </a>
                          )}

                          {msg.content && <MessageText text={msg.content} isMe={isMe} className={media ? "px-0.5" : ""} />}

                          <span className={`mt-1 flex items-center justify-end gap-1 text-xs tabular-nums ${isMe ? "text-white/60" : "text-stone-400"}`}>
                            {msg.edited && <span>{tr("chat.edited")} ·</span>}
                            {timeOf(msg.date)}
                            {isMe &&
                              (msg.failed ? (
                                <AlertCircle size={14} className="text-red-300" aria-label={tr("chat.sendFailed")} />
                              ) : msg.pending ? (
                                <Clock3 size={13} aria-label={tr("chat.sending")} />
                              ) : (
                                <CheckCheck size={14} className="text-accent" aria-label={tr("chat.sent")} />
                              ))}
                          </span>
                        </div>
                      </div>

                      {msg.failed && (
                        <button
                          type="button"
                          onClick={() => onRetry(msg)}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-urgent hover:underline"
                        >
                          <RotateCcw size={12} /> {tr("chat.sendFailed")} · {tr("common.retry")}
                        </button>
                      )}

                      {msg.tags.length > 0 && (
                        <div className={`mt-1 flex flex-wrap gap-1 ${isMe ? "justify-end" : ""}`}>
                          {msg.tags.map((code) => {
                            const t = tagLabel.get(code);
                            return t ? (
                              <span key={code} className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${t.className}`}>
                                {t.label}
                              </span>
                            ) : null;
                          })}
                        </div>
                      )}

                      {msg.reactions.length > 0 && (
                        <div className={`-mt-1.5 flex flex-wrap gap-1 ${isMe ? "mr-2 justify-end" : "ml-2"}`}>
                          {msg.reactions.map((r) => (
                            <button
                              key={r.emoji}
                              type="button"
                              onClick={() => onToggleReaction(msg.id, r.emoji)}
                              aria-pressed={r.active}
                              className={`relative inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold shadow-sm transition-transform active:scale-90 ${
                                r.active ? "border-accent/60 bg-[#e8f0f9] text-ink" : "border-line bg-white text-soft hover:bg-paper"
                              }`}
                            >
                              <span>{r.emoji}</span>
                              <span>{r.count}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {showScrollBottomBtn && (
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            aria-label={tr("chat.goToLast")}
            className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-2 text-sm font-medium text-ink shadow-lg transition-colors hover:bg-paper sm:right-6"
          >
            <ArrowDown size={16} />
            {unreadWhileScrolled > 0 ? (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs font-bold text-white">{unreadWhileScrolled}</span>
            ) : (
              <span className="hidden sm:inline">{tr("chat.lastMessage")}</span>
            )}
          </button>
        )}
      </div>

      {/* ── Zone de saisie ── */}
      <div
        ref={composerRef}
        className="relative z-20 shrink-0 border-t border-line bg-white px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:px-4 sm:pt-3 sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
      >
        <input ref={mediaInputRef} type="file" accept="image/*,video/*" hidden onChange={(e) => (pickFile(e.target.files), (e.target.value = ""))} />
        <input ref={docInputRef} type="file" accept={DOC_ACCEPT} hidden onChange={(e) => (pickFile(e.target.files), (e.target.value = ""))} />

        {notice && (
          <div role="status" className="glass absolute bottom-full left-1/2 mb-2 flex w-[min(28rem,calc(100%-1rem))] -translate-x-1/2 items-center gap-2 px-3 py-2 text-sm text-ink">
            <AlertCircle size={16} className="shrink-0 text-urgent" />
            <span className="flex-1">{notice}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label={tr("common.close")} className="text-stone-400 hover:text-ink">
              <X size={14} />
            </button>
          </div>
        )}

        {openPopover === "attach" && (
          <div className="glass absolute bottom-full left-2 mb-2 w-64 p-1.5 sm:left-4">
            {[
              { id: "media", label: tr("chat.photoVideo"), hint: tr("chat.fromDevice"), icon: ImageIcon, tone: "bg-[#d6eadc] text-[#1b5233]", input: mediaInputRef },
              { id: "doc", label: tr("labels.attachments.file"), hint: tr("chat.docHint"), icon: FileText, tone: "bg-[#f3d9d2] text-[#7a3326]", input: docInputRef },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => item.input.current?.click()}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-paper"
              >
                <span className={`grid size-9 place-items-center rounded-full ${item.tone}`}>
                  <item.icon size={17} />
                </span>
                <span>
                  <span className="block text-sm font-medium text-ink">{item.label}</span>
                  <span className="block text-xs text-soft">{item.hint}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {openPopover === "emoji" && (
          <div className="glass absolute bottom-full left-2 mb-2 w-[min(20rem,calc(100%-1rem))] p-2 sm:left-4">
            <div className="grid grid-cols-6 gap-1">
              {EMOJI_PICKER_LIST.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleAddEmoji(emoji)}
                  className="grid aspect-square place-items-center rounded-lg text-xl transition-transform hover:scale-110 hover:bg-paper"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Fichier prêt à partir */}
        {pendingFile && !isRecording && (
          <div className="mx-auto mb-2 flex max-w-3xl items-center gap-3 rounded-2xl border border-line bg-paper/60 p-2 pr-3">
            {pendingFile.preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={pendingFile.preview} alt="" className="size-12 rounded-xl object-cover" />
            ) : (
              <span className="grid size-12 place-items-center rounded-xl bg-white text-soft">
                <FileText size={20} />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-ink">{pendingFile.file.name}</span>
              <span className="block text-xs text-soft">{formatSize(pendingFile.file.size)} · {tr("chat.addMessageIfNeeded")}</span>
            </span>
            <button type="button" onClick={() => setPendingFile(null)} aria-label={tr("chat.removeFile")} className="grid size-8 place-items-center rounded-full text-soft hover:bg-white hover:text-ink">
              <X size={16} />
            </button>
          </div>
        )}

        {isRecording ? (
          <div className="mx-auto flex max-w-3xl items-center gap-2">
            <button type="button" onClick={() => stopRecording(true)} aria-label={tr("chat.cancelRecording")} className={iconBtn}>
              <Trash2 size={18} />
            </button>
            <div className="flex h-11 flex-1 items-center gap-3 rounded-full bg-paper px-4">
              <span className="size-2.5 shrink-0 animate-pulse rounded-full bg-urgent" />
              <span className="text-sm font-medium tabular-nums text-ink">{formatSeconds(recordingSeconds)}</span>
              <span className="truncate text-sm text-soft">{tr("chat.recording")}</span>
            </div>
            <button
              type="button"
              onClick={() => stopRecording(false)}
              aria-label={tr("chat.sendVoice")}
              className="grid size-11 shrink-0 place-items-center rounded-full text-ink shadow-md transition-transform active:scale-95"
              style={{ background: "var(--accent-grad)" }}
            >
              <Send size={18} />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mx-auto flex max-w-3xl items-end gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setOpenPopover((p) => (p === "attach" ? null : "attach"))}
              aria-label={tr("chat.attachFile")}
              aria-expanded={openPopover === "attach"}
              title={tr("chat.attachHint")}
              className={`${iconBtn} mb-0.5 ${openPopover === "attach" ? "!bg-accent/15 !text-accent-dark" : ""}`}
            >
              <Paperclip size={20} />
            </button>

            <div className="flex min-h-11 min-w-0 flex-1 items-end rounded-3xl border border-line bg-paper/60 transition-colors focus-within:border-accent focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(43,102,166,0.12)]">
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onBlur={stopTypingNow}
                maxLength={5000}
                placeholder={pendingFile ? tr("chat.addCaption") : tr("chat.writeMessage")}
                aria-label={tr("chat.message")}
                className="max-h-36 min-w-0 flex-1 resize-none bg-transparent py-2.5 pl-4 pr-1 text-[15px] leading-relaxed text-ink placeholder:text-stone-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpenPopover((p) => (p === "emoji" ? null : "emoji"))}
                aria-label={tr("chat.addEmoji")}
                aria-expanded={openPopover === "emoji"}
                className={`mb-0.5 mr-0.5 grid size-10 shrink-0 place-items-center rounded-full transition-colors hover:text-ink ${
                  openPopover === "emoji" ? "text-accent-dark" : "text-stone-400"
                }`}
              >
                <Smile size={20} />
              </button>
            </div>

            {canSend || !canRecord ? (
              <button
                type="submit"
                disabled={!canSend}
                aria-label={tr("chat.sendMessage")}
                title={tr("chat.sendEnter")}
                className="mb-0.5 grid size-11 shrink-0 place-items-center rounded-full text-ink shadow-md transition-transform hover:brightness-105 active:scale-95 disabled:opacity-40 disabled:shadow-none"
                style={{ background: "var(--accent-grad)" }}
              >
                <Send size={18} />
              </button>
            ) : (
              <button
                type="button"
                onClick={startRecording}
                aria-label={tr("chat.recordVoice")}
                title={tr("labels.attachments.audio")}
                className="mb-0.5 grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white transition-transform active:scale-95"
              >
                <Mic size={18} />
              </button>
            )}
          </form>
        )}
      </div>

      {menu && (
        <MessageMenu
          key={menu.msg.id}
          state={menu}
          quickEmojis={QUICK_EMOJIS}
          canDelete={menu.msg.isMe || canModerate}
          onClose={closeMenu}
          onReact={(emoji) => onToggleReaction(menu.msg.id, emoji)}
          onCopied={() => setNotice(tr("chat.copied"))}
          onToggleTag={
            onToggleTag ? (tag) => onToggleTag(menu.msg, tag).catch((e) => setNotice(getErrorMessage(e))) : undefined
          }
          onDelete={
            onDelete
              ? () => onDelete(menu.msg).catch((e) => setNotice(getErrorMessage(e)))
              : undefined
          }
        />
      )}

      {/* ── Membres ── */}
      <Modal
        open={showMembersModal}
        onClose={() => setShowMembersModal(false)}
        size="sm"
        icon={<Users size={18} />}
        title={conversation.kind === "prive" ? tr("labels.privateConversation") : tr("chat.roomMembers")}
        subtitle={`${conversation.participantCount} participant${conversation.participantCount > 1 ? "s" : ""}${onlineCount ? ` · ${onlineCount} en ligne` : ""}`}
      >
        {conversation.description && <p className="mb-4 text-sm leading-relaxed text-soft">{conversation.description}</p>}
        <MembersPanel
          members={members}
          candidates={candidates}
          isAutomaticRoom={!["prive", "groupe"].includes(conversation.kind)}
          onAdd={onAddMembers}
          onRemove={onRemoveMember}
        />
      </Modal>

      {selectedImage &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={tr("chat.photoPreview")}
            onClick={() => setSelectedImage(null)}
            className="fixed inset-0 z-[100] grid place-items-center bg-black/85 p-4 backdrop-blur-sm"
          >
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              aria-label={tr("chat.closePreview")}
              className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X size={20} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={selectedImage} alt={tr("chat.photoPreview")} onClick={(e) => e.stopPropagation()} className="max-h-[88vh] max-w-full rounded-xl object-contain shadow-2xl" />
          </div>,
          document.body,
        )}
    </div>
  );
}
