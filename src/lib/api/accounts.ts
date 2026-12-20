// Module accounts de l'API Django (/api/accounts/…). Chemins sans « / » final : le proxy Next l'ajoute.
import { api, bff } from "./client";
import type {
  ChangePasswordInput, Paginated, PermissionModule, Role, RoleInput, UserCreateInput, UserDetail, UserEditInput, UserListItem, UsersQuery,
} from "./types";

export const PAGE_SIZE = 20; // PAGE_SIZE de REST_FRAMEWORK côté Django (non modifiable par le client)

// L'API pagine aussi les rôles : on suit les pages jusqu'au bout (listes courtes).
async function fetchAll<T>(url: string): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data } = await api.get<Paginated<T>>(url, { params: { page } });
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}

export const accountsApi = {
  // ── Session ──
  login: async (email: string, password: string) => (await bff.post<{ user: UserListItem }>("/login", { email, password })).data.user,
  logout: async () => { await bff.post("/logout"); },
  me: async () => (await api.get<UserDetail>("/accounts/users/me")).data,
  updateProfile: async (v: Partial<UserEditInput> | FormData) => (await api.patch<UserDetail>("/accounts/users/update-profile", v)).data,
  changePassword: async (v: ChangePasswordInput) => { await api.post("/accounts/users/change-password", v); },

  // ── Utilisateurs ──
  users: async (q: UsersQuery) =>
    (await api.get<Paginated<UserListItem>>("/accounts/users", { params: { page: q.page, search: q.search || undefined, statut: q.statut || undefined } })).data,
  /** Tout le personnel (annuaire) : l'API pagine par 20, on suit toutes les pages. */
  allUsers: () => fetchAll<UserListItem>("/accounts/users"),
  user: async (id: string) => (await api.get<UserDetail>(`/accounts/users/${id}`)).data,
  createUser: async (v: UserCreateInput | FormData) => (await api.post<{ id_utilisateur: string; email: string; nom: string; prenom: string }>("/accounts/users", v)).data,
  updateUser: async (id: string, v: UserEditInput | FormData) => (await api.patch<UserDetail>(`/accounts/users/${id}`, v)).data,
  deactivateUser: async (id: string) => { await api.delete(`/accounts/users/${id}`); },
  activateUser: async (id: string) => (await api.post<UserDetail>(`/accounts/users/${id}/activate`)).data,
  assignRoles: async (id: string, roles: string[]) => (await api.post<UserDetail>(`/accounts/users/${id}/assign-roles`, { roles })).data,
  assignOrganization: async (id: string, payload: { site_id?: string | null; departement_id?: string | null }) =>
    (await api.post<UserDetail>(`/accounts/users/${id}/assign-organization`, payload)).data,

  // ── Rôles et permissions ──
  roles: () => fetchAll<Role>("/accounts/roles"),
  createRole: async (v: RoleInput) => (await api.post<Role>("/accounts/roles", v)).data,
  updateRole: async (id: string, v: RoleInput) => (await api.patch<Role>(`/accounts/roles/${id}`, v)).data,
  deleteRole: async (id: string) => { await api.delete(`/accounts/roles/${id}`); },
  setRolePermissions: async (id: string, codes: string[]) => (await api.put<Role>(`/accounts/roles/${id}/permissions/replace`, { codes })).data,
  permissionCatalog: async () => (await api.get<PermissionModule[]>("/accounts/permissions/catalog")).data,
};
