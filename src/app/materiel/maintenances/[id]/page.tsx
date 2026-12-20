import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { MaintenanceDetail } from "@/components/materiel/maintenances/MaintenanceDetail";
import { PageSkeleton } from "@/components/materiel/maintenances/PageSkeleton";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Maintenance" };

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.VIEW]}>
      {/* useParams suspend sous cacheComponents (paramètre inconnu au prérendu). */}
      <Suspense fallback={<PageSkeleton />}>
        <MaintenanceDetail />
      </Suspense>
    </RequirePerm>
  );
}
