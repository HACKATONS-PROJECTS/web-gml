import type { Metadata } from "next";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { ReservationsView } from "@/components/materiel/reservations/ReservationsView";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Réservations" };

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.VIEW]}>
      <ReservationsView />
    </RequirePerm>
  );
}
