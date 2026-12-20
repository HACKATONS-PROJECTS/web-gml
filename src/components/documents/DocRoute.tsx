"use client";
import { tr } from "@/lib/i18n-core";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import DocView from "./DocView";

/** Lit l'identifiant du document dans l'URL (?id=…) et affiche sa fiche. */
export default function DocRoute() {
  const id = useSearchParams().get("id");
  if (!id) {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-6">
        <div className="card py-12 text-center">
          <p className="font-medium text-ink">{tr("documents.view.notFound")}</p>
          <Link href="/documents" className="link-action mt-2">{tr("documents.view.backToDocs")}</Link>
        </div>
      </div>
    );
  }
  return <DocView id={id} />;
}
