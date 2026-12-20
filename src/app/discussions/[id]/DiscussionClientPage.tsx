"use client";
import { tr } from "@/lib/i18n-core";

import { useCallback, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, MessageSquare } from "lucide-react";
import ChatWindow, { type ChatMember } from "@/components/chat/ChatWindow";
import {
  discussionKeys,
  useConversation,
  useConversationMessages,
  useMarkRead,
} from "@/lib/useDiscussions";
import { useDirectory, useMe } from "@/lib/queries";
import { useChatWebSocket, type WsIncomingMessage } from "@/lib/useChatWebSocket";
import {
  attachmentKind,
  buildAttachment,
  discussionsApi,
  toReactions,
  type MessageTag,
  type MessageView,
  type Reaction,
} from "@/lib/api/discussions";
import { getErrorMessage } from "@/lib/api/client";

export default function DiscussionClientPage({ id }: { id: string }) {

  const qc = useQueryClient();
  const { data: me } = useMe();
  const meId = me?.id_utilisateur;
  const meName = me ? `${me.prenom} ${me.nom}`.trim() : tr("chat.me");

  const { conversation, isLoading: convLoading, error: convError } = useConversation(id);
  const { messages, dispatch, isLoading, hasOlder, loadOlder, isLoadingOlder } = useConversationMessages(id);
  const markRead = useMarkRead();

  // Lecture : à l'ouverture, puis à chaque message reçu (avec un léger délai pour grouper)
  const readTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleRead = useCallback(() => {
    if (readTimer.current) clearTimeout(readTimer.current);
    readTimer.current = setTimeout(() => markRead(id), 800);
  }, [id, markRead]);
  useEffect(() => {
    if (id) markRead(id);
    return () => {
      if (readTimer.current) clearTimeout(readTimer.current);
    };
  }, [id, markRead]);

  const refreshList = useCallback(() => qc.invalidateQueries({ queryKey: discussionKeys.list }), [qc]);
  const participantsKey = useMemo(() => ["discussions", "participants", id] as const, [id]);
  const refreshMembers = useCallback(() => {
    qc.invalidateQueries({ queryKey: participantsKey });
    qc.invalidateQueries({ queryKey: discussionKeys.detail(id) });
    refreshList();
  }, [qc, participantsKey, id, refreshList]);

  const httpBaseRef = useRef("");
  const fromWs = useCallback(
    (m: WsIncomingMessage): MessageView => ({
      id: m.id_message,
      conversationId: id,
      senderId: m.expediteur_id,
      senderName: m.expediteur_nom || tr("missions.panel.member"),
      isMe: !!meId && m.expediteur_id === meId,
      date: m.date || new Date().toISOString(),
      content: m.message || "",
      attachment: buildAttachment(m.fichier_joint, m.nom_fichier, m.taille_fichier, m.type_fichier, httpBaseRef.current),
      reactions: toReactions(m.reactions, meId),
      tags: (m.etiquettes ?? []) as MessageTag[],
    }),
    [id, meId],
  );

  const ws = useChatWebSocket(id, {
    onMessage: (m) => {
      const view = fromWs(m);
      dispatch({ type: "add", msg: view });
      if (!view.isMe) scheduleRead();
      refreshList();
    },
    onReaction: (messageId, raw) => dispatch({ type: "reactions", id: messageId, reactions: toReactions(raw, meId) }),
    onMessageDeleted: (messageId) => {
      dispatch({ type: "delete", id: messageId });
      refreshList();
    },
    onMessageTagged: (messageId, tags) => dispatch({ type: "tags", id: messageId, tags: tags as MessageTag[] }),
    onMessageEdited: (messageId, content) => dispatch({ type: "edit", id: messageId, content }),
    onParticipantsChange: () => refreshMembers(),
    onRemoved: () => refreshMembers(),
  });

  useEffect(() => {
    httpBaseRef.current = ws.httpBase;
  }, [ws.httpBase]);

  // ── Envoi ──
  const pendingTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const timers = pendingTimers.current;
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  const newPending = (content: string, file?: File): MessageView => ({
    id: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    conversationId: id,
    senderId: meId ?? "me",
    senderName: meName,
    isMe: true,
    date: new Date().toISOString(),
    content,
    attachment: file
      ? { url: URL.createObjectURL(file), name: file.name, size: file.size, kind: attachmentKind(file.name, file.type) }
      : undefined,
    reactions: [],
    tags: [],
    pending: true,
  });

  const sendViaRest = useCallback(
    async (tmp: MessageView, content: string, file?: File) => {
      try {
        const res = await discussionsApi.send(id, content, file);
        dispatch({
          type: "confirm",
          tempId: tmp.id,
          msg: {
            ...tmp,
            id: res.id_message,
            date: res.date_envoi ?? tmp.date,
            pending: false,
            failed: false,
            attachment: file ? buildAttachment(res.fichier_joint, file.name, file.size, file.type) : undefined,
          },
        });
        refreshList();
      } catch {
        dispatch({ type: "fail", tempId: tmp.id });
      }
    },
    [dispatch, id, refreshList],
  );

  const handleSendText = (text: string) => {
    const tmp = newPending(text);
    dispatch({ type: "add", msg: tmp });
    if (ws.sendMessage(text)) {
      // Le serveur renvoie le message à tous, nous compris : sans écho, on le signale en échec
      pendingTimers.current.set(
        tmp.id,
        setTimeout(() => dispatch({ type: "fail", tempId: tmp.id }), 12_000),
      );
    } else {
      sendViaRest(tmp, text);
    }
  };

  // Fin de l'attente dès que l'écho WebSocket a remplacé le message temporaire
  useEffect(() => {
    pendingTimers.current.forEach((t, tmpId) => {
      if (!messages.some((m) => m.id === tmpId && m.pending)) {
        clearTimeout(t);
        pendingTimers.current.delete(tmpId);
      }
    });
  }, [messages]);

  // Fichiers gardés en mémoire pour pouvoir renvoyer un envoi échoué
  const retryFiles = useRef(new Map<string, File>());
  const handleSendFile = (file: File, caption: string) => {
    const tmp = newPending(caption, file);
    retryFiles.current.set(tmp.id, file);
    dispatch({ type: "add", msg: tmp });
    sendViaRest(tmp, caption, file);
  };

  const handleRetry = (msg: MessageView) => {
    dispatch({ type: "remove", id: msg.id });
    const file = retryFiles.current.get(msg.id);
    retryFiles.current.delete(msg.id);
    if (file) handleSendFile(file, msg.content);
    else handleSendText(msg.content);
  };

  const handleToggleReaction = (messageId: string, emoji: string) => {
    const msg = messages.find((m) => m.id === messageId);
    if (!msg || msg.pending) return;
    // Mise à jour immédiate
    const existing = msg.reactions.find((r) => r.emoji === emoji);
    let next: Reaction[];
    if (existing?.active) {
      next = msg.reactions
        .map((r) => (r.emoji === emoji ? { ...r, count: r.count - 1, active: false } : r))
        .filter((r) => r.count > 0);
    } else if (existing) {
      next = msg.reactions.map((r) => (r.emoji === emoji ? { ...r, count: r.count + 1, active: true } : r));
    } else {
      next = [...msg.reactions, { emoji, count: 1, active: true }];
    }
    dispatch({ type: "reactions", id: messageId, reactions: next });
    if (!ws.sendReaction(messageId, emoji)) {
      discussionsApi
        .react(messageId, emoji)
        .then((r) => dispatch({ type: "reactions", id: messageId, reactions: toReactions(r.reactions, meId) }))
        .catch(() => dispatch({ type: "reactions", id: messageId, reactions: msg.reactions }));
    }
  };

  // ── Suppression et étiquettes : affichage immédiat, annulé si le serveur refuse ──
  const handleDelete = async (msg: MessageView) => {
    dispatch({ type: "delete", id: msg.id });
    try {
      await discussionsApi.deleteMessage(msg.id);
      refreshList();
    } catch (e) {
      dispatch({ type: "undelete", id: msg.id });
      throw e;
    }
  };
  const handleToggleTag = async (msg: MessageView, tag: MessageTag) => {
    const next = msg.tags.includes(tag) ? msg.tags.filter((t) => t !== tag) : [...msg.tags, tag];
    dispatch({ type: "tags", id: msg.id, tags: next });
    try {
      const res = await discussionsApi.toggleTag(msg.id, tag);
      dispatch({ type: "tags", id: msg.id, tags: res.etiquettes });
    } catch (e) {
      dispatch({ type: "tags", id: msg.id, tags: msg.tags });
      throw e;
    }
  };

  // ── Membres : liste du salon enrichie par l'annuaire (poste, département) ──
  const participantsQ = useQuery({
    queryKey: participantsKey,
    queryFn: () => discussionsApi.participants(id),
    enabled: !!conversation,
    staleTime: 60_000,
  });
  const directory = useDirectory();
  const members = useMemo<ChatMember[]>(() => {
    const byId = new Map((directory.data ?? []).map((u) => [u.id_utilisateur, u]));
    const ids = new Set<string>([...(conversation?.participantIds ?? []), ...(participantsQ.data ?? []).map((p) => p.id_utilisateur)]);
    const names = new Map((participantsQ.data ?? []).map((p) => [p.id_utilisateur, p.nom]));
    const statusById = new Map((participantsQ.data ?? []).map((p) => [p.id_utilisateur, p]));
    return [...ids]
      .map((uid) => {
        const u = byId.get(uid);
        return {
          id: uid,
          name: (u ? `${u.prenom} ${u.nom}`.trim() : names.get(uid)) || tr("missions.panel.member"),
          role: u?.fonction || "",
          department: u?.departements?.[0] || "",
          online: uid === meId ? ws.isConnected : ws.onlineUsers.has(uid),
          isMe: uid === meId,
          auto: !!statusById.get(uid)?.est_automatique,
          removable: !!statusById.get(uid)?.peut_etre_retire,
        };
      })
      .sort((a, b) => Number(b.isMe) - Number(a.isMe) || Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
  }, [conversation?.participantIds, participantsQ.data, directory.data, meId, ws.isConnected, ws.onlineUsers]);

  // Personnes que l'on peut ajouter : annuaire actif, hors membres actuels
  const candidates = useMemo<ChatMember[]>(() => {
    const current = new Set(members.map((m) => m.id));
    return (directory.data ?? [])
      .filter((u) => !current.has(u.id_utilisateur) && u.statut !== "inactif")
      .map((u) => ({
        id: u.id_utilisateur,
        name: `${u.prenom} ${u.nom}`.trim() || u.email,
        role: u.fonction || "",
        department: u.departements?.[0] || "",
        online: false,
        isMe: false,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [directory.data, members]);

  const updateMembers = useCallback(
    async (action: () => Promise<unknown>) => {
      await action();
      refreshMembers();
    },
    [refreshMembers],
  );
  const handleAddMembers = (ids: string[]) => updateMembers(() => discussionsApi.addParticipants(id, ids));
  const handleRemoveMember = (userId: string) => updateMembers(() => discussionsApi.removeParticipant(id, userId));

  if (convLoading && !conversation) {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 text-sm text-soft">
        <Loader2 size={16} className="animate-spin" /> {tr("chat.loadingConversation")}
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="card w-full max-w-md py-12 text-center">
          <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-paper text-soft">
            <MessageSquare size={22} />
          </div>
          <h3 className="text-base font-semibold text-ink">{tr("chat.notFound")}</h3>
          <p className="mt-1 text-sm text-soft">
            {convError ? getErrorMessage(convError) : tr("chat.notFoundText")}
          </p>
          <Link href="/discussions" className="btn mt-5">
            <ArrowLeft size={16} /> {tr("chat.allConversations")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
      <ChatWindow
        key={conversation.id}
        conversation={conversation}
        messages={messages}
        members={members}
        candidates={candidates}
        onAddMembers={conversation.canManageMembers ? handleAddMembers : undefined}
        onRemoveMember={conversation.canManageMembers ? handleRemoveMember : undefined}
        isLoading={isLoading}
        hasOlder={hasOlder}
        isLoadingOlder={isLoadingOlder}
        onLoadOlder={() => loadOlder()}
        onSendText={handleSendText}
        onSendFile={handleSendFile}
        onRetry={handleRetry}
        onToggleReaction={handleToggleReaction}
        onDelete={handleDelete}
        onToggleTag={handleToggleTag}
        canModerate={conversation.canManageMembers}
        isConnected={ws.isConnected}
        typingUsers={ws.typingUsers}
        onTyping={ws.sendTyping}
        onStopTyping={ws.sendStopTyping}
      />
    </div>
  );
}
