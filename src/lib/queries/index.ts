"use client";
import { useSyncExternalStore } from "react";
import { tr } from "@/lib/i18n-core";
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey, type UseQueryOptions, type UseQueryResult } from "@tanstack/react-query";
import { accountsApi, contentApi, materielApi, organizationApi, gamificationApi } from "@/lib/api";
import type { ApiBadge, ApiMurVictoire, ChallengeInput, GamifScope, JeuAnnuaireInput, PropositionInput, QuizInput, SondageInput } from "@/lib/api/gamification";
import { suggestionBoxApi, type SuggestionInput, type SuggestionStatut } from "@/lib/api/suggestions";
import { notificationsApi } from "@/lib/api/notifications";
import { calendarApi, type EvenementInput } from "@/lib/api/calendar";
import { clientsApi, missionsApi, observationsApi, projectsApi, type ClientInput, type MissionInput, type MissionStatut, type ObservationInput, type ProjetInput } from "@/lib/api/projects";
import { gedApi, type DocFilters, type DocUpload } from "@/lib/api/documents";
import { tachesApi, type TacheFilters, type TacheInput } from "@/lib/api/taches";
import { publicationsApi, type PublicationDetail, type PublicationFilters, type PublicationInput } from "@/lib/api/social";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import type { AppNotification, Mission, Paginated, RoleInput, SiteItem, Status, UserCreateInput, UserEditInput, UsersQuery } from "@/lib/api/types";

// Clés centralisées : une seule source de vérité pour lire, invalider ou mettre à jour le cache.
export const qk = {
  me: ["me"] as const,
  news: ["news"] as const,
  events: ["events"] as const,
  documents: ["documents"] as const,
  missions: ["missions"] as const,
  observationsAll: ["observations"] as const,
  observations: (f: { mission?: string; projet?: string }) => ["observations", f] as const,
  clients: ["projects", "clients"] as const,
  suggestions: ["suggestions"] as const,
  suggestionList: ["suggestions", "all"] as const,
  mySuggestions: ["suggestions", "mine"] as const,
  suggestionCategories: ["suggestions", "categories"] as const,
  accounts: ["accounts"] as const,
  users: (q: UsersQuery) => ["accounts", "users", q] as const,
  user: (id: string) => ["accounts", "users", "detail", id] as const,
  roles: ["accounts", "roles"] as const,
  catalog: ["accounts", "permissions", "catalog"] as const,
  departements: ["organization", "departements"] as const,
  sites: ["organization", "sites"] as const,
  appartenances: ["organization", "appartenances"] as const,
  directory: ["accounts", "directory"] as const,
  notifications: ["notifications", "list"] as const,
  unread: ["notifications", "count"] as const,
  publications: ["social", "publications"] as const,
  publicationList: (f: PublicationFilters) => ["social", "publications", "list", f] as const,
  publication: (id: string) => ["social", "publications", "detail", id] as const,
  publicationReaders: (id: string) => ["social", "publications", "readers", id] as const,
  calendar: ["calendar"] as const,
  calendarRange: (start: string, end: string) => ["calendar", "range", start, end] as const,
  calendarEvent: (id: string) => ["calendar", "event", id] as const,
  fieldMissions: ["field-missions"] as const,
  fieldMission: (id: string) => ["field-missions", id] as const,
  equipements: (params?: { site?: string; search?: string; categorie?: string; etat?: string }) => ["equipements", params] as const,
  equipementsDisponibles: (params?: { site?: string; categorie?: string }) => ["equipements", "disponibles", params] as const,
  equipementCategories: ["equipements", "categories"] as const,
  equipementDetail: (id: string) => ["equipements", "detail", id] as const,
  equipementHistory: (id: string) => ["equipements", "history", id] as const,
  reservations: (params?: { page?: number; statut?: string; equipement?: string; mission?: string; search?: string }) => ["reservations", params] as const,
  myReservations: ["reservations", "my"] as const,
  maintenances: (params?: { page?: number; statut?: string; equipement?: string }) => ["maintenances", params] as const,
  transferts: (params?: { page?: number; statut?: string }) => ["transferts", params] as const,
  ged: ["ged"] as const,
  gedCategories: ["ged", "categories"] as const,
  gedList: (f: DocFilters) => ["ged", "list", f] as const,
  gedDoc: (id: string) => ["ged", "doc", id] as const,
  projects: (params?: { page?: number; statut?: string; search?: string; site?: string }) => ["projects", "list", params] as const,
  projectsAll: ["projects", "all"] as const,
  projectDetail: (id: string) => ["projects", "detail", id] as const,
  tachesAll: ["taches"] as const,
  taches: (f: TacheFilters) => ["taches", f] as const,
  gamification: {
    badges: ["gamification", "badges"] as const,
    myBadges: ["gamification", "badges", "mine"] as const,
    leaderboard: ["gamification", "leaderboard"] as const,
    myScore: ["gamification", "profil", "me"] as const,
    myProfil: ["gamification", "profil", "me"] as const,
    quiz: ["gamification", "quiz"] as const,
    quizDetail: (id: string) => ["gamification", "quiz", id] as const,
    myQuizAttempts: ["gamification", "quiz", "my-attempts"] as const,
    challenges: ["gamification", "challenges"] as const,
    sondages: ["gamification", "sondages"] as const,
    victoires: ["gamification", "victoires"] as const,
    jeuxAnnuaire: ["gamification", "jeux-annuaire"] as const,
    propositions: ["gamification", "propositions"] as const,
  },
};


