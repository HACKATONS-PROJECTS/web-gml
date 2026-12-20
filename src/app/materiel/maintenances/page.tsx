import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { MaintenancesList } from "@/components/materiel/maintenances/MaintenancesList";
import { PageSkeleton } from "@/components/materiel/maintenances/PageSkeleton";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Maintenances" };

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.VIEW]}>
      <Suspense fallback={<PageSkeleton />}>
        <MaintenancesList />
      </Suspense>
    </RequirePerm>
  );
}
