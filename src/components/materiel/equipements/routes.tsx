"use client";
// Composants de route : lisent l'identifiant dans l'URL (useParams, sous <Suspense>).
import Link from "next/link";
import { useParams } from "next/navigation";
import { PackageX } from "lucide-react";
import { buttonClasses, EmptyState, ErrorState, PageHeader, Skeleton } from "@/components/materiel/ui";
import { ApiError, getErrorMessage } from "@/lib/materiel/api";
import { useEquipement } from "@/lib/materiel/queries";
import { EquipementDetail } from "./EquipementDetail";
import { EquipementForm } from "./EquipementForm";
import { tr } from "@/lib/i18n-core";

export function EquipementDetailRoute() {
  const { id } = useParams<{ id: string }>();
  return <EquipementDetail key={id} id={id} />;
}

export function EquipementEditRoute() {
  const { id } = useParams<{ id: string }>();
  const q = useEquipement(id);
  const back = { href: `/materiel/equipements/${id}`, label: tr("materiel.fiche_de_l_equipement", "Fiche de l’équipement") };

  if (q.isPending) {
    return (
      <div className="space-y-6" aria-busy>
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  if (q.isError) {
    if (q.error instanceof ApiError && q.error.status === 404) {
      return (
        <EmptyState
          icon={<PackageX size={22} />}
          title={tr("materiel.equipement_introuvable", "Équipement introuvable")}
          action={<Link href="/materiel/equipements" className={buttonClasses("secondary")}>{tr("materiel.retour_a_l_inventaire", "Retour à l’inventaire")}</Link>}
        />
      );
    }
    return (
      <>
        <PageHeader title={tr("materiel.modifier_l_equipement", "Modifier l’équipement")} back={back} />
        <ErrorState message={getErrorMessage(q.error)} onRetry={() => q.refetch()} retrying={q.isFetching} />
      </>
    );
  }
  return (
    <>
      <PageHeader title={tr("materiel.modifier_x", { nom: q.data.nom }, "Modifier « {nom} »")} description={q.data.reference} back={back} />
      {/* key : repart des valeurs serveur à chaque nouvelle visite / mise à jour. */}
      <EquipementForm key={`${q.data.id_equipement}-${q.data.date_modification}`} equipement={q.data} />
    </>
  );
}
