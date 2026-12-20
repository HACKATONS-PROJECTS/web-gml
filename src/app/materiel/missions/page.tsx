import type { Metadata } from "next";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { MissionsView } from "@/components/materiel/missions/MissionsView";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Gestion des missions" };

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.MISSIONS_VIEW, PERM.VIEW]}>
      <MissionsView />
    </RequirePerm>
  );
}