// Hydratation : le HTML serveur est rendu « sans données ». Si une requête se termine avant que sa zone soit hydratée
// (hydratation sélective), React voit un écart et régénère l'arbre. Tant que la page n'est pas hydratée, on présente
// donc toute requête comme « en attente » ; dès l'hydratation terminée, on renvoie le vrai résultat.
const noop = () => () => {};
function useHydrated() { return useSyncExternalStore(noop, () => true, () => false); }
function useQ<TQueryFnData, TError = Error, TData = TQueryFnData>(options: UseQueryOptions<TQueryFnData, TError, TData, QueryKey>): UseQueryResult<TData, TError> {
  const q = useQuery(options);
  const hydrated = useHydrated();
  if (hydrated) return q;
  return { ...q, data: undefined, error: null, status: "pending", isPending: true, isLoading: true, isSuccess: false, isError: false, isFetching: false } as unknown as UseQueryResult<TData, TError>;
}

// ── Session ──
export const useMe = () => useQ({ queryKey: qk.me, queryFn: accountsApi.me, staleTime: 5 * 60_000, retry: false });

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { email: string; password: string }) => accountsApi.login(v.email, v.password),
    onSuccess: () => qc.removeQueries(), // aucune donnée d'un utilisateur précédent ne doit survivre à la connexion
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: accountsApi.logout, onSettled: () => qc.clear() });
}

export function useChangePassword() {
  return useMutation({ mutationFn: accountsApi.changePassword });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: Partial<UserEditInput> | FormData) => accountsApi.updateProfile(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.me });
      qc.invalidateQueries({ queryKey: qk.accounts });
    },
  });
}

// ── Utilisateurs (pagination et recherche côté serveur) ──
export const useUsers = (q: UsersQuery) => useQ({ queryKey: qk.users(q), queryFn: () => accountsApi.users(q), placeholderData: keepPreviousData });
export const useUserDetail = (id: string | null) => useQ({ queryKey: qk.user(id ?? ""), queryFn: () => accountsApi.user(id as string), enabled: !!id });

/** Crée le compte puis attribue les rôles. Si l'attribution échoue, le compte existe quand même : on renvoie l'erreur à afficher. */
export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { data: UserCreateInput | FormData; roles: string[] }) => {
      const user = await accountsApi.createUser(v.data);
      let roleError: string | undefined;
      if (v.roles.length) {
        try { await accountsApi.assignRoles(user.id_utilisateur, v.roles); } catch (e) { roleError = getErrorMessage(e); }
      }
      return { user, roleError };
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.accounts }),
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { id: string; data: UserEditInput | FormData }) => accountsApi.updateUser(v.id, v.data), onSuccess: () => qc.invalidateQueries({ queryKey: qk.accounts }) });
}

export function useSetUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string; active: boolean }) => { if (v.active) await accountsApi.activateUser(v.id); else await accountsApi.deactivateUser(v.id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.accounts }),
  });
}

export function useAssignRoles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; roles: string[] }) => accountsApi.assignRoles(v.id, v.roles),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.accounts }),
  });
}

export function useAssignOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; site_id?: string | null; departement_id?: string | null }) =>
      accountsApi.assignOrganization(v.id, { site_id: v.site_id, departement_id: v.departement_id }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: qk.accounts });
      qc.invalidateQueries({ queryKey: qk.user(vars.id) });
      qc.invalidateQueries({ queryKey: qk.departements });
      qc.invalidateQueries({ queryKey: qk.sites });
    },
  });
}

// ── Organisation ──
export const useDepartements = () => useQ({ queryKey: qk.departements, queryFn: organizationApi.departements, staleTime: 5 * 60_000 });
export const useAppartenances = () => useQ({ queryKey: qk.appartenances, queryFn: organizationApi.appartenances, staleTime: 5 * 60_000 });
export const useDirectory = () => useQ({ queryKey: qk.directory, queryFn: accountsApi.allUsers, staleTime: 5 * 60_000 });
export const useSites = () => useQ({ queryKey: qk.sites, queryFn: organizationApi.sites, staleTime: 5 * 60_000 });

export function useCreateSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<SiteItem>) => organizationApi.createSite(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.sites });
    },
  });
}

