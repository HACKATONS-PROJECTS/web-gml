import { Suspense } from "react";
import MaterielSubpage from "@/components/admin/MaterielSubpage";
import { TransfertDetailFromParams } from "@/components/materiel/transferts/TransfertDetail";

export default function TransfertDetailPage() {
  return (
    <MaterielSubpage>
      <Suspense fallback={null}>
        <TransfertDetailFromParams />
      </Suspense>
    </MaterielSubpage>
  );
}
