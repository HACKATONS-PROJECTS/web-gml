import type { Metadata } from "next";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { CategoriesView } from "@/components/materiel/categories/CategoriesView";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Catégories" };

export default function Page() {
  return (
    <RequirePerm page anyOf={[PERM.VIEW]}>
      <CategoriesView />
    </RequirePerm>
  );
}