export function useUpdateSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<SiteItem> }) =>
      organizationApi.updateSite(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.sites });
    },
  });
}

export function useDeleteSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => organizationApi.deleteSite(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.sites });
      qc.invalidateQueries({ queryKey: qk.departements });
    },
  });
}

export function useCreateDepartement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { nom: string; description?: string; site: string }) =>
      organizationApi.createDepartement(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.departements });
      qc.invalidateQueries({ queryKey: qk.sites });
    },
  });
}

export function useUpdateDepartement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { nom?: string; description?: string; site?: string } }) =>
      organizationApi.updateDepartement(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.departements });
      qc.invalidateQueries({ queryKey: qk.sites });
    },
  });
}

export function useDeleteDepartement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => organizationApi.deleteDepartement(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.departements });
      qc.invalidateQueries({ queryKey: qk.sites });
    },
  });
}

// ── Rôles et permissions ──
export const useRoles = () => useQ({ queryKey: qk.roles, queryFn: accountsApi.roles });
export const usePermissionCatalog = () => useQ({ queryKey: qk.catalog, queryFn: accountsApi.permissionCatalog, staleTime: 10 * 60_000 });

/** Création ou modification d'un rôle + remplacement de ses droits. */
export function useSaveRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id?: string; data: RoleInput; codes: string[] }) => {
      const role = v.id ? await accountsApi.updateRole(v.id, v.data) : await accountsApi.createRole(v.data);
      try { await accountsApi.setRolePermissions(role.id_role, v.codes); }
      catch (e) { throw new ApiError(tr("labels.errors.roleSavedNoPerms", { error: getErrorMessage(e) }), e instanceof ApiError ? e.status : undefined); }
      return role;
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: qk.accounts }); qc.invalidateQueries({ queryKey: qk.me }); },
  });
}

export function useDeleteRole() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: accountsApi.deleteRole, onSuccess: () => qc.invalidateQueries({ queryKey: qk.accounts }) });
}

// ── Contenus (pas encore branchés sur l'API) ──
export const useNews = () => useQ({ queryKey: qk.news, queryFn: contentApi.news });
export const useEvents = () => useQ({ queryKey: qk.events, queryFn: contentApi.events });
export const useDocuments = () => useQ({ queryKey: qk.documents, queryFn: contentApi.documents });
export const useMissions = () => useQ({ queryKey: qk.missions, queryFn: contentApi.missions });

/** Mise à jour optimiste : le repère change de couleur immédiatement, retour arrière si l'API refuse. */
export function useSetMissionStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; status: Status }) => contentApi.setMissionStatus(v.id, v.status),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: qk.missions });
      const previous = qc.getQueryData<Mission[]>(qk.missions);
      qc.setQueryData<Mission[]>(qk.missions, (old) => old?.map((m) => (m.id === v.id ? { ...m, status: v.status } : m)));
      return { previous };
    },
    onError: (_err, _v, ctx) => { if (ctx?.previous) qc.setQueryData(qk.missions, ctx.previous); },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.missions }),
  });
}

// ── Actualités & notes de service (API /social/publications) ──
export const usePublications = (f: PublicationFilters) =>
  useQ({ queryKey: qk.publicationList(f), queryFn: () => publicationsApi.list(f), placeholderData: keepPreviousData });
export const usePublication = (id: string) => useQ({ queryKey: qk.publication(id), queryFn: () => publicationsApi.detail(id) });
export const usePublicationReaders = (id: string) => useQ({ queryKey: qk.publicationReaders(id), queryFn: () => publicationsApi.readers(id) });

/** Rafraîchit la liste, l'accueil et la fiche concernée après une action sur une publication. */
function useInvalidatePublications() {
  const qc = useQueryClient();
  return (id?: string) => {
    qc.invalidateQueries({ queryKey: [...qk.publications, "list"] });
    qc.invalidateQueries({ queryKey: qk.news });
    if (id) {
      qc.invalidateQueries({ queryKey: qk.publication(id) });
      qc.invalidateQueries({ queryKey: qk.publicationReaders(id) });
    }
  };
}

export function useMarkPublicationRead() {
  const invalidate = useInvalidatePublications();
  return useMutation({ mutationFn: publicationsApi.markRead, onSuccess: (_d, id) => invalidate(id) });
}

export function useConfirmPublicationRead() {
  const invalidate = useInvalidatePublications();
  return useMutation({ mutationFn: publicationsApi.confirmRead, onSuccess: (_d, id) => invalidate(id) });
}

