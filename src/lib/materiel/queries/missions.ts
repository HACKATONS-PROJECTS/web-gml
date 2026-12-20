"use client";
import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from "@tanstack/react-query";
import {
  clientsApi,
  missionsApi,
  type Client,
  type Mission,
  type MissionDetail,
  type MissionFilters,
  type MissionInput,
  type MissionStatusInput,
  type MissionTeamMember,
  type Paginated,
} from "@/lib/materiel/api";
import { qk } from "./keys";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type QueryOpts = Omit<UseQueryOptions<any, any, any, any>, "queryKey" | "queryFn">;

// ───────────────────────── Requêtes de consultation ─────────────────────────

/** Liste paginée des missions (missions.view requis). */
export const useMissionsList = (f?: MissionFilters & { page?: number }, o?: QueryOpts) =>
  useQuery<Paginated<Mission>>({
    queryKey: qk.missions.list(f as Record<string, unknown>),
    queryFn: () => missionsApi.list(f),
    staleTime: 60_000,
    ...o,
  });

/** Liste complète de toutes les missions. */
export const useAllMissions = (f?: MissionFilters, o?: QueryOpts) =>
  useQuery<Mission[]>({
    queryKey: qk.missions.list({ ...f, _all: true }),
    queryFn: () => missionsApi.all(f),
    staleTime: 5 * 60_000,
    ...o,
  });

/** Fiche complète d'une mission avec son équipe et matériel réservé. */
export const useMission = (id: string, o?: QueryOpts) =>
  useQuery<MissionDetail>({
    queryKey: qk.missions.detail(id),
    queryFn: () => missionsApi.get(id),
    enabled: Boolean(id),
    staleTime: 60_000,
    ...o,
  });

/** Équipe affectée à une mission. */
export const useMissionTeam = (id: string, o?: QueryOpts) =>
  useQuery<MissionTeamMember[]>({
    queryKey: qk.missions.team(id),
    queryFn: () => missionsApi.team(id),
    enabled: Boolean(id),
    staleTime: 60_000,
    ...o,
  });

/** Liste des clients pour le formulaire de mission. */
export const useClients = (o?: QueryOpts) =>
  useQuery<Client[]>({
    queryKey: qk.clients.all,
    queryFn: () => clientsApi.all(),
    staleTime: 10 * 60_000,
    ...o,
  });

// ───────────────────────── Mutations ─────────────────────────

export function useCreateMission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: MissionInput) => missionsApi.create(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.missions.all });
      qc.invalidateQueries({ queryKey: ["ref", "missions"] });
      qc.invalidateQueries({ queryKey: qk.reservations.all });
      qc.invalidateQueries({ queryKey: qk.equipements.all });
    },
  });
}

export function useUpdateMission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<MissionInput> }) =>
      missionsApi.update(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: qk.missions.all });
      qc.invalidateQueries({ queryKey: ["ref", "missions"] });
      qc.invalidateQueries({ queryKey: qk.missions.detail(id) });
      qc.invalidateQueries({ queryKey: qk.reservations.all });
      qc.invalidateQueries({ queryKey: qk.equipements.all });
    },
  });
}

export function useUpdateMissionStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: MissionStatusInput }) =>
      missionsApi.updateStatus(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: qk.missions.all });
      qc.invalidateQueries({ queryKey: ["ref", "missions"] });
      qc.invalidateQueries({ queryKey: qk.missions.detail(id) });
      qc.invalidateQueries({ queryKey: qk.reservations.all });
      qc.invalidateQueries({ queryKey: qk.equipements.all });
    },
  });
}

export function useDeleteMission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => missionsApi.remove(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: qk.missions.all });
      qc.invalidateQueries({ queryKey: ["ref", "missions"] });
      qc.removeQueries({ queryKey: qk.missions.detail(id) });
      qc.invalidateQueries({ queryKey: qk.reservations.all });
      qc.invalidateQueries({ queryKey: qk.equipements.all });
    },
  });
}

export function useAddTeamMember(missionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { utilisateur: string | number; role: string }) =>
      missionsApi.addTeamMember(missionId, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.missions.team(missionId) });
      qc.invalidateQueries({ queryKey: qk.missions.detail(missionId) });
    },
  });
}

export function useUpdateTeamRole(missionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ affectationId, role }: { affectationId: string; role: string }) =>
      missionsApi.updateTeamRole(missionId, affectationId, role),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.missions.team(missionId) });
      qc.invalidateQueries({ queryKey: qk.missions.detail(missionId) });
    },
  });
}

export function useRemoveTeamMember(missionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (affectationId: string) =>
      missionsApi.removeTeamMember(missionId, affectationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.missions.team(missionId) });
      qc.invalidateQueries({ queryKey: qk.missions.detail(missionId) });
    },
  });
}
