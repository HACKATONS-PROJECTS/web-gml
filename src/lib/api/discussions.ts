import { tr } from "@/lib/i18n-core";
// Module Discussions de l'API Django (/api/discution/…) : conversations, messages, réactions.
import { api } from "./client";
import type { Paginated } from "./types";

export type ConversationKind = "prive" | "groupe" | "mission" | "projet" | "departement" | "site" | "entreprise";

// ── Formats renvoyés par Django ──
export interface ApiMessage {
  id_message: string;
  conversation: string;
  expediteur: string;
  expediteur_nom: string;
  contenu: string;
  fichier_joint: string | null;
  nom_fichier: string;
  taille_fichier: number;
  type_fichier: string;
  reponse_a: string | null;
  reponse_a_contenu: string | null;
  date_envoi: string;
  est_modifie: boolean;
  est_supprime: boolean;
  reactions: Record<string, string[]>;
  etiquettes?: MessageTag[];
}

export interface ApiConversation {
  id_conversation: string;
  nom: string;
  description: string;
  type_conversation: ConversationKind;
  utilisateur_2: string | null;
  mission: string | null;
  projet: string | null;
  departement: string | null;
  site: string | null;
  participants: string[];
  participants_noms: string[];
  nb_participants: number;
  cree_par: string | null;
  date_creation: string;
  date_derniere_activite: string;
  dernier_message: ApiMessage | null;
  nb_non_lus: number;
  contexte_nom: string | null;
  /** Administrateur, créateur du groupe, responsable de la mission ou du projet */
  peut_gerer_participants?: boolean;
}

export interface ApiParticipant {
  id_utilisateur: string;
  nom: string;
  email: string;
  /** Membre de droit du salon (équipe, site, département…) */
  est_automatique?: boolean;
  peut_etre_retire?: boolean;
}

export interface ConversationInput {
  type_conversation: "groupe" | "prive" | "departement";
  nom?: string;
  description?: string;
  utilisateur_2?: string;
  departement?: string;
  participants_ids?: string[];
}

// ── Étiquettes de messages (codes identiques à EtiquetteMessage.CODE_CHOICES côté Django) ──
export type MessageTag = "important" | "a_faire" | "decision" | "question" | "info";

export const MESSAGE_TAGS: { id: MessageTag; label: string; className: string }[] = [
  { id: "important", get label() { return tr("labels.messageTags.important"); }, className: "bg-red-50 text-red-700 ring-red-200" },
  { id: "a_faire", get label() { return tr("labels.messageTags.a_faire"); }, className: "bg-amber-50 text-amber-800 ring-amber-200" },
  { id: "decision", get label() { return tr("labels.messageTags.decision"); }, className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  { id: "question", get label() { return tr("labels.messageTags.question"); }, className: "bg-sky-50 text-sky-700 ring-sky-200" },
  { id: "info", get label() { return tr("labels.messageTags.info"); }, className: "bg-stone-100 text-stone-700 ring-stone-200" },
];

// ── Modèle utilisé par l'interface ──
export type AttachmentKind = "image" | "video" | "audio" | "file";

export interface Attachment {
  url: string;
  name: string;
  size: number;
  kind: AttachmentKind;
}

export interface Reaction {
  emoji: string;
  count: number;
  active: boolean;
}

export interface MessageView {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  isMe: boolean;
  date: string; // ISO
  content: string;
  attachment?: Attachment;
  reactions: Reaction[];
  replyToText?: string | null;
  edited?: boolean;
  tags: MessageTag[];
  /** Envoi en cours (affichage optimiste) */
  pending?: boolean;
  failed?: boolean;
}

export const KIND_LABEL: Record<ConversationKind, string> = {
  get prive() { return tr("labels.conversationKinds.prive"); },
  get groupe() { return tr("labels.conversationKinds.groupe"); },
  get mission() { return tr("labels.conversationKinds.mission"); },
  get projet() { return tr("labels.conversationKinds.projet"); },
  get departement() { return tr("labels.conversationKinds.departement"); },
  get site() { return tr("labels.conversationKinds.site"); },
  get entreprise() { return tr("labels.conversationKinds.entreprise"); },
};

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "").replace(/\/api$/, "");

/** Les URL de fichiers reçues par WebSocket sont relatives (/media/…) : on les rattache au serveur Django. */
export function mediaUrl(u: string | null | undefined, base?: string): string | null {
  if (!u) return null;
  if (/^(https?:|blob:)/.test(u)) return u;
  const origin = (base || API_ORIGIN).replace(/\/$/, "");
  return `${origin}${u.startsWith("/") ? "" : "/"}${u}`;
}

function fileName(url: string, name?: string | null) {
  if (name) return name.split(/[\\/]/).pop() || name;
  try {
    return decodeURIComponent(new URL(url, "http://x").pathname.split("/").pop() || "fichier");
  } catch {
    return "fichier";
  }
}

export function attachmentKind(name: string, mime?: string | null): AttachmentKind {
  const m = (mime || "").toLowerCase();
  const n = name.toLowerCase();
  if (n.startsWith("note-vocale") || m.startsWith("audio/") || /\.(mp3|m4a|ogg|oga|wav|aac|opus)$/.test(n)) return "audio";
  if (m.startsWith("image/") || /\.(png|jpe?g|gif|webp|avif|heic|bmp|svg)$/.test(n)) return "image";
  if (m.startsWith("video/") || /\.(mp4|mov|webm|mkv|avi|m4v)$/.test(n)) return "video";
  return "file";
}