/** J'aime : bascule immédiate dans la fiche, resynchronisée avec la réponse de l'API. */
export function useTogglePublicationLike() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: publicationsApi.toggleLike,
    onMutate: (id: string) => {
      qc.setQueryData<PublicationDetail>(qk.publication(id), (p) =>
        p && { ...p, liked_by_user: !p.liked_by_user, nb_likes: p.nb_likes + (p.liked_by_user ? -1 : 1) },
      );
    },
    onSuccess: (r, id) => qc.setQueryData<PublicationDetail>(qk.publication(id), (p) => p && { ...p, liked_by_user: r.liked, nb_likes: r.nb_likes }),
    onError: (_e, id) => qc.invalidateQueries({ queryKey: qk.publication(id) }),
  });
}

export function useCommentPublication() {
  const invalidate = useInvalidatePublications();
  return useMutation({
    mutationFn: (v: { id: string; contenu: string; parent?: string }) => publicationsApi.comment(v.id, v.contenu, v.parent),
    onSuccess: (_d, v) => invalidate(v.id),
  });
}

export function useCreatePublication() {
  const invalidate = useInvalidatePublications();
  return useMutation({ mutationFn: (v: PublicationInput) => publicationsApi.create(v), onSuccess: () => invalidate() });
}

export function usePublishPublication() {
  const invalidate = useInvalidatePublications();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => publicationsApi.publish(id),
    onSuccess: (_, id) => {
      invalidate();
      qc.invalidateQueries({ queryKey: qk.publication(id) });
    },
  });
}

export function useUpdatePublication() {
  const invalidate = useInvalidatePublications();
  return useMutation({
    mutationFn: (v: { id: string; input: Partial<PublicationInput> }) => publicationsApi.update(v.id, v.input),
    onSuccess: (_d, v) => invalidate(v.id),
  });
}

export function useDeletePublication() {
  const invalidate = useInvalidatePublications();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => publicationsApi.remove(id),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: qk.publication(id) });
      invalidate();
    },
  });
}

/** Épingle ou désépingle selon l'état demandé. */
export function usePinPublication() {
  const invalidate = useInvalidatePublications();
  return useMutation({
    mutationFn: (v: { id: string; pinned: boolean }) => (v.pinned ? publicationsApi.pin(v.id) : publicationsApi.unpin(v.id)),
    onSuccess: (_d, v) => invalidate(v.id),
  });
}

export function useDeletePublicationComment() {
  const invalidate = useInvalidatePublications();
  return useMutation({
    mutationFn: (v: { id: string; publication: string }) => publicationsApi.deleteComment(v.id),
    onSuccess: (_d, v) => invalidate(v.publication),
  });
}

// ── Calendrier des activités (API /Calendrier_et_planning) ──
export const useCalendarRange = (start: Date, end: Date) =>
  useQ({
    queryKey: qk.calendarRange(start.toISOString(), end.toISOString()),
    queryFn: () => calendarApi.range(start, end),
    placeholderData: keepPreviousData,
  });
export const useCalendarEvent = (id: string) => useQ({ queryKey: qk.calendarEvent(id), queryFn: () => calendarApi.detail(id) });

/** Toute action sur le calendrier rafraîchit les vues, la fiche et l'agenda de l'accueil. */
function useCalendarMutation<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.calendar });
      qc.invalidateQueries({ queryKey: qk.events });
    },
  });
}
export const useCreateEvent = () => useCalendarMutation((v: EvenementInput) => calendarApi.create(v));
export const useJoinEvent = () => useCalendarMutation(calendarApi.join);
export const useLeaveEvent = () => useCalendarMutation(calendarApi.leave);
export const useCancelEvent = () => useCalendarMutation(calendarApi.cancel);

// ── Carte des missions (API /projects/missions) ──
export const useFieldMissions = () => useQ({ queryKey: qk.fieldMissions, queryFn: missionsApi.all, refetchInterval: 60_000 });
export const useFieldMission = (id: string | null) =>
  useQ({ queryKey: qk.fieldMission(id ?? ""), queryFn: () => missionsApi.detail(id as string), enabled: !!id });

/** Statut changé depuis le terrain : la carte, la fiche et l'accueil se mettent à jour. */
export function useUpdateMissionStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; statut: MissionStatut }) => missionsApi.updateStatus(v.id, v.statut),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.fieldMissions });
      qc.invalidateQueries({ queryKey: qk.missions });
      qc.invalidateQueries({ queryKey: qk.calendar });
      qc.invalidateQueries({ queryKey: qk.events });
    },
  });
}

export function useCreateMission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: MissionInput) => missionsApi.create(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.fieldMissions });
      qc.invalidateQueries({ queryKey: qk.missions });
      qc.invalidateQueries({ queryKey: ["admin-missions"] });
      qc.invalidateQueries({ queryKey: qk.calendar });
      qc.invalidateQueries({ queryKey: qk.events });
    },
  });
}

export function useDeleteMission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => missionsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.fieldMissions });
      qc.invalidateQueries({ queryKey: qk.missions });
      qc.invalidateQueries({ queryKey: ["admin-missions"] });
      qc.invalidateQueries({ queryKey: qk.calendar });
      qc.invalidateQueries({ queryKey: qk.events });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

