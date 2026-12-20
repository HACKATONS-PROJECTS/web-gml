"use client";
// Hooks React Query du module matériel. Chaque mutation invalide les caches qu'elle change côté backend :
// - réservation approve/check-out/check-in/cancel → état de l'équipement ;
// - maintenance start/complete → état (et date_derniere_maintenance) de l'équipement ;
// - transfert receive → site de l'équipement.
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient, type QueryKey } from "@tanstack/react-query";
import {
  materielApi,
  type CategorieFilters, type CategorieInput, type ChecklistInput, type EquipementFilters, type EquipementInput,
  type InventoryReportFilters, type MaintenanceFilters, type MaintenanceInput, type MaintenanceUpdate,
  type ReservationFilters, type ReservationInput, type TransfertFilters, type TransfertInput,
} from "@/lib/materiel/api/materiel";
import { referentielsApi, type MissionFilters } from "@/lib/materiel/api/referentiels";
import { qk } from "./keys";

/** Options communes : `enabled: false` pour ne pas lancer la requête (ex. permission absente). */
export type QueryOpts = { enabled?: boolean };

const invalidate = (qc: QueryClient, ...keys: QueryKey[]) => Promise.all(keys.map((queryKey) => qc.invalidateQueries({ queryKey })));

// ───────────────────────── Catégories ─────────────────────────
/** Toutes les catégories (toutes pages). */
export const useCategories = (f?: CategorieFilters, o?: QueryOpts) =>
  useQuery({ queryKey: qk.categories.list(f), queryFn: () => materielApi.categories.all(f), staleTime: 5 * 60_000, ...o });

export const useCategorie = (id: string | undefined, o?: QueryOpts) =>
  useQuery({ queryKey: qk.categories.detail(id ?? ""), queryFn: () => materielApi.categories.get(id!), enabled: !!id && o?.enabled !== false });

export function useCreateCategorie() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: CategorieInput) => materielApi.categories.create(v), onSuccess: () => invalidate(qc, qk.categories.all) });
}
export function useUpdateCategorie() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...v }: Partial<CategorieInput> & { id: string }) => materielApi.categories.update(id, v),
    // categorie_nom apparaît dans les équipements
    onSuccess: () => invalidate(qc, qk.categories.all, qk.equipements.all),
  });
}
export function useDeleteCategorie() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => materielApi.categories.remove(id), onSuccess: () => invalidate(qc, qk.categories.all, qk.equipements.all) });
}

// ───────────────────────── Équipements ─────────────────────────
/** Liste paginée (garde la page précédente affichée pendant le chargement de la suivante). */
export const useEquipements = (f?: EquipementFilters, o?: QueryOpts) =>
  useQuery({ queryKey: qk.equipements.list(f), queryFn: () => materielApi.equipements.list(f), placeholderData: keepPreviousData, ...o });

/** Tous les équipements (toutes pages) — pour sélecteurs, tableau de bord, rapports. */
export const useEquipementsAll = (f?: Omit<EquipementFilters, "page">, o?: QueryOpts) =>
  useQuery({ queryKey: qk.equipements.listAll(f), queryFn: () => materielApi.equipements.all(f), ...o });

export const useEquipement = (id: string | undefined, o?: QueryOpts) =>
  useQuery({ queryKey: qk.equipements.detail(id ?? ""), queryFn: () => materielApi.equipements.get(id!), enabled: !!id && o?.enabled !== false });

export const useEquipementHistory = (id: string | undefined, o?: QueryOpts) =>
  useQuery({ queryKey: qk.equipements.history(id ?? ""), queryFn: () => materielApi.equipements.history(id!), enabled: !!id && o?.enabled !== false });

export const useEquipementsDisponibles = (o?: QueryOpts) =>
  useQuery({ queryKey: qk.equipements.disponibles, queryFn: materielApi.equipements.disponibles, ...o });

