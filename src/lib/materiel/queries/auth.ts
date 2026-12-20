"use client";
// Pont vers la session de gml-web : le module matériel réutilise l'utilisateur déjà chargé par l'application
// (même cache, mêmes permissions) au lieu d'ouvrir une seconde session.
import { useQuery } from "@tanstack/react-query";
import { useMe } from "@/lib/queries";
import { accountsApi } from "@/lib/materiel/api/accounts";
import { can, canAny } from "@/lib/materiel/permissions";

export { useMe };

/** Raccourci : { me, isPending, can(code), canAny(codes) }. Tant que `me` charge, can() renvoie false. */
export function usePermissions() {
  const { data: me, isPending } = useMe();
  return {
    me,
    isPending,
    can: (code: string) => can(me, code),
    canAny: (codes: readonly string[]) => canAny(me, codes),
  };
}

/** Annuaire des utilisateurs (sélecteurs de responsable / équipe). */
export function useUsers(o?: { enabled?: boolean }) {
  return useQuery({ queryKey: ["materiel", "accounts", "users"], queryFn: accountsApi.users, staleTime: 10 * 60_000, ...o });
}