// ── Projets (API /projects/projets) ──
export const useProjects = (params?: { page?: number; statut?: string; search?: string; site?: string }) =>
  useQ({ queryKey: qk.projects(params), queryFn: () => projectsApi.list(params), placeholderData: keepPreviousData });

export const useAllProjects = () =>
  useQ({ queryKey: qk.projectsAll, queryFn: projectsApi.all, staleTime: 60_000 });

export const useProjectDetail = (id: string | null) =>
  useQ({ queryKey: qk.projectDetail(id ?? ""), queryFn: () => projectsApi.detail(id as string), enabled: !!id });

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: ProjetInput) => projectsApi.create(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: qk.fieldMissions });
      qc.invalidateQueries({ queryKey: qk.missions });
      qc.invalidateQueries({ queryKey: qk.calendar });
      qc.invalidateQueries({ queryKey: qk.events });
    },
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ProjetInput> }) => projectsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: qk.fieldMissions });
      qc.invalidateQueries({ queryKey: qk.missions });
      qc.invalidateQueries({ queryKey: qk.calendar });
      qc.invalidateQueries({ queryKey: qk.events });
    },
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => projectsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: qk.fieldMissions });
      qc.invalidateQueries({ queryKey: qk.missions });
      qc.invalidateQueries({ queryKey: qk.calendar });
      qc.invalidateQueries({ queryKey: qk.events });
    },
  });
}

// ── Documents administratifs (API /documents) ──
export const useDocCategories = () => useQ({ queryKey: qk.gedCategories, queryFn: gedApi.categories, staleTime: 5 * 60_000 });
export const useDocs = (f: DocFilters) => useQ({ queryKey: qk.gedList(f), queryFn: () => gedApi.list(f), placeholderData: keepPreviousData });
export const useDoc = (id: string) => useQ({ queryKey: qk.gedDoc(id), queryFn: () => gedApi.detail(id) });

/** Toute action sur un document rafraîchit la liste, les compteurs de catégories et sa fiche. */
function useGedMutation<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: qk.ged }) });
}
export const useUploadDoc = () => useGedMutation((v: DocUpload & { submit: boolean }) =>
  gedApi.upload(v).then(async (d) => { if (v.submit) await gedApi.submit(d.id_document); return d; }));
export const useNewDocVersion = () => useGedMutation((v: { id: string; fichier: File; commentaire: string }) => gedApi.newVersion(v.id, v.fichier, v.commentaire));
export const useSubmitDoc = () => useGedMutation(gedApi.submit);
export const useValidateDoc = () => useGedMutation(gedApi.validate);
export const useRejectDoc = () => useGedMutation((v: { id: string; motif: string }) => gedApi.reject(v.id, v.motif));
export const useCommentDoc = () => useGedMutation((v: { id: string; contenu: string }) => gedApi.comment(v.id, v.contenu));

// ── Boîte à suggestions (API /suggestions) ──
export const useSuggestionCategories = () => useQ({ queryKey: qk.suggestionCategories, queryFn: suggestionBoxApi.categories, staleTime: 10 * 60_000 });
export const useSuggestions = () => useQ({ queryKey: qk.suggestionList, queryFn: suggestionBoxApi.all });
export const useMySuggestions = () => useQ({ queryKey: qk.mySuggestions, queryFn: suggestionBoxApi.mine });
export const useSuggestionDetail = (id: string, enabled: boolean) =>
  useQ({ queryKey: [...qk.suggestions, "detail", id], queryFn: () => suggestionBoxApi.detail(id), enabled });

export function useCreateSuggestion() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: SuggestionInput) => suggestionBoxApi.create(v), onSuccess: () => qc.invalidateQueries({ queryKey: qk.suggestions }) });
}

export function useProcessSuggestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; statut: SuggestionStatut; reponse: string }) => suggestionBoxApi.process(v.id, v.statut, v.reponse),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.suggestions }),
  });
}

// ── Notifications (interrogation toutes les 20 s tant que l'onglet est visible) ──
const POLL = 20_000;
export const useNotifications = (enabled: boolean) => useQ({ queryKey: qk.notifications, queryFn: notificationsApi.list, enabled, refetchInterval: POLL, retry: false });
export const useUnreadCount = (enabled: boolean) => useQ({ queryKey: qk.unread, queryFn: notificationsApi.unreadCount, enabled, refetchInterval: POLL, retry: false });

