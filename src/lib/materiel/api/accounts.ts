// Session et utilisateur courant. Connexion/déconnexion via les routes BFF /api/auth/* (cookies httpOnly).
import { api, bff, fetchAll } from "./client";
import type { Me, UserListItem } from "./types";

export const accountsApi = {
  login: async (email: string, password: string) =>
    (await bff.post<{ user: Pick<Me, "id_utilisateur" | "email" | "nom" | "prenom"> }>("/login", { email, password })).data.user,
  logout: async () => {
    await bff.post("/logout");
  },
  me: async () => (await api.get<Me>("/accounts/users/me")).data,
  users: () => fetchAll<UserListItem>("/accounts/users"),
};
