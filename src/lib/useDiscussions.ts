"use client";
// Discussions branchées sur l'API Django : liste, création, lecture et fil de messages (historique paginé + temps réel).
import { useCallback, useMemo, useReducer } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  discussionsApi,
  conversationTitle,
  previewText,
  toMessageView,
  type ApiConversation,
  type ConversationInput,
  type ConversationKind,
  type MessageTag,
  type MessageView,
  type Reaction,
} from "@/lib/api/discussions";
import { useMe } from "@/lib/queries";
import { tr } from "@/lib/i18n-core";

export interface ConversationView {
  id: string;
  kind: ConversationKind;
  title: string;
  description: string;
  context: string | null;
  participantIds: string[];
  participantNames: string[];
  participantCount: number;
  unread: number;
  last: { text: string; senderName: string; senderId: string; date: string } | null;
  lastActivity: string;
  createdAt: string;
  departementId: string | null;
  otherUserId: string | null;
  canManageMembers: boolean;
}

export const discussionKeys = {
  all: ["discussions"] as const,
  list: ["discussions", "list"] as const,
  detail: (id: string) => ["discussions", "detail", id] as const,
  messages: (id: string) => ["discussions", "messages", id] as const,
};

function toView(c: ApiConversation, myName?: string, meId?: string): ConversationView {
  const m = c.dernier_message;
  return {
    id: c.id_conversation,
    kind: c.type_conversation,
    title: conversationTitle(c, myName),
    description: c.description,
    context: c.contexte_nom,
    participantIds: c.participants ?? [],
    participantNames: c.participants_noms ?? [],
    participantCount: c.nb_participants ?? c.participants?.length ?? 0,
    unread: c.nb_non_lus || 0,
    last: m
      ? {
          text: previewText(m),
          senderName: m.expediteur === meId ? tr("labels.you") : m.expediteur_nom,
          senderId: m.expediteur,
          date: m.date_envoi,
        }
      : null,
    lastActivity: c.date_derniere_activite,
    createdAt: c.date_creation,
    departementId: c.departement,
    otherUserId: c.type_conversation === "prive" ? (c.participants ?? []).find((p) => p !== meId) ?? null : null,
    canManageMembers: !!c.peut_gerer_participants,
  };
}

/** Instant en millisecondes, quel que soit le fuseau écrit dans la date ISO. */
const toTime = (iso?: string | null) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? 0 : t;
};

const myFullName =(me?: { prenom?: string; nom?: string } | null) => (me ? `${me.prenom ?? ""} ${me.nom ?? ""}`.trim() : undefined);

/** Toutes les conversations dont l'utilisateur est membre (rafraîchies régulièrement). */
export function useConversations() {
  const { data: me } = useMe();
  const q = useQuery({
    queryKey: discussionKeys.list,
    queryFn: discussionsApi.conversations,
    refetchInterval: 20_000,
    staleTime: 10_000,
  });
  const conversations = useMemo(() => {
    const name = myFullName(me);
    return (q.data ?? [])
      .map((c) => toView(c, name, me?.id_utilisateur))
      .sort((a, b) => toTime(b.last?.date ?? b.lastActivity) - toTime(a.last?.date ?? a.lastActivity));
  }, [q.data, me]);
  const totalUnread = conversations.reduce((acc, c) => acc + c.unread, 0);
  return { ...q, conversations, totalUnread };
}

/** Une conversation : lue depuis la liste en cache, sinon demandée au serveur. */
export function useConversation(id: string) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: discussionKeys.detail(id),
    queryFn: () => discussionsApi.conversation(id),
    enabled: !!id,
    initialData: () => qc.getQueryData<ApiConversation[]>(discussionKeys.list)?.find((c) => c.id_conversation === id),
    retry: false,
  });
  const conversation = useMemo(
    () => (q.data ? toView(q.data, myFullName(me), me?.id_utilisateur) : undefined),
    [q.data, me],
  );
  return { ...q, conversation };
}

export function useCreateConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: ConversationInput) => discussionsApi.create(v),
    onSuccess: () => qc.invalidateQueries({ queryKey: discussionKeys.list }),
  });
}

/** Ouvre (ou crée) la discussion directe avec un collaborateur ; renvoie la conversation. */
export function useOpenDirectConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => discussionsApi.direct(userId),
    onSuccess: (c) => {
      qc.setQueryData(discussionKeys.detail(c.id_conversation), c);
      qc.invalidateQueries({ queryKey: discussionKeys.list });
    },
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useCallback(
    (id: string) => {
      // Mise à jour immédiate du compteur, puis confirmation serveur
      qc.setQueryData<ApiConversation[]>(discussionKeys.list, (prev) =>
        prev?.map((c) => (c.id_conversation === id ? { ...c, nb_non_lus: 0 } : c)),
      );
      discussionsApi.markRead(id).catch(() => {});
    },
    [qc],
  );
}

