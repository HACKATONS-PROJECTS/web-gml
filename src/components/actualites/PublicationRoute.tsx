"use client";
import { tr } from "@/lib/i18n-core";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import PublicationView from "./PublicationView";

/** Lit l'identifiant de la publication dans l'URL (?id=…) et affiche sa fiche. */
export default function PublicationRoute() {
  const id = useSearchParams().get("id");
  if (!id) {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-6">
        <div className="card py-12 text-center">
          <p className="font-medium text-ink">{tr("news.view.notFound")}</p>
          <Link href="/actualites" className="link-action mt-2">{tr("news.view.backToNews")}</Link>
        </div>
      </div>
    );
  }
  return <PublicationView id={id} />;
}
