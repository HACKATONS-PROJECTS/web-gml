import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { TransfertDetailFromParams } from "@/components/materiel/transferts/TransfertDetail";
import { Skeleton } from "@/components/materiel/ui";
import { PERM } from "@/lib/materiel/permissions";

export const metadata: Metadata = { title: "Transfert" };

export default function Page() {
  return (
    <RequirePerm page perm={PERM.TRANSFERS}>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <TransfertDetailFromParams />
      </Suspense>
    </RequirePerm>
  );
}