/** Marque comme lue immédiatement dans le cache (la cloche réagit sans attendre l'API). */
export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.markRead,
    onMutate: (id: number) => {
      const was = qc.getQueryData<Paginated<AppNotification>>(qk.notifications)?.results.find((n) => n.id_notification === id)?.lu === false;
      qc.setQueryData<Paginated<AppNotification>>(qk.notifications, (old) => old && { ...old, results: old.results.map((n) => (n.id_notification === id ? { ...n, lu: true } : n)) });
      if (was) qc.setQueryData<number>(qk.unread, (c) => Math.max(0, (c ?? 1) - 1));
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: qk.unread }); },
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.markAllRead,
    onMutate: () => {
      qc.setQueryData<Paginated<AppNotification>>(qk.notifications, (old) => old && { ...old, results: old.results.map((n) => ({ ...n, lu: true })) });
      qc.setQueryData<number>(qk.unread, 0);
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: ["notifications"] }); },
  });
}

export function useSendTestNotification() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: notificationsApi.send, onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }) });
}


// ── Matériel & Équipements ──
export const useEquipements = (params?: { site?: string; search?: string }) =>
  useQ({ queryKey: qk.equipements(params), queryFn: () => materielApi.all(params), staleTime: 30_000 });

export const useAvailableEquipements = (params?: { site?: string }) =>
  useQ({ queryKey: qk.equipementsDisponibles(params), queryFn: () => materielApi.disponibles(params), staleTime: 30_000 });

export const useEquipementCategories = () =>
  useQ({ queryKey: qk.equipementCategories, queryFn: materielApi.categories, staleTime: 5 * 60_000 });

export const useEquipementDetail = (id: string) =>
  useQ({ queryKey: qk.equipementDetail(id), queryFn: () => materielApi.equipement(id), enabled: !!id });

export const useEquipementHistory = (id: string) =>
  useQ({ queryKey: qk.equipementHistory(id), queryFn: () => materielApi.history(id), enabled: !!id });

export const useReservations = (params?: { page?: number; statut?: string; equipement?: string; mission?: string; search?: string }) =>
  useQ({ queryKey: qk.reservations(params), queryFn: () => materielApi.reservations(params), staleTime: 15_000 });

export const useMyReservations = () =>
  useQ({ queryKey: qk.myReservations, queryFn: materielApi.myReservations, staleTime: 15_000 });

export const useMaintenances = (params?: { page?: number; statut?: string; equipement?: string }) =>
  useQ({ queryKey: qk.maintenances(params), queryFn: () => materielApi.maintenances(params), staleTime: 30_000 });

export const useTransferts = (params?: { page?: number; statut?: string }) =>
  useQ({ queryKey: qk.transferts(params), queryFn: () => materielApi.transferts(params), staleTime: 30_000 });

export function useCreateEquipement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.createEquipement,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useUpdateEquipement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<import("@/lib/api/materiel").ApiEquipement> | FormData }) =>
      materielApi.updateEquipement(id, data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["equipements"] });
      qc.invalidateQueries({ queryKey: qk.equipementDetail(vars.id) });
    },
  });
}

export function useUploadEquipementImages() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, formData }: { id: string; formData: FormData }) =>
      materielApi.uploadImages(id, formData),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["equipements"] });
      qc.invalidateQueries({ queryKey: qk.equipementDetail(vars.id) });
    },
  });
}

export function useDeleteEquipementImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, imageId }: { id: string; imageId: string }) =>
      materielApi.deleteImage(id, imageId),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["equipements"] });
      qc.invalidateQueries({ queryKey: qk.equipementDetail(vars.id) });
    },
  });
}

export function useSetMainEquipementImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, imageId }: { id: string; imageId: string }) =>
      materielApi.setMainImage(id, imageId),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["equipements"] });
      qc.invalidateQueries({ queryKey: qk.equipementDetail(vars.id) });
    },
  });
}

export function useDeleteEquipement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.deleteEquipement,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useMarkMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.markMaintenance,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useMarkAvailable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.markAvailable,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.createCategory,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.equipementCategories });
    },
  });
}

export function useCreateReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.createReservation,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reservations"] });
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useApproveReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.approveReservation,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reservations"] });
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useRejectReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, motif }: { id: string; motif?: string }) => materielApi.rejectReservation(id, motif),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reservations"] });
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useCheckOutReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.checkOutReservation,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reservations"] });
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useCheckInReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.checkInReservation,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reservations"] });
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useCancelReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.cancelReservation,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reservations"] });
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useCreateMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.createMaintenance,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["maintenances"] });
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useStartMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.startMaintenance,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["maintenances"] });
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

export function useCompleteMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: materielApi.completeMaintenance,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["maintenances"] });
      qc.invalidateQueries({ queryKey: ["equipements"] });
    },
  });
}

// ── Gamification & Animation ──
// Les listes prennent un scope : « joueur » (contenus publiés, par défaut) ou « gestion » (administration).
// Les clés partagent le préfixe de chaque type : invalider qk.gamification.quiz rafraîchit les deux vues.
const gamifKey = (base: readonly string[], scope: GamifScope) => (scope === "gestion" ? [...base, "gestion"] : [...base]);

