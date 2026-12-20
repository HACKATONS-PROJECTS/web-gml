"use client";
import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from "@tanstack/react-query";
import {
  departementsApi,
  sitesApi,
  type Affiliation,
  type Departement,
  type DepartementFilters,
  type DepartementInput,
  type Paginated,
  type Site,
  type SiteFilters,
  type SiteInput,
} from "@/lib/materiel/api";
import { qk } from "./keys";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type QueryOpts = Omit<UseQueryOptions<any, any, any, any>, "queryKey" | "queryFn">;

// ───────────────────────── Requêtes de consultation ─────────────────────────

/** Liste paginée des sites (organization.view requis). */
export const useSitesList = (f?: SiteFilters & { page?: number }, o?: QueryOpts) =>
  useQuery<Paginated<Site>>({
    queryKey: qk.sites.list(f as Record<string, unknown>),
    queryFn: () => sitesApi.list(f),
    staleTime: 60_000,
    ...o,
  });

/** Liste complète de tous les sites. */
export const useAllSites = (f?: SiteFilters, o?: QueryOpts) =>
  useQuery<Site[]>({
    queryKey: qk.sites.list({ ...f, _all: true }),
    queryFn: () => sitesApi.all(f),
    staleTime: 5 * 60_000,
    ...o,
  });

/** Détail d'un site par son identifiant UUID. */
export const useSite = (id: string, o?: QueryOpts) =>
  useQuery<Site>({
    queryKey: qk.sites.detail(id),
    queryFn: () => sitesApi.get(id),
    enabled: Boolean(id),
    staleTime: 60_000,
    ...o,
  });

/** Départements d'un site. */
export const useSiteDepartements = (id: string, o?: QueryOpts) =>
  useQuery<Departement[]>({
    queryKey: qk.sites.departements(id),
    queryFn: () => sitesApi.departements(id),
    enabled: Boolean(id),
    staleTime: 60_000,
    ...o,
  });

/** Affiliations d'un site. */
export const useSiteAffiliations = (id: string, o?: QueryOpts) =>
  useQuery<Affiliation[]>({
    queryKey: qk.sites.affiliations(id),
    queryFn: () => sitesApi.affiliations(id),
    enabled: Boolean(id),
    staleTime: 60_000,
    ...o,
  });

/** Liste des départements (tous ou par site). */
export const useDepartements = (f?: DepartementFilters, o?: QueryOpts) =>
  useQuery<Departement[]>({
    queryKey: qk.departements.list(f as Record<string, unknown>),
    queryFn: () => departementsApi.list(f),
    staleTime: 5 * 60_000,
    ...o,
  });

// ───────────────────────── Mutations (organization.manage requis) ─────────────────────────

export function useCreateSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: SiteInput) => sitesApi.create(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.sites.all });
      qc.invalidateQueries({ queryKey: qk.sites.ref });
    },
  });
}

export function useUpdateSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<SiteInput> }) => sitesApi.update(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: qk.sites.all });
      qc.invalidateQueries({ queryKey: qk.sites.ref });
      qc.invalidateQueries({ queryKey: qk.sites.detail(id) });
    },
  });
}

export function useDeleteSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => sitesApi.remove(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: qk.sites.all });
      qc.invalidateQueries({ queryKey: qk.sites.ref });
      qc.removeQueries({ queryKey: qk.sites.detail(id) });
    },
  });
}

export function useCreateDepartement(siteId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: DepartementInput) => departementsApi.create(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.departements.all });
      if (siteId) {
        qc.invalidateQueries({ queryKey: qk.sites.departements(siteId) });
        qc.invalidateQueries({ queryKey: qk.sites.detail(siteId) });
      }
      qc.invalidateQueries({ queryKey: qk.sites.all });
    },
  });
}

export function useDeleteDepartement(siteId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => departementsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.departements.all });
      if (siteId) {
        qc.invalidateQueries({ queryKey: qk.sites.departements(siteId) });
        qc.invalidateQueries({ queryKey: qk.sites.detail(siteId) });
      }
      qc.invalidateQueries({ queryKey: qk.sites.all });
    },
  });
}
