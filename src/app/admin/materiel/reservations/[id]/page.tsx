import { Suspense } from "react";
import MaterielSubpage from "@/components/admin/MaterielSubpage";
import { ReservationDetailView } from "@/components/materiel/reservations/ReservationDetailView";

export default function ReservationDetailPage() {
  return (
    <MaterielSubpage>
      <Suspense fallback={null}>
        <ReservationDetailView />
      </Suspense>
    </MaterielSubpage>
  );
}