export const useBadges = (scope: GamifScope = "joueur") =>
  useQ({ queryKey: gamifKey(qk.gamification.badges, scope), queryFn: () => gamificationApi.getBadges(scope) });
export const useMyProfilGamif = () => useQ({ queryKey: qk.gamification.myProfil, queryFn: gamificationApi.getMyProfil });
export const useMyScore = useMyProfilGamif;
export const useLeaderboard = () => useQ({ queryKey: qk.gamification.leaderboard, queryFn: gamificationApi.getLeaderboard });

// Quiz
export const useQuizList = (scope: GamifScope = "joueur") =>
  useQ({ queryKey: gamifKey(qk.gamification.quiz, scope), queryFn: () => gamificationApi.getQuiz(scope) });
export const useDefis = useQuizList;
export const useQuizDetail = (id: string, enabled = true, scope: GamifScope = "joueur") =>
  useQ({ queryKey: gamifKey(qk.gamification.quizDetail(id), scope), queryFn: () => gamificationApi.getQuizDetail(id, scope), enabled: !!id && enabled });
export const useMyQuizAttempts = () => useQ({ queryKey: qk.gamification.myQuizAttempts, queryFn: gamificationApi.getMyQuizAttempts });

export function useSubmitQuiz() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reponses }: { id: string; reponses: { question_id: string; option_ids: string[] }[] }) =>
      gamificationApi.submitQuiz(id, { reponses }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gamification"] });
    },
  });
}

export function useCreateQuiz() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: QuizInput) => gamificationApi.createQuiz(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.quiz });
    },
  });
}

export function useUpdateQuiz() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<QuizInput> & { id: string }) => gamificationApi.updateQuiz(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.quiz });
    },
  });
}

export function useDeleteQuiz() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gamificationApi.deleteQuiz(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.quiz });
    },
  });
}

// Challenges
export const useChallenges = (scope: GamifScope = "joueur") =>
  useQ({ queryKey: gamifKey(qk.gamification.challenges, scope), queryFn: () => gamificationApi.getChallenges(scope) });

export function useSubmitChallengeEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, formData }: { id: string; formData: FormData }) =>
      gamificationApi.submitChallengeEntry(id, formData),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.challenges });
    },
  });
}

export function useVoteChallengeSubmission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, submissionId }: { id: string; submissionId: string }) =>
      gamificationApi.voteChallengeSubmission(id, submissionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.challenges });
    },
  });
}

export function useCreateChallenge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ChallengeInput) => gamificationApi.createChallenge(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.challenges });
    },
  });
}

export function useUpdateChallenge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<ChallengeInput> & { id: string }) =>
      gamificationApi.updateChallenge(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.challenges });
    },
  });
}

export function useDeleteChallenge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gamificationApi.deleteChallenge(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.challenges });
    },
  });
}

// Sondages
export const useSondages = (scope: GamifScope = "joueur") =>
  useQ({ queryKey: gamifKey(qk.gamification.sondages, scope), queryFn: () => gamificationApi.getSondages(scope) });

export function useVoteSondage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, options }: { id: string; options: string[] }) =>
      gamificationApi.voteSondage(id, options),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.sondages });
    },
  });
}

export function useCreateSondage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: SondageInput) => gamificationApi.createSondage(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.sondages });
    },
  });
}

export function useUpdateSondage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<SondageInput> & { id: string }) =>
      gamificationApi.updateSondage(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.sondages });
    },
  });
}

export function useDeleteSondage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gamificationApi.deleteSondage(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.sondages });
    },
  });
}

// Mur des Victoires
export const useVictoires = (scope: GamifScope = "joueur") =>
  useQ({ queryKey: gamifKey(qk.gamification.victoires, scope), queryFn: () => gamificationApi.getVictoires(scope) });

export function useLikeVictoire() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gamificationApi.likeVictoire(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.victoires });
    },
  });
}

export function useCreateVictoire() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: FormData | Partial<ApiMurVictoire>) => gamificationApi.createVictoire(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.victoires });
    },
  });
}

export function useModerateVictoire() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, statut }: { id: string; statut: "valide" | "rejete" }) =>
      gamificationApi.moderateVictoire(id, statut),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.victoires });
    },
  });
}

export function useDeleteVictoire() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gamificationApi.deleteVictoire(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.victoires });
    },
  });
}

// Jeux Annuaire
export const useJeuxAnnuaire = (scope: GamifScope = "joueur") =>
  useQ({ queryKey: gamifKey(qk.gamification.jeuxAnnuaire, scope), queryFn: () => gamificationApi.getJeuxAnnuaire(scope) });

export function useParticipateJeuAnnuaire() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reponse_proposee }: { id: string; reponse_proposee: string }) =>
      gamificationApi.participateJeuAnnuaire(id, reponse_proposee),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gamification"] });
    },
  });
}

