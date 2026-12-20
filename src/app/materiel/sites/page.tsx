import type { Metadata } from "next";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { SitesView } from "@/components/materiel/sites/SitesView";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Gestion des sites" };

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.ORGANIZATION_VIEW, PERM.VIEW]}>
      <SitesView />
    </RequirePerm>
  );
}