// ── Fil de messages ──

type LiveState = {
  live: MessageView[]; // reçus en direct ou envoyés pendant la session
  reactions: Record<string, Reaction[]>;
  edits: Record<string, string>;
  deleted: string[];
  tags: Record<string, MessageTag[]>;
};

type LiveAction =
  | { type: "add"; msg: MessageView }
  | { type: "confirm"; tempId: string; msg: MessageView }
  | { type: "fail"; tempId: string }
  | { type: "remove"; id: string }
  | { type: "reactions"; id: string; reactions: Reaction[] }
  | { type: "edit"; id: string; content: string }
  | { type: "delete"; id: string }
  | { type: "undelete"; id: string }
  | { type: "tags"; id: string; tags: MessageTag[] };

function liveReducer(state: LiveState, a: LiveAction): LiveState {
  switch (a.type) {
    case "add": {
      // Mon propre message revenu par WebSocket : il remplace le message « en cours d'envoi » correspondant
      if (a.msg.isMe && !a.msg.pending) {
        if (state.live.some((m) => m.id === a.msg.id)) return state;
        const idx = state.live.findIndex(
          (m) => (m.pending || m.failed) && !m.attachment && m.content.trim() === a.msg.content.trim(),
        );
        if (idx >= 0) {
          const live = [...state.live];
          live[idx] = a.msg;
          return { ...state, live };
        }
      }
      if (state.live.some((m) => m.id === a.msg.id)) return state;
      return { ...state, live: [...state.live, a.msg] };
    }
    case "confirm": {
      const without = state.live.filter((m) => m.id !== a.msg.id || m.id === a.tempId);
      return { ...state, live: without.map((m) => (m.id === a.tempId ? a.msg : m)) };
    }
    case "fail":
      return { ...state, live: state.live.map((m) => (m.id === a.tempId ? { ...m, pending: false, failed: true } : m)) };
    case "remove":
      return { ...state, live: state.live.filter((m) => m.id !== a.id) };
    case "reactions":
      return { ...state, reactions: { ...state.reactions, [a.id]: a.reactions } };
    case "edit":
      return { ...state, edits: { ...state.edits, [a.id]: a.content } };
    case "delete":
      return state.deleted.includes(a.id) ? state : { ...state, deleted: [...state.deleted, a.id] };
    case "undelete":
      return { ...state, deleted: state.deleted.filter((id) => id !== a.id) };
    case "tags":
      return { ...state, tags: { ...state.tags, [a.id]: a.tags } };
  }
}

export function useConversationMessages(conversationId: string) {
  const { data: me } = useMe();
  const meId = me?.id_utilisateur;
  const [state, dispatch] = useReducer(liveReducer, { live: [], reactions: {}, edits: {}, deleted: [], tags: {} });

  const history = useInfiniteQuery({
    queryKey: discussionKeys.messages(conversationId),
    queryFn: ({ pageParam }) => discussionsApi.messages(conversationId, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
    enabled: !!conversationId,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const messages = useMemo(() => {
    const byId = new Map<string, MessageView>();
    const pages = history.data?.pages ?? [];
    // Pages : la première est la plus récente → on remonte du plus ancien au plus récent
    for (let p = pages.length - 1; p >= 0; p--) {
      for (let i = pages[p].results.length - 1; i >= 0; i--) {
        const m = pages[p].results[i];
        if (m.est_supprime) continue;
        byId.set(m.id_message, toMessageView(m, meId));
      }
    }
    const confirmedLive = state.live.filter((m) => !byId.has(m.id));
    const all = [...byId.values(), ...confirmedLive]
      .filter((m) => !state.deleted.includes(m.id))
      .map((m) => ({
        ...m,
        isMe: m.isMe || (!!meId && m.senderId === meId),
        reactions: state.reactions[m.id] ?? m.reactions,
        tags: state.tags[m.id] ?? m.tags,
        content: state.edits[m.id] ?? m.content,
        edited: m.edited || state.edits[m.id] !== undefined,
      }));
    // Tri chronologique sur l'instant réel : l'API REST renvoie l'heure locale (+01:00) et le
    // WebSocket l'heure UTC (+00:00), une comparaison de texte mélangerait donc les messages.
    // Les messages encore en cours d'envoi restent en bas ; à instant égal, l'ordre d'arrivée est conservé.
    return all.sort((a, b) => {
      const pa = a.pending ? 1 : 0;
      const pb = b.pending ? 1 : 0;
      if (pa !== pb) return pa - pb;
      return toTime(a.date) - toTime(b.date);
    });
  }, [history.data, state, meId]);

  return {
    messages,
    dispatch,
    isLoading: history.isLoading,
    error: history.error,
    hasOlder: !!history.hasNextPage,
    loadOlder: history.fetchNextPage,
    isLoadingOlder: history.isFetchingNextPage,
  };
}
