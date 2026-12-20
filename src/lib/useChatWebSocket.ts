"use client";
// Connexion temps réel à un salon (Django Channels : /ws/discussions/<uuid>/).
import { useEffect, useRef, useState, useCallback } from "react";

/** Message tel que diffusé par le consumer Django. */
export interface WsIncomingMessage {
  id_message: string;
  message: string;
  expediteur_id: string;
  expediteur_nom: string;
  date: string;
  reponse_a: string | null;
  reactions: Record<string, string[]>;
  fichier_joint: string | null;
  nom_fichier: string | null;
  taille_fichier: number;
  type_fichier?: string;
  etiquettes?: string[];
}

export interface ChatSocketHandlers {
  onMessage?: (msg: WsIncomingMessage) => void;
  onReaction?: (messageId: string, reactions: Record<string, string[]>) => void;
  onMessageDeleted?: (messageId: string) => void;
  onMessageEdited?: (messageId: string, content: string) => void;
  onMessageTagged?: (messageId: string, tags: string[]) => void;
  /** La liste des participants a changé */
  onParticipantsChange?: () => void;
  /** L'utilisateur vient d'être retiré de la conversation */
  onRemoved?: () => void;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useChatWebSocket(conversationId: string, handlers: ChatSocketHandlers) {
  const wsRef = useRef<WebSocket | null>(null);
  const handlersRef = useRef(handlers);
  const [isConnected, setIsConnected] = useState(false);
  // Origine HTTP du serveur Django (les fichiers diffusés en direct ont une URL relative /media/…)
  const [httpBase, setHttpBase] = useState<string>("");
  const [onlineUsers, setOnlineUsers] = useState<Map<string, string>>(new Map());
  const [typingUsers, setTypingUsers] = useState<Map<string, string>>(new Map());

  // Les gestionnaires changent à chaque rendu : on garde la dernière version sans reconnecter
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    if (!conversationId || !UUID.test(conversationId)) return;
    let disposed = false;
    let retry = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;
    const typingTimers = new Map<string, ReturnType<typeof setTimeout>>();

    const clearTyping = (userId: string) => {
      setTypingUsers((prev) => {
        if (!prev.has(userId)) return prev;
        const next = new Map(prev);
        next.delete(userId);
        return next;
      });
    };

    const connect = async () => {
      let wsBase = "";
      let token: string | null = null;
      let apiKey: string | null = null;
      try {
        const res = await fetch("/api/auth/ws-token", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          wsBase = data.wsBase || "";
          token = data.token || null;
          apiKey = data.apiKey || null;
        }
      } catch {
        // le serveur Next est injoignable : nouvel essai plus tard
      }
      if (disposed) return;
      if (wsBase) setHttpBase(wsBase.replace(/^ws(s?):/, "http$1:").replace(/\/$/, ""));
      if (!wsBase || !token) {
        reconnectTimer = setTimeout(connect, Math.min(30_000, 2_000 * 2 ** retry++));
        return;
      }

      const ws = new WebSocket(`${wsBase.replace(/\/$/, "")}/ws/discussions/${conversationId}/?token=${encodeURIComponent(token)}${apiKey ? `&api_key=${encodeURIComponent(apiKey)}` : ""}`);
      wsRef.current = ws;

      ws.onopen = () => {
        retry = 0;
        setIsConnected(true);
        pingTimer = setInterval(() => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify({ type: "ping" })), 30_000);
      };

      ws.onclose = (event) => {
        setIsConnected(false);
        if (pingTimer) clearInterval(pingTimer);
        if (wsRef.current === ws) wsRef.current = null;
        // 4003 : accès refusé (non membre) → inutile d'insister
        if (!disposed && event.code !== 4003 && event.code !== 1000) {
          reconnectTimer = setTimeout(connect, Math.min(30_000, 1_500 * 2 ** retry++));
        }
      };

      ws.onmessage = (event) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(event.data);
        } catch {
          return;
        }
        const h = handlersRef.current;
        switch (data.type) {
          case "message": {
            const msg = data as unknown as WsIncomingMessage;
            clearTyping(msg.expediteur_id);
            h.onMessage?.(msg);
            break;
          }
          case "user_status": {
            const id = String(data.user_id);
            setOnlineUsers((prev) => {
              const next = new Map(prev);
              if (data.status === "en_ligne") next.set(id, String(data.user_nom));
              else next.delete(id);
              return next;
            });
            if (data.status !== "en_ligne") clearTyping(id);
            break;
          }
          case "typing": {
            const id = String(data.user_id);
            setTypingUsers((prev) => new Map(prev).set(id, String(data.user_nom)));
            // Filet de sécurité si le « stop_typing » se perd
            const t = typingTimers.get(id);
            if (t) clearTimeout(t);
            typingTimers.set(id, setTimeout(() => clearTyping(id), 6_000));
            break;
          }
          case "stop_typing":
            clearTyping(String(data.user_id));
            break;
          case "reaction":
            h.onReaction?.(String(data.id_message), (data.reactions as Record<string, string[]>) || {});
            break;
          case "message_deleted":
            h.onMessageDeleted?.(String(data.id_message));
            break;
          case "message_edited":
            h.onMessageEdited?.(String(data.id_message), String(data.contenu ?? ""));
            break;
          case "message_tagged":
            h.onMessageTagged?.(String(data.id_message), (data.etiquettes as string[]) || []);
            break;
          case "participants_update":
            h.onParticipantsChange?.();
            break;
          case "removed_from_conversation":
            h.onRemoved?.();
            break;
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pingTimer) clearInterval(pingTimer);
      typingTimers.forEach((t) => clearTimeout(t));
      wsRef.current?.close(1000);
      wsRef.current = null;
      setIsConnected(false);
      setOnlineUsers(new Map());
      setTypingUsers(new Map());
    };
  }, [conversationId]);

  const send = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  return {
    httpBase,
    isConnected,
    onlineUsers,
    typingUsers,
    sendMessage: useCallback((content: string) => send({ type: "message", message: content }), [send]),
    sendTyping: useCallback(() => send({ type: "typing" }), [send]),
    sendStopTyping: useCallback(() => send({ type: "stop_typing" }), [send]),
    sendReaction: useCallback((messageId: string, emoji: string) => send({ type: "reaction", message_id: messageId, emoji }), [send]),
    sendRead: useCallback((messageId: string) => send({ type: "read", message_id: messageId }), [send]),
  };
}