export function useCreateEquipement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: EquipementInput) => materielApi.equipements.create(v),
    onSuccess: () => invalidate(qc, qk.equipements.all, qk.categories.all), // nb_equipements
  });
}
export function useUpdateEquipement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...v }: Partial<EquipementInput> & { id: string }) => materielApi.equipements.update(id, v),
    onSuccess: () => invalidate(qc, qk.equipements.all, qk.categories.all),
  });
}
export function useDeleteEquipement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => materielApi.equipements.remove(id),
    onSuccess: () => invalidate(qc, qk.equipements.all, qk.categories.all, qk.reservations.all, qk.maintenances.all, qk.transferts.all),
  });
}
export function useUploadEquipementImages() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, files }: { id: string; files: File[] }) => materielApi.equipements.uploadImages(id, files), onSuccess: () => invalidate(qc, qk.equipements.all) });
}
export function useRemoveEquipementImage() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, imageId }: { id: string; imageId: string }) => materielApi.equipements.removeImage(id, imageId), onSuccess: () => invalidate(qc, qk.equipements.all) });
}
export function useSetMainEquipementImage() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, imageId }: { id: string; imageId: string }) => materielApi.equipements.setMainImage(id, imageId), onSuccess: () => invalidate(qc, qk.equipements.all) });
}
export function useMarkMaintenance() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => materielApi.equipements.markMaintenance(id), onSuccess: () => invalidate(qc, qk.equipements.all) });
}
export function useMarkAvailable() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => materielApi.equipements.markAvailable(id), onSuccess: () => invalidate(qc, qk.equipements.all) });
}

/** Télécharge le rapport d'inventaire (PDF/Excel/CSV) et déclenche l'enregistrement du fichier dans le navigateur. */
export function useDownloadInventory() {
  return useMutation({
    mutationFn: async (f?: InventoryReportFilters) => {
      const { blob, filename } = await materielApi.equipements.downloadInventoryReport(f);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return filename;
    },
  });
}

// ───────────────────────── Réservations ─────────────────────────
export const useReservations = (f?: ReservationFilters, o?: QueryOpts) =>
  useQuery({ queryKey: qk.reservations.list(f), queryFn: () => materielApi.reservations.list(f), placeholderData: keepPreviousData, ...o });

/** Détail avec `checklists`. */
export const useReservation = (id: string | undefined, o?: QueryOpts) =>
  useQuery({ queryKey: qk.reservations.detail(id ?? ""), queryFn: () => materielApi.reservations.get(id!), enabled: !!id && o?.enabled !== false });

export const useMyReservations = (o?: QueryOpts) =>
  useQuery({ queryKey: qk.reservations.mine, queryFn: materielApi.reservations.mine, ...o });

/** Après une action de workflow : réservations + équipements (état) + checklists. */
const afterReservation = (qc: QueryClient) => invalidate(qc, qk.reservations.all, qk.equipements.all, qk.checklists.all);

export function useCreateReservation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: ReservationInput) => materielApi.reservations.create(v), onSuccess: () => afterReservation(qc) });
}
/** demandee → validee ; équipement → reserve. */
export function useApproveReservation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => materielApi.reservations.approve(id), onSuccess: () => afterReservation(qc) });
}
/** demandee → refusee (motif facultatif). */
export function useRejectReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, motif }: { id: string; motif?: string }) => materielApi.reservations.reject(id, motif),
    onSuccess: () => afterReservation(qc),
  });
}
/** validee → en_cours ; équipement → en_mission. */
export function useCheckOutReservation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => materielApi.reservations.checkOut(id), onSuccess: () => afterReservation(qc) });
}
/** en_cours → retournee ; équipement → disponible. */
export function useCheckInReservation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => materielApi.reservations.checkIn(id), onSuccess: () => afterReservation(qc) });
}
/** Tout statut sauf retournee/annulee → annulee ; libère l'équipement si validee/en_cours. Demandeur uniquement. */
export function useCancelReservation() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => materielApi.reservations.cancel(id), onSuccess: () => afterReservation(qc) });
}

// ───────────────────────── Checklists ─────────────────────────
export const useChecklists = (reservationId: string | undefined, o?: QueryOpts) =>
  useQuery({
    queryKey: qk.checklists.byReservation(reservationId ?? ""),
    queryFn: () => materielApi.checklists.list(reservationId!),
    enabled: !!reservationId && o?.enabled !== false,
  });

