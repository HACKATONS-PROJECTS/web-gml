import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { TransfertsList } from "@/components/materiel/transferts/TransfertsList";
import { buttonClasses, PageHeader } from "@/components/materiel/ui";
import { PERM } from "@/lib/materiel/permissions";
import { tr } from "@/lib/i18n-core";

export const metadata: Metadata = { title: "Transferts" };

export default function Page() {
  return (
    <RequirePerm page perm={PERM.TRANSFERS}>
      <PageHeader
        title={tr("materiel.transferts", "Transferts")}
        description={tr("materiel.mouvements_de_materiel_entre_sites", "Mouvements de matériel entre sites : demande, transit et réception.")}
        actions={
          <Link href="/materiel/transferts/nouveau" className={buttonClasses("primary", "md")}>
            <Plus size={16} aria-hidden /> {tr("materiel.nouveau_transfert", "Nouveau transfert")}</Link>
        }
      />
      <TransfertsList />
    </RequirePerm>
  );
}
