import { Suspense } from "react";
import type { Metadata } from "next";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { ReservationDetailView } from "@/components/materiel/reservations/ReservationDetailView";
import { Skeleton } from "@/components/materiel/ui";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Réservation" };

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.VIEW]}>
      {/* Paramètre dynamique lu côté client (useParams) : Suspense requis avec cacheComponents. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <ReservationDetailView />
      </Suspense>
    </RequirePerm>
  );
}
