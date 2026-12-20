// Assistant dokotIA (API Django /api/assistant/…).
// Les conversations ne sont pas conservées en base : elles expirent côté serveur après quelques heures.
import { api } from "./client";

export interface AssistantAction {
  libelle: string;
  /** Page de l'intranet, éventuellement suivie de ?dokotia=<élément à mettre en évidence> */
  url: string;
}

export interface AssistantReply {
  conversation_id: string;
  reponse: string;
  actions: AssistantAction[];
}

export interface AssistantMessage {
  role: "user" | "model";
  texte: string;
}

export const assistantApi = {
  ask: async (message: string, conversationId?: string | null) =>
    (await api.post<AssistantReply>("/assistant/chat", { message, conversation_id: conversationId ?? null })).data,
  conversation: async (conversationId: string) =>
    (await api.get<{ conversation_id: string; messages: AssistantMessage[] }>(`/assistant/conversations/${conversationId}`)).data,
  forget: async (conversationId: string) => {
    await api.delete(`/assistant/conversations/${conversationId}`);
  },
};