export function useCreateChecklist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: ChecklistInput) => materielApi.checklists.create(v),
    onSuccess: (_d, v) => invalidate(qc, qk.checklists.all, qk.reservations.detail(v.reservation)),
  });
}
export function useDeleteChecklist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; reservation: string }) => materielApi.checklists.remove(v.id),
    onSuccess: (_d, v) => invalidate(qc, qk.checklists.all, qk.reservations.detail(v.reservation)),
  });
}

// ───────────────────────── Transferts ─────────────────────────
export const useTransferts = (f?: TransfertFilters, o?: QueryOpts) =>
  useQuery({ queryKey: qk.transferts.list(f), queryFn: () => materielApi.transferts.list(f), placeholderData: keepPreviousData, ...o });

export const useTransfert = (id: string | undefined, o?: QueryOpts) =>
  useQuery({ queryKey: qk.transferts.detail(id ?? ""), queryFn: () => materielApi.transferts.get(id!), enabled: !!id && o?.enabled !== false });

const afterTransfert = (qc: QueryClient) => invalidate(qc, qk.transferts.all, qk.equipements.all);

export function useCreateTransfert() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: TransfertInput) => materielApi.transferts.create(v), onSuccess: () => afterTransfert(qc) });
}
/** demande → en_transit. */
export function useTransitTransfert() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => materielApi.transferts.transit(id), onSuccess: () => afterTransfert(qc) });
}
/** en_transit → recu ; équipement déplacé vers site_destination. */
export function useReceiveTransfert() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => materielApi.transferts.receive(id), onSuccess: () => afterTransfert(qc) });
}
export function useDeleteTransfert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => materielApi.transferts.remove(id),
    // On retire la fiche du cache avant d'invalider : sinon elle serait rechargée et répondrait 404.
    onSuccess: (_d, id) => { qc.removeQueries({ queryKey: qk.transferts.detail(id) }); return afterTransfert(qc); },
  });
}

// ───────────────────────── Maintenances ─────────────────────────
export const useMaintenances = (f?: MaintenanceFilters, o?: QueryOpts) =>
  useQuery({ queryKey: qk.maintenances.list(f), queryFn: () => materielApi.maintenances.list(f), placeholderData: keepPreviousData, ...o });

export const useMaintenance = (id: string | undefined, o?: QueryOpts) =>
  useQuery({ queryKey: qk.maintenances.detail(id ?? ""), queryFn: () => materielApi.maintenances.get(id!), enabled: !!id && o?.enabled !== false });

const afterMaintenance = (qc: QueryClient) => invalidate(qc, qk.maintenances.all, qk.equipements.all);

export function useCreateMaintenance() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: MaintenanceInput) => materielApi.maintenances.create(v), onSuccess: () => afterMaintenance(qc) });
}
export function useUpdateMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...v }: MaintenanceUpdate & { id: string }) => materielApi.maintenances.update(id, v),
    onSuccess: () => afterMaintenance(qc),
  });
}
/** signale → en_cours ; équipement → en_maintenance. */
export function useStartMaintenance() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => materielApi.maintenances.start(id), onSuccess: () => afterMaintenance(qc) });
}
/** en_cours → termine ; équipement → disponible (si en_maintenance). */
export function useCompleteMaintenance() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => materielApi.maintenances.complete(id), onSuccess: () => afterMaintenance(qc) });
}
export function useDeleteMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => materielApi.maintenances.remove(id),
    // On retire la fiche du cache avant d'invalider : sinon elle serait rechargée et répondrait 404.
    onSuccess: (_d, id) => { qc.removeQueries({ queryKey: qk.maintenances.detail(id) }); return afterMaintenance(qc); },
  });
}

// ───────────────────────── Référentiels ─────────────────────────
/** Sites (organization.view requis). */
export const useSites = (o?: QueryOpts) =>
  useQuery({ queryKey: qk.sites.ref, queryFn: referentielsApi.sites, staleTime: 10 * 60_000, ...o });

/** Missions (missions.view requis — passer enabled: can("missions.view") si besoin). */
export const useMissions = (f?: MissionFilters, o?: QueryOpts) =>
  useQuery({ queryKey: qk.missions.ref(f), queryFn: () => referentielsApi.missions(f), staleTime: 5 * 60_000, ...o });
