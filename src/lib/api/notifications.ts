// Module notifications de l'API Django (/api/notifications/notifications/…).
import { api } from "./client";
import type { AppNotification, Paginated } from "./types";

export const notificationsApi = {
  list: async () => (await api.get<Paginated<AppNotification>>("/notifications/notifications", { params: { page: 1 } })).data,
  unreadCount: async () => (await api.get<{ count: number }>("/notifications/notifications/unread-count")).data.count,
  markRead: async (id: number) => (await api.post<AppNotification>(`/notifications/notifications/${id}/mark-read`)).data,
  markAllRead: async () => { await api.post("/notifications/notifications/mark-all-read"); },
  /** Réservé aux profils avec le droit notifications.manage. */
  send: async (v: { utilisateur: string; titre: string; contenu: string; type?: string; priorite?: string }) =>
    (await api.post<AppNotification>("/notifications/notifications/send", v)).data,
};
