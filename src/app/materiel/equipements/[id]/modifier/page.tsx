import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { Skeleton } from "@/components/materiel/ui";
import { EquipementEditRoute } from "@/components/materiel/equipements/routes";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Modifier l’équipement" };

export default function Page() {
  return (
    <RequirePerm page perm={PERM.MANAGE}>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <EquipementEditRoute />
      </Suspense>
    </RequirePerm>
  );
}
