import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { TransfertFormFromParams } from "@/components/materiel/transferts/TransfertForm";
import { PageHeader, Skeleton } from "@/components/materiel/ui";
import { PERM } from "@/lib/materiel/permissions";
import { tr } from "@/lib/i18n-core";

export const metadata: Metadata = { title: "Nouveau transfert" };

export default function Page() {
  return (
    <RequirePerm page perm={PERM.TRANSFERS}>
      <PageHeader
        title={tr("materiel.nouveau_transfert", "Nouveau transfert")}
        description={tr("materiel.deplacer_un_equipement_de_son_site", "Déplacer un équipement de son site actuel vers un autre site.")}
        back={{ href: "/materiel/transferts", label: tr("materiel.transferts", "Transferts") }}
      />
      <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-2xl" />}>
        <TransfertFormFromParams />
      </Suspense>
    </RequirePerm>
  );
}
