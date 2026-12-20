import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { Skeleton } from "@/components/materiel/ui";
import { MissionDetailRoute } from "@/components/materiel/missions/routes";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Fiche mission" };

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.MISSIONS_VIEW, PERM.VIEW]}>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <MissionDetailRoute />
      </Suspense>
    </RequirePerm>
  );
}