export function useCreateJeuAnnuaire() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: JeuAnnuaireInput) => gamificationApi.createJeuAnnuaire(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.jeuxAnnuaire });
    },
  });
}

export function useUpdateJeuAnnuaire() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<JeuAnnuaireInput> & { id: string }) => gamificationApi.updateJeuAnnuaire(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.jeuxAnnuaire });
    },
  });
}

export function useDeleteJeuAnnuaire() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gamificationApi.deleteJeuAnnuaire(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.jeuxAnnuaire });
    },
  });
}

// Propositions de contenu (workflow de modération, vue de gestion)
export const usePropositions = (enabled = true) =>
  useQ({ queryKey: gamifKey(qk.gamification.propositions, "gestion"), queryFn: () => gamificationApi.getPropositions("gestion"), enabled });

export function useCreateProposition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: PropositionInput) => gamificationApi.createProposition(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.propositions });
    },
  });
}

export function useModerateProposition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, statut, commentaire }: { id: string; statut: "valide" | "rejete"; commentaire?: string }) =>
      gamificationApi.moderateProposition(id, statut, commentaire),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.propositions });
    },
  });
}

export function useDeleteProposition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gamificationApi.deleteProposition(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.propositions });
    },
  });
}

// Badges
export function useCreateBadge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<ApiBadge>) => gamificationApi.createBadge(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.badges });
    },
  });
}

export function useUpdateBadge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<ApiBadge> & { id: string }) => gamificationApi.updateBadge(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.badges });
      qc.invalidateQueries({ queryKey: qk.gamification.myProfil });
    },
  });
}

export function useDeleteBadge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gamificationApi.deleteBadge(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gamification.badges });
      qc.invalidateQueries({ queryKey: qk.gamification.myProfil });
    },
  });
}

// ── Tâches (circuit chef de mission → personnes affectées → validation) ──
export const useTaches = (f: TacheFilters, enabled = true) =>
  useQ({ queryKey: qk.taches(f), queryFn: () => tachesApi.list(f), enabled, refetchInterval: 60_000 });

/** Toute action sur une tâche rafraîchit les listes (fiche mission, mes tâches, administration) et les notifications. */
function useTacheMutation<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.tachesAll });
      qc.invalidateQueries({ queryKey: qk.notifications });
      qc.invalidateQueries({ queryKey: qk.unread });
    },
  });
}

export const useCreateTache = () => useTacheMutation((v: TacheInput) => tachesApi.create(v));
export const useUpdateTache = () => useTacheMutation((v: { id: string; data: Partial<TacheInput> }) => tachesApi.update(v.id, v.data));
export const useDeleteTache = () => useTacheMutation((id: string) => tachesApi.remove(id));
export const useDemarrerTache = () => useTacheMutation((id: string) => tachesApi.demarrer(id));
export const useDeclarerTache = () => useTacheMutation((v: { id: string; commentaire?: string }) => tachesApi.declarerTerminee(v.id, v.commentaire));
export const useValiderTache = () => useTacheMutation((id: string) => tachesApi.valider(id));
export const useRefuserTache = () => useTacheMutation((v: { id: string; motif: string }) => tachesApi.refuser(v.id, v.motif));

// ── Observations des clients sur une mission (dépôt clients.manage, validation projects.validate) ──
export const useObservations = (f: { mission?: string; projet?: string }, enabled = true) =>
  useQ({ queryKey: qk.observations(f), queryFn: () => observationsApi.list(f), enabled });

// ── Clients (lecture clients.view, gestion clients.manage) ──
export const useClients = (enabled = true) =>
  useQ({ queryKey: qk.clients, queryFn: clientsApi.all, enabled, staleTime: 60_000 });

export const useClientDetail = (id: string | null) =>
  useQ({ queryKey: [...qk.clients, id], queryFn: () => clientsApi.detail(id as string), enabled: !!id });

/** Un client modifié ou supprimé change aussi les fiches mission et les avis qui le citent. */
function useClientMutation<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.clients });
      qc.invalidateQueries({ queryKey: qk.fieldMissions });
      qc.invalidateQueries({ queryKey: qk.observationsAll });
    },
  });
}

export const useCreateClient = () => useClientMutation((v: ClientInput) => clientsApi.create(v));
export const useUpdateClient = () => useClientMutation((v: { id: string; data: ClientInput }) => clientsApi.update(v.id, v.data));
export const useDeleteClient = () => useClientMutation((id: string) => clientsApi.remove(id));

function useObservationMutation<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: qk.observationsAll }) });
}

export const useCreateObservation = () => useObservationMutation((v: ObservationInput) => observationsApi.create(v));
export const useValidateObservation = () => useObservationMutation((id: string) => observationsApi.validate(id));
export const useDeleteObservation = () => useObservationMutation((id: string) => observationsApi.remove(id));
