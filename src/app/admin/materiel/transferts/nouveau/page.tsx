import { Suspense } from "react";
import MaterielSubpage from "@/components/admin/MaterielSubpage";
import { TransfertFormFromParams } from "@/components/materiel/transferts/TransfertForm";

export default function NouveauTransfertPage() {
  return (
    <MaterielSubpage>
      <Suspense fallback={null}>
        <TransfertFormFromParams />
      </Suspense>
    </MaterielSubpage>
  );
}
