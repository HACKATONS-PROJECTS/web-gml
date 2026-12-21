import { api } from "./client";
import type { AppartenanceItem, DepartementItem, Paginated, SiteItem } from "./types";

async function fetchAll<T>(url: string): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= 500; page++) {
    const { data } = await api.get<Paginated<T>>(url, { params: { page } });
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}

export const organizationApi = {
  departements: () => fetchAll<DepartementItem>("/organization/departements/"),
  sites: () => fetchAll<SiteItem>("/organization/sites/"),
  appartenances: () => fetchAll<AppartenanceItem>("/organization/appartenances/"),
  departement: async (id: string) => (await api.get<DepartementItem>(`/organization/departements/${id}/`)).data,
  site: async (id: string) => (await api.get<SiteItem>(`/organization/sites/${id}/`)).data,

  createSite: async (data: Partial<SiteItem>) =>
    (await api.post<SiteItem>("/organization/sites/", data)).data,
  updateSite: async (id: string, data: Partial<SiteItem>) =>
    (await api.patch<SiteItem>(`/organization/sites/${id}/`, data)).data,
  deleteSite: async (id: string) =>
    (await api.delete(`/organization/sites/${id}/`)).data,

  createDepartement: async (data: { nom: string; description?: string; site: string }) =>
    (await api.post<DepartementItem>("/organization/departements/", data)).data,
  updateDepartement: async (id: string, data: { nom?: string; description?: string; site?: string }) =>
    (await api.patch<DepartementItem>(`/organization/departements/${id}/`, data)).data,
  deleteDepartement: async (id: string) =>
    (await api.delete(`/organization/departements/${id}/`)).data,
};
