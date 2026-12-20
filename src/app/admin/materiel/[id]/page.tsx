import { Suspense } from "react";
import MaterielSubpage from "@/components/admin/MaterielSubpage";
import { EquipementDetail } from "@/components/materiel/equipements/EquipementDetail";

// L'identifiant n'est connu qu'à la demande : lu sous Suspense pour laisser l'en-tête prérendu.
async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EquipementDetail id={id} />;
}

export default function EquipementDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <MaterielSubpage>
      <Suspense fallback={null}>
        <Detail params={params} />
      </Suspense>
    </MaterielSubpage>
  );
}
