import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { Skeleton } from "@/components/materiel/ui";
import { EquipementsList } from "@/components/materiel/equipements/EquipementsList";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Équipements" };

function ListFallback() {
  return (
    <div className="space-y-4" aria-busy>
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.VIEW]}>
      {/* Les filtres sont lus dans l'URL (useSearchParams) : Suspense requis avec cacheComponents. */}
      <Suspense fallback={<ListFallback />}>
        <EquipementsList />
      </Suspense>
    </RequirePerm>
  );
}
