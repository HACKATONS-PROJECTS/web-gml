import type { Metadata } from "next";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { PageHeader } from "@/components/materiel/ui";
import { InventoryReportForm } from "@/components/materiel/rapports/InventoryReportForm";
import { PERM } from "@/lib/materiel/permissions";
import { tr } from "@/lib/i18n-core";

export const metadata: Metadata = { title: "Rapports" };

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.VIEW]}>
      <PageHeader title={tr("materiel.rapports", "Rapports")} description={tr("materiel.rapport_d_inventaire_du_materiel_au", "Rapport d’inventaire du matériel au format PDF, Excel ou CSV.")} />
      <InventoryReportForm />
    </RequirePerm>
  );
}
