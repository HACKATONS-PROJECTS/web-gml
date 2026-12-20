import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { Skeleton } from "@/components/materiel/ui";
import { EquipementDetailRoute } from "@/components/materiel/equipements/routes";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Fiche équipement" };

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.VIEW]}>
      {/* useParams suspend pour un identifiant inconnu au build (cacheComponents). */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <EquipementDetailRoute />
      </Suspense>
    </RequirePerm>
  );
}
