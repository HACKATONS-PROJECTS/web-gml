import { Suspense } from "react";
import type { Metadata } from "next";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { ReservationForm } from "@/components/materiel/reservations/ReservationForm";
import { Skeleton } from "@/components/materiel/ui";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Nouvelle réservation" };

export default function Page() {
  return (
    <RequirePerm page perm={PERM.RESERVE}>
      {/* ReservationForm lit ?equipement= (useSearchParams) : Suspense requis avec cacheComponents. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <ReservationForm />
      </Suspense>
    </RequirePerm>
  );
}
