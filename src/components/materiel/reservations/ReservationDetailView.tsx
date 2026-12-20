"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Ban, CalendarX, Check, ClipboardList, LogIn, LogOut, X } from "lucide-react";
import {
  Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, PageHeader, Skeleton, StatusBadge, Textarea, buttonClasses, useToast,
} from "@/components/materiel/ui";
import { ApiError, getErrorMessage } from "@/lib/materiel/api";
import type { ChecklistType, ReservationDetail } from "@/lib/materiel/api/materiel";
import { fmtDateTime, fmtPeriod } from "@/lib/materiel/format";
import { PERM } from "@/lib/materiel/permissions";
import { useApproveReservation, useCancelReservation, usePermissions, useRejectReservation, useReservation } from "@/lib/materiel/queries";
import { ChecklistDeleteButton, ChecklistSummary } from "./ChecklistCard";
import { ChecklistDialog } from "./ChecklistDialog";
import { LateBadge } from "./LateBadge";
import { ReservationTimeline } from "./ReservationTimeline";
import { tr } from "@/lib/i18n-core";

type Dialog = null | "approve" | "reject" | "cancel" | ChecklistType;

export function ReservationDetailView() {
  const { id } = useParams<{ id: string }>();
  const q = useReservation(id);
  const back = { href: "/admin/materiel?tab=reservations", label: tr("materiel.reservations", "Réservations") };

  if (q.isPending) {
    return (
      <div className="space-y-4" aria-busy>
        <Skeleton className="h-8 w-72" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (q.isError) {
    const notFound = q.error instanceof ApiError && q.error.status === 404;
    return (
      <>
        <PageHeader title={tr("materiel.reservation", "Réservation")} back={back} />
        {notFound ? (
          <Card>
            <EmptyState
              icon={<CalendarX size={22} />}
              title={tr("materiel.reservation_introuvable", "Réservation introuvable")}
              description={tr("materiel.elle_n_existe_pas_ou_vous_n_avez_pas", "Elle n’existe pas ou vous n’avez pas accès à cette réservation.")}
              action={<Link href="/admin/materiel?tab=reservations" className={buttonClasses("secondary", "sm")}>{tr("materiel.retour_aux_reservations", "Retour aux réservations")}</Link>}
            />
          </Card>
        ) : (
          <ErrorState message={getErrorMessage(q.error)} onRetry={q.refetch} retrying={q.isFetching} />
        )}
      </>
    );
  }

  return <Detail r={q.data} />;
}

function Detail({ r }: { r: ReservationDetail }) {
  const toast = useToast();
  const { me, can } = usePermissions();
  const canValidate = can(PERM.VALIDATE_RESERVATION);
  const isOwner = !!me && !!r.demandeur && r.demandeur === me.id_utilisateur;
  const canCancel = isOwner && can(PERM.RESERVE) && r.statut !== "retournee" && r.statut !== "annulee";

  const approve = useApproveReservation();
  const reject = useRejectReservation();
  const cancel = useCancelReservation();

  const [dialog, setDialog] = useState<Dialog>(null);
  const [motifRefus, setMotifRefus] = useState("");

  const closeDialog = () => {
    setDialog(null);
    setMotifRefus("");
  };

  const onApprove = () =>
    approve.mutate(r.id_reservation, {
      onSuccess: () => { toast.success(tr("materiel.reservation_validee", "Réservation validée"), r.equipement_nom); closeDialog(); },
      onError: (e) => toast.error(tr("materiel.validation_impossible", "Validation impossible"), getErrorMessage(e)),
    });
  const onReject = () =>
    reject.mutate(
      { id: r.id_reservation, motif: motifRefus.trim() },
      {
        onSuccess: () => { toast.success(tr("materiel.reservation_refusee", "Réservation refusée")); closeDialog(); },
        onError: (e) => toast.error(tr("materiel.refus_impossible", "Refus impossible"), getErrorMessage(e)),
      },
    );
  const onCancel = () =>
    cancel.mutate(r.id_reservation, {
      onSuccess: () => { toast.success(tr("materiel.reservation_annulee", "Réservation annulée")); closeDialog(); },
      onError: (e) => toast.error(tr("materiel.annulation_impossible", "Annulation impossible"), getErrorMessage(e)),
    });

  const actions: ReactNode[] = [];
  if (canValidate && r.statut === "demandee") {
    actions.push(
      <Button key="reject" variant="secondary" icon={<X size={16} aria-hidden />} onClick={() => setDialog("reject")}>{tr("materiel.refuser", "Refuser")}</Button>,
      <Button key="approve" icon={<Check size={16} aria-hidden />} onClick={() => setDialog("approve")}>{tr("materiel.valider", "Valider")}</Button>,
    );
  }
  if (canValidate && r.statut === "validee") {
    actions.push(<Button key="out" icon={<LogOut size={16} aria-hidden />} onClick={() => setDialog("depart")}>{tr("materiel.sortir_le_materiel", "Sortir le matériel")}</Button>);
  }
  if (canValidate && r.statut === "en_cours") {
    actions.push(<Button key="in" icon={<LogIn size={16} aria-hidden />} onClick={() => setDialog("retour")}>{tr("materiel.retour_du_materiel", "Retour du matériel")}</Button>);
  }
  if (canCancel) {
    actions.unshift(
      <Button key="cancel" variant="ghost" icon={<Ban size={16} aria-hidden />} onClick={() => setDialog("cancel")}>{tr("materiel.annuler_la_reservation", "Annuler la réservation")}</Button>,
    );
  }

  const depart = r.checklists.find((c) => c.type_checklist === "depart");
  const retour = r.checklists.find((c) => c.type_checklist === "retour");

  return (
    <>
      <PageHeader
        back={{ href: "/admin/materiel?tab=reservations", label: tr("materiel.reservations", "Réservations") }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {r.equipement_nom}
            <StatusBadge kind="reservation" value={r.statut} />
            <LateBadge late={r.est_en_retard} />
          </span>
        }
        description={fmtPeriod(r.date_debut, r.date_fin)}
        actions={actions.length ? actions : undefined}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title={tr("materiel.details", "Détails")}>
            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <Info label={tr("materiel.equipement", "Équipement")}>
                <Link href={`/admin/materiel/${r.equipement}`} className="font-medium text-accent-fg hover:underline">{r.equipement_nom}</Link>
                {r.equipement_reference && <span className="ml-2 font-mono text-xs text-fg-subtle">{r.equipement_reference}</span>}
              </Info>
              <Info label={tr("materiel.demandeur", "Demandeur")}>{r.demandeur_nom || "—"}</Info>
              <Info label={tr("materiel.debut_prevu", "Début prévu")}>{fmtDateTime(r.date_debut)}</Info>
              <Info label={tr("materiel.fin_prevue", "Fin prévue")}>
                <span className={r.est_en_retard ? "text-danger" : undefined}>{fmtDateTime(r.date_fin)}</span>
              </Info>
              <Info label={tr("materiel.sortie_reelle", "Sortie réelle")}>{fmtDateTime(r.date_sortie_reelle)}</Info>
              <Info label={tr("materiel.retour_reel", "Retour réel")}>{fmtDateTime(r.date_retour_reelle)}</Info>
              <Info label={tr("materiel.mission", "Mission")}>
                {r.mission_reference ? (
                  <span className="font-mono text-xs">{r.mission_reference}</span>
                ) : (
                  "—"
                )}
              </Info>
              <Info label={tr("materiel.validee_par", "Validée par")}>
                {r.valide_par_nom ? `${r.valide_par_nom}${r.date_validation ? ` · ${fmtDateTime(r.date_validation)}` : ""}` : "—"}
              </Info>
              <Info label={tr("materiel.motif", "Motif")} className="sm:col-span-2">
                {r.motif ? <span className="whitespace-pre-line">{r.motif}</span> : <span className="text-fg-subtle">{tr("materiel.aucun_motif_indique", "Aucun motif indiqué.")}</span>}
              </Info>
              {r.statut === "refusee" && (
                <Info label={tr("materiel.motif_du_refus", "Motif du refus")} className="sm:col-span-2">
                  <span className="whitespace-pre-line text-danger">{r.motif_refus || tr("materiel.aucun_motif_indique", "Aucun motif indiqué.")}</span>
                </Info>
              )}
            </dl>
          </Card>

          <Card title={tr("materiel.checklists", "Checklists")} description={tr("materiel.etat_constate_au_depart_et_au_retour", "État constaté au départ et au retour du matériel.")}>
            {r.checklists.length === 0 ? (
              <EmptyState
                className="py-6"
                icon={<ClipboardList size={22} />}
                title={tr("materiel.aucune_checklist", "Aucune checklist")}
                description={tr("materiel.la_checklist_de_depart_est_remplie_a", "La checklist de départ est remplie à la sortie du matériel, celle de retour à sa réception.")}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {[depart, retour].map((c) =>
                  c ? (
                    <div key={c.id_checklist} className="rounded-lg border border-border bg-surface-2 p-4">
                      <ChecklistSummary checklist={c} />
                      <div className="mt-3 flex justify-end empty:hidden">
                        <ChecklistDeleteButton checklist={c} statut={r.statut} />
                      </div>
                    </div>
                  ) : null,
                )}
              </div>
            )}
          </Card>
        </div>

        <Card title={tr("materiel.suivi", "Suivi")} className="h-fit">
          <ReservationTimeline reservation={r} />
        </Card>
      </div>

      <ConfirmDialog
        open={dialog === "approve"}
        onClose={closeDialog}
        onConfirm={onApprove}
        loading={approve.isPending}
        title={tr("materiel.valider_la_reservation", "Valider la réservation ?")}
        message={tr("materiel.x_sera_reserve_pour_x_du_x_au_x", { equipement_nom: r.equipement_nom, v: r.demandeur_nom || tr("materiel.le_demandeur", "le demandeur"), date_debut: fmtDateTime(r.date_debut), date_fin: fmtDateTime(r.date_fin) }, "{equipement_nom} sera réservé pour {v} du {date_debut} au {date_fin}.")}
        confirmLabel={tr("materiel.valider", "Valider")}
      />

      <ConfirmDialog
        open={dialog === "reject"}
        onClose={closeDialog}
        onConfirm={onReject}
        loading={reject.isPending}
        tone="danger"
        title={tr("materiel.refuser_la_reservation", "Refuser la réservation ?")}
        message={tr("materiel.le_demandeur_verra_le_motif_du_refus", "Le demandeur verra le motif du refus.")}
        confirmLabel={tr("materiel.refuser", "Refuser")}
      >
        <Field label={tr("materiel.motif_du_refus", "Motif du refus")} hint={tr("materiel.facultatif_mais_recommande", "Facultatif mais recommandé.")}>
          <Textarea value={motifRefus} onChange={(e) => setMotifRefus(e.target.value)} rows={3} maxLength={2000} />
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "cancel"}
        onClose={closeDialog}
        onConfirm={onCancel}
        loading={cancel.isPending}
        tone="danger"
        title={tr("materiel.annuler_la_reservation_2", "Annuler la réservation ?")}
        message={
          r.statut === "validee" || r.statut === "en_cours"
            ? tr("materiel.l_equipement_sera_libere_et", "L’équipement sera libéré et redeviendra disponible. Cette action est définitive.")
            : tr("materiel.cette_action_est_definitive", "Cette action est définitive.")
        }
        confirmLabel={tr("materiel.annuler_la_reservation", "Annuler la réservation")}
        cancelLabel={tr("materiel.retour", "Retour")}
      />

      {(dialog === "depart" || dialog === "retour") && (
        <ChecklistDialog open onClose={closeDialog} reservation={r} type={dialog} />
      )}
    </>
  );
}

function Info({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium uppercase tracking-wide text-fg-subtle">{label}</dt>
      <dd className="mt-1 text-fg">{children}</dd>
    </div>
  );
}