export function toReactions(raw: Record<string, string[]> | null | undefined, meId?: string): Reaction[] {
  return Object.entries(raw || {})
    .filter(([, users]) => Array.isArray(users) && users.length > 0)
    .map(([emoji, users]) => ({ emoji, count: users.length, active: !!meId && users.includes(meId) }));
}

export function buildAttachment(
  url: string | null | undefined,
  name?: string | null,
  size?: number | null,
  mime?: string | null,
  base?: string,
): Attachment | undefined {
  const abs = mediaUrl(url, base);
  if (!abs) return undefined;
  const n = fileName(abs, name);
  return { url: abs, name: n, size: size || 0, kind: attachmentKind(n, mime) };
}

export function toMessageView(m: ApiMessage, meId?: string): MessageView {
  return {
    id: m.id_message,
    conversationId: m.conversation,
    senderId: m.expediteur,
    senderName: m.expediteur_nom || "Membre",
    isMe: !!meId && m.expediteur === meId,
    date: m.date_envoi,
    content: m.contenu,
    attachment: buildAttachment(m.fichier_joint, m.nom_fichier, m.taille_fichier, m.type_fichier),
    reactions: toReactions(m.reactions, meId),
    replyToText: m.reponse_a_contenu,
    edited: m.est_modifie,
    tags: m.etiquettes ?? [],
  };
}

/** Aperçu court du dernier message (liste, accueil). */
export function previewText(m: { contenu: string; fichier_joint: string | null; nom_fichier?: string; type_fichier?: string } | null): string {
  if (!m) return "";
  if (m.contenu?.trim()) return m.contenu;
  if (m.fichier_joint) {
    const kind = attachmentKind(fileName(m.fichier_joint, m.nom_fichier), m.type_fichier);
    return { image: `📷 ${tr("labels.attachments.image")}`, video: `🎬 ${tr("labels.attachments.video")}`, audio: `🎤 ${tr("labels.attachments.audio")}`, file: `📎 ${tr("labels.attachments.file")}` }[kind];
  }
  return "";
}

/** Titre lisible : une discussion privée porte le nom de l'autre personne. */
export function conversationTitle(c: ApiConversation, myName?: string): string {
  if (c.type_conversation === "prive") {
    const other = c.participants_noms.find((n) => n && n !== myName);
    return other || c.nom || tr("labels.privateConversation");
  }
  return c.nom || c.contexte_nom || KIND_LABEL[c.type_conversation];
}

async function fetchAll<T>(url: string, params: Record<string, unknown> = {}): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= 500; page++) {
    const { data } = await api.get<Paginated<T>>(url, { params: { ...params, page } });
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}

function toForm(values: Record<string, unknown>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v)) v.forEach((item) => fd.append(k, String(item)));
    else if (v instanceof Blob) fd.append(k, v);
    else fd.append(k, String(v));
  }
  return fd;
}

export const discussionsApi = {
  conversations: () => fetchAll<ApiConversation>("/discution/conversations", { ordering: "-date_derniere_activite" }),
  conversation: async (id: string) => (await api.get<ApiConversation>(`/discution/conversations/${id}`)).data,
  create: async (v: ConversationInput) =>
    (await api.post<ApiConversation & { id_conversation: string }>("/discution/conversations", toForm({ ...v }))).data,
  /** Discussion 1:1 avec ce collaborateur : la conversation existante, ou créée à la volée. */
  direct: async (userId: string) =>
    (await api.post<ApiConversation>("/discution/conversations/direct", { utilisateur: userId })).data,
  participants: async (id: string) => (await api.get<ApiParticipant[]>(`/discution/conversations/${id}/participants`)).data,
  addParticipants: async (id: string, ids: string[]) =>
    (await api.post<ApiParticipant[]>(`/discution/conversations/${id}/ajouter-participants`, { participants_ids: ids })).data,
  removeParticipant: async (id: string, userId: string) =>
    (await api.post<ApiParticipant[]>(`/discution/conversations/${id}/retirer-participant`, { utilisateur: userId })).data,
  markRead: async (id: string) => {
    await api.post(`/discution/conversations/${id}/mark-read`);
  },
  /** Une page de messages, du plus récent au plus ancien (20 par page). */
  messages: async (conversationId: string, page: number) =>
    (
      await api.get<Paginated<ApiMessage>>("/discution/messages", {
        params: { conversation: conversationId, ordering: "-date_envoi", page },
      })
    ).data,
  send: async (conversationId: string, contenu: string, file?: File) =>
    (
      await api.post<{ id_message: string; fichier_joint: string | null; date_envoi?: string }>(
        "/discution/messages",
        toForm({ conversation: conversationId, contenu, fichier_joint: file }),
      )
    ).data,
  deleteMessage: async (messageId: string) => {
    await api.delete(`/discution/messages/${messageId}`);
  },
  toggleTag: async (messageId: string, tag: MessageTag) =>
    (await api.post<{ etiquettes: MessageTag[] }>(`/discution/messages/${messageId}/etiqueter`, { etiquette: tag })).data,
  react: async (messageId: string, emoji: string) =>
    (await api.post<{ reactions: Record<string, string[]> }>(`/discution/messages/${messageId}/react`, toForm({ emoji }))).data,
};
