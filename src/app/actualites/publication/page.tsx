import { Suspense } from "react";
import PublicationRoute from "@/components/actualites/PublicationRoute";

// L'identifiant (?id=) n'est connu qu'à la requête : sa lecture reste sous <Suspense>.
export default function PublicationPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 pt-6"><div className="skeleton h-64" /></div>}>
      <PublicationRoute />
    </Suspense>
  );
}
