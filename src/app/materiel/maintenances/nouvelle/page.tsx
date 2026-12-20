import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { NewMaintenancePage } from "@/components/materiel/maintenances/NewMaintenanceForm";
import { PageSkeleton } from "@/components/materiel/maintenances/PageSkeleton";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Signaler une maintenance" };

export default function Page() {
  return (
    <RequirePerm page perm={PERM.MANAGE}>
      <Suspense fallback={<PageSkeleton />}>
        <NewMaintenancePage />
      </Suspense>
    </RequirePerm>
  );
}
