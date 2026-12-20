import type { Metadata } from "next";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { PageHeader } from "@/components/materiel/ui";
import { EquipementForm } from "@/components/materiel/equipements/EquipementForm";
import { PERM } from "@/lib/materiel/permissions";
import { tr } from "@/lib/i18n-core";

export const metadata: Metadata = { title: "Nouvel équipement" };

export default function Page() {
  return (
    <RequirePerm page perm={PERM.MANAGE}>
      <PageHeader
        title={tr("materiel.nouvel_equipement", "Nouvel équipement")}
        description={tr("materiel.ajoutez_un_materiel_a_l_inventaire", "Ajoutez un matériel à l’inventaire.")}
        back={{ href: "/materiel/equipements", label: tr("materiel.equipements", "Équipements") }}
      />
      <EquipementForm />
    </RequirePerm>
  );
}
