"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Pencil, Play, SearchX, Trash2 } from "lucide-react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge, buttonClasses, useToast } from "@/components/materiel/ui";
import { ApiError, getErrorMessage } from "@/lib/materiel/api";
import { fmtDateTime, fmtFCFA } from "@/lib/materiel/format";
import { PERM } from "@/lib/materiel/permissions";
import { useDeleteMaintenance, useMaintenance, useStartMaintenance } from "@/lib/materiel/queries";
import { CompleteMaintenanceModal, EditMaintenanceModal } from "./MaintenanceModals";
import { MaintenanceTimeline } from "./MaintenanceTimeline";
import { InfoRow, isEditable } from "./shared";
import { tr } from "@/lib/i18n-core";

export function MaintenanceDetail() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const q = useMaintenance(id);
  const router = useRouter();
  const start = useStartMaintenance();
  const del = useDeleteMaintenance();
  const [dialog, setDialog] = useState<"start" | "complete" | "edit" | "delete" | null>(null);

  if (q.isPending) {
    return (
      <div className="space-y-4" aria-busy>
        <Skeleton className="h-8 w-72" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (q.isError) {
    const notFound = q.error instanceof ApiError && q.error.status === 404;
    return (
      <>
        <PageHeader title={tr("materiel.maintenance", "Maintenance")} back={{ href: "/materiel/maintenances", label: tr("materiel.maintenances", "Maintenances") }} />
        {notFound ? (
          <Card>
            <EmptyState
              icon={<SearchX size={22} />}
              title={tr("materiel.maintenance_introuvable", "Maintenance introuvable")}
              description={tr("materiel.elle_a_peut_etre_ete_supprimee_ou", "Elle a peut-être été supprimée, ou vous n’y avez pas accès.")}
              action={<Link href="/materiel/maintenances" className={buttonClasses("secondary", "sm")}>{tr("materiel.retour_a_la_liste", "Retour à la liste")}</Link>}
            />
          </Card>
        ) : (
          <ErrorState message={getErrorMessage(q.error)} onRetry={() => q.refetch()} retrying={q.isFetching} />
        )}
      </>
    );
  }

  const m = q.data;
  const editable = isEditable(m);
  // Suppression réservée aux signalements non pris en charge (ou annulés) : le backend ne remet pas
  // l'équipement en disponible si on supprime une maintenance en cours, et une maintenance terminée fait partie de l'historique.
  const deletable = m.statut === "signale" || m.statut === "annule";

  const doDelete = () =>
    del.mutate(m.id_maintenance, {
      onSuccess: () => {
        setDialog(null);
        toast.success(tr("materiel.maintenance_supprimee", "Maintenance supprimée"), m.equipement_nom);
        router.push("/materiel/maintenances");
      },
      onError: (e) => toast.error(tr("materiel.suppression_impossible", "Suppression impossible"), getErrorMessage(e)),
    });

  const doStart = () =>
    start.mutate(m.id_maintenance, {
      onSuccess: () => {
        toast.success(tr("materiel.traitement_demarre", "Traitement démarré"), tr("materiel.x_est_passe_en_maintenance", { equipement_nom: m.equipement_nom }, "{equipement_nom} est passé en maintenance."));
        setDialog(null);
      },
      onError: (e) => toast.error(tr("materiel.impossible_de_demarrer_le_traitement", "Impossible de démarrer le traitement"), getErrorMessage(e)),
    });

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="min-w-0 break-words">{m.equipement_nom}</span>
            <StatusBadge kind="maintenance" value={m.statut} />
          </span>
        }
        description={<>{tr("materiel.maintenance", "Maintenance")}{" "}<StatusBadge kind="maintenanceType" value={m.type_maintenance} className="ml-1 align-middle" /></>}
        back={{ href: "/materiel/maintenances", label: tr("materiel.maintenances", "Maintenances") }}
        actions={
          <RequirePerm perm={PERM.MANAGE}>
            {deletable && (
              <Button variant="danger" icon={<Trash2 size={16} aria-hidden />} onClick={() => setDialog("delete")}>
                {tr("materiel.supprimer", "Supprimer")}</Button>
            )}
            {editable && (
              <Button variant="secondary" icon={<Pencil size={16} aria-hidden />} onClick={() => setDialog("edit")}>
                {tr("materiel.modifier", "Modifier")}</Button>
            )}
            {m.statut === "signale" && (
              <Button icon={<Play size={16} aria-hidden />} onClick={() => setDialog("start")}>
                {tr("materiel.demarrer_le_traitement", "Démarrer le traitement")}</Button>
            )}
            {m.statut === "en_cours" && (
              <Button icon={<CheckCircle2 size={16} aria-hidden />} onClick={() => setDialog("complete")}>
                {tr("materiel.terminer", "Terminer")}</Button>
            )}
          </RequirePerm>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title={tr("materiel.intervention", "Intervention")}>
            <dl className="space-y-3">
              <InfoRow label={tr("materiel.equipement", "Équipement")}>
                <Link href={`/materiel/equipements/${m.equipement}`} className="font-medium text-accent-fg hover:underline">
                  {m.equipement_nom}
                </Link>
              </InfoRow>
              <InfoRow label={tr("materiel.type", "Type")}><StatusBadge kind="maintenanceType" value={m.type_maintenance} /></InfoRow>
              <InfoRow label={tr("materiel.cout", "Coût")}><span className="tabular-nums">{fmtFCFA(m.cout)}</span></InfoRow>
              <InfoRow label={tr("materiel.prestataire", "Prestataire")}>{m.prestataire || <span className="text-fg-subtle">{tr("materiel.interne_non_renseigne", "Interne / non renseigné")}</span>}</InfoRow>
              <InfoRow label={tr("materiel.signale_par", "Signalé par")}>{m.signale_par_nom || "—"}</InfoRow>
              <InfoRow label={tr("materiel.traite_par", "Traité par")}>{m.traite_par_nom || <span className="text-fg-subtle">{tr("materiel.pas_encore_pris_en_charge", "Pas encore pris en charge")}</span>}</InfoRow>
            </dl>
          </Card>

          <Card title={tr("materiel.description_de_la_panne_intervention", "Description de la panne / intervention")}>
            <TextBlock value={m.description_panne} empty={tr("materiel.aucune_description", "Aucune description.")} />
          </Card>

          <Card title={tr("materiel.actions_effectuees", "Actions effectuées")}>
            <TextBlock
              value={m.actions_effectuees}
              empty={m.statut === "termine" ? tr("materiel.aucune_action_renseignee", "Aucune action renseignée.") : tr("materiel.a_renseigner_au_moment_de_terminer_la", "À renseigner au moment de terminer la maintenance.")}
            />
          </Card>
        </div>

        <Card title={tr("materiel.suivi", "Suivi")} className="h-fit">
          <MaintenanceTimeline m={m} />
          {m.statut === "termine" && m.date_fin_traitement && (
            <p className="mt-4 border-t border-border pt-4 text-xs text-fg-subtle">{tr("materiel.cloturee_le_x", { date_fin_traitement: fmtDateTime(m.date_fin_traitement) }, "Clôturée le {date_fin_traitement}.")}</p>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={dialog === "start"}
        onClose={() => setDialog(null)}
        onConfirm={doStart}
        loading={start.isPending}
        title={tr("materiel.demarrer_le_traitement_2", "Démarrer le traitement ?")}
        confirmLabel={tr("materiel.demarrer", "Démarrer")}
        message={
          <>
            <strong className="text-fg">{m.equipement_nom}</strong> {tr("materiel.passera_a_l_etat_en_maintenance_et_ne", "passera à l’état « En maintenance » et ne pourra plus être réservé jusqu’à la fin de l’intervention. Vous serez enregistré comme technicien en charge.")}</>
        }
      />

      <ConfirmDialog
        open={dialog === "delete"}
        onClose={() => setDialog(null)}
        onConfirm={doDelete}
        loading={del.isPending}
        tone="danger"
        title={tr("materiel.supprimer_cette_maintenance", "Supprimer cette maintenance ?")}
        confirmLabel={tr("materiel.supprimer", "Supprimer")}
        message={
          <>
            {tr("materiel.le_signalement_concernant", "Le signalement concernant")}{" "}<strong className="text-fg">{m.equipement_nom}</strong> {tr("materiel.sera_definitivement_supprime_de_l", "sera définitivement supprimé de l’historique. L’état de l’équipement ne change pas.")}</>
        }
      />

      <CompleteMaintenanceModal m={m} open={dialog === "complete"} onClose={() => setDialog(null)} />
      <EditMaintenanceModal m={m} open={dialog === "edit"} onClose={() => setDialog(null)} />
    </>
  );
}

function TextBlock({ value, empty }: { value: string; empty: string }) {
  return value.trim() ? (
    <p className="whitespace-pre-wrap break-words text-sm text-fg">{value}</p>
  ) : (
    <p className="text-sm text-fg-subtle">{empty}</p>
  );
}
