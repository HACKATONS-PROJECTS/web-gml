import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { Skeleton } from "@/components/materiel/ui";
import { SiteDetailRoute } from "@/components/materiel/sites/routes";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Fiche site" };

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.ORGANIZATION_VIEW, PERM.VIEW]}>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SiteDetailRoute />
      </Suspense>
    </RequirePerm>
  );
}
