"use client";
import type { ReactNode } from "react";
import { ShieldOff } from "lucide-react";
import { EmptyState } from "@/components/materiel/ui/EmptyState";
import { Skeleton } from "@/components/materiel/ui/Spinner";
import { usePermissions } from "@/lib/materiel/queries/auth";
import { tr } from "@/lib/i18n-core";

export type RequirePermProps = {
  /** Permission requise (ex. PERM.MANAGE). */
  perm?: string;
  /** Au moins une de ces permissions. */
  anyOf?: readonly string[];
  /** Toutes ces permissions. */
  allOf?: readonly string[];
  /** Mode page : squelette pendant le chargement, message « Accès refusé » sinon. */
  page?: boolean;
  /** Rendu si refusé (défaut : rien, ou le message d'accès refusé en mode page). */
  fallback?: ReactNode;
  children: ReactNode;
};

/**
 * Garde d'interface (l'API reste la vraie autorisation).
 * - Bouton : <RequirePerm perm={PERM.MANAGE}><Button>Supprimer</Button></RequirePerm>
 * - Page   : <RequirePerm page anyOf={[PERM.VIEW]}>…</RequirePerm>
 */
export function RequirePerm({ perm, anyOf, allOf, page, fallback, children }: RequirePermProps) {
  const { me, isPending, can } = usePermissions();

  if (isPending) {
    return page ? (
      <div className="space-y-4" aria-busy>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    ) : null;
  }

  const ok =
    !!me &&
    (!perm || can(perm)) &&
    (!anyOf?.length || anyOf.some(can)) &&
    (!allOf?.length || allOf.every(can));

  if (ok) return <>{children}</>;
  if (fallback !== undefined) return <>{fallback}</>;
  return page ? (
    <EmptyState
      icon={<ShieldOff size={22} />}
      title={tr("materiel.acces_refuse", "Accès refusé")}
      description={tr("materiel.vous_n_avez_pas_la_permission_d", "Vous n’avez pas la permission d’accéder à cette page. Contactez un administrateur si nécessaire.")}
    />
  ) : null;
}
