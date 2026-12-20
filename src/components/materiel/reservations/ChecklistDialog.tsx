"use client";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button, Field, Modal, Select, Textarea, useToast } from "@/components/materiel/ui";
import { getErrorMessage } from "@/lib/materiel/api";
import type { Checklist, ChecklistEtatGeneral, ChecklistType, ReservationDetail } from "@/lib/materiel/api/materiel";
import { useCheckInReservation, useCheckOutReservation, useCreateChecklist } from "@/lib/materiel/queries";
import { options } from "@/lib/materiel/status";
import { ChecklistSummary } from "./ChecklistCard";
import { tr } from "@/lib/i18n-core";

const ETAT_OPTIONS = options("checklistEtat");

const COPY: Record<ChecklistType, { title: string; description: string; confirm: string; done: string; accessoires: string }> = {
  depart: {
    get title() { return tr("materiel.sortir_le_materiel", "Sortir le matériel"); },
    get description() { return tr("materiel.constatez_l_etat_de_l_equipement", "Constatez l’état de l’équipement avant sa remise au demandeur."); },
    get confirm() { return tr("materiel.enregistrer_et_sortir", "Enregistrer et sortir"); },
    get done() { return tr("materiel.materiel_sorti", "Matériel sorti"); },
    get accessoires() { return tr("materiel.tous_les_accessoires_sont_presents", "Tous les accessoires sont présents"); },
  },
  retour: {
    get title() { return tr("materiel.retour_du_materiel", "Retour du matériel"); },
    get description() { return tr("materiel.constatez_l_etat_de_l_equipement_a", "Constatez l’état de l’équipement à son retour."); },
    get confirm() { return tr("materiel.enregistrer_et_receptionner", "Enregistrer et réceptionner"); },
    get done() { return tr("materiel.retour_enregistre", "Retour enregistré"); },
    get accessoires() { return tr("materiel.tous_les_accessoires_ont_ete_rendus", "Tous les accessoires ont été rendus"); },
  },
};

type Props = {
  open: boolean;
  onClose: () => void;
  reservation: ReservationDetail;
  type: ChecklistType;
};

/**
 * Checklist (départ ou retour) puis action de workflow (check-out / check-in).
 * Une seule checklist par (réservation, type) côté backend : si elle existe déjà, on ne la recrée pas.
 */
export function ChecklistDialog({ open, onClose, reservation, type }: Props) {
  const toast = useToast();
  const copy = COPY[type];
  const createChecklist = useCreateChecklist();
  const checkOut = useCheckOutReservation();
  const checkIn = useCheckInReservation();
  const workflow = type === "depart" ? checkOut : checkIn;

  const [etat, setEtat] = useState<ChecklistEtatGeneral>("bon");
  const [accessoires, setAccessoires] = useState(true);
  const [remarques, setRemarques] = useState("");
  // Checklist créée pendant cette ouverture (si le check-out/in échoue ensuite, on ne la recrée pas au nouvel essai).
  const [created, setCreated] = useState<Checklist | null>(null);

  const existing = reservation.checklists.find((c) => c.type_checklist === type) ?? created;
  const busy = createChecklist.isPending || workflow.isPending;

  function reset() {
    setEtat("bon");
    setAccessoires(true);
    setRemarques("");
    setCreated(null);
    createChecklist.reset();
    workflow.reset();
  }

  function close() {
    if (busy) return;
    reset();
    onClose();
  }

  async function submit() {
    try {
      if (!existing) {
        const c = await createChecklist.mutateAsync({
          reservation: reservation.id_reservation,
          type_checklist: type,
          etat_general: etat,
          accessoires_rendus: accessoires,
          remarques: remarques.trim(),
        });
        setCreated(c);
      }
    } catch (e) {
      toast.error(tr("materiel.checklist_non_enregistree", "Checklist non enregistrée"), getErrorMessage(e));
      return;
    }
    try {
      await workflow.mutateAsync(reservation.id_reservation);
      toast.success(copy.done, reservation.equipement_nom);
      reset();
      onClose();
    } catch (e) {
      toast.error(type === "depart" ? tr("materiel.sortie_impossible", "Sortie impossible") : tr("materiel.retour_impossible", "Retour impossible"), getErrorMessage(e));
    }
  }

  const fieldErrors = (createChecklist.error as { fields?: Record<string, string[]> } | null)?.fields;

  return (
    <Modal
      open={open}
      onClose={close}
      title={copy.title}
      description={copy.description}
      dismissible={!busy}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={busy}>{tr("materiel.annuler", "Annuler")}</Button>
          <Button onClick={submit} loading={busy} icon={<CheckCircle2 size={16} aria-hidden />}>
            {existing ? (type === "depart" ? tr("materiel.confirmer_la_sortie", "Confirmer la sortie") : tr("materiel.confirmer_le_retour", "Confirmer le retour")) : copy.confirm}
          </Button>
        </>
      }
    >
      {existing ? (
        <div className="space-y-3">
          <p className="text-sm text-fg-muted">{tr("materiel.la_checklist_de_x_a_deja_ete", { v: type === "depart" ? tr("materiel.depart", "départ") : tr("materiel.retour_lc", "retour") }, "La checklist de {v} a déjà été enregistrée :")}</p>
          <div className="rounded-lg border border-border bg-surface-2 p-4">
            <ChecklistSummary checklist={existing} />
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          <Field label={tr("materiel.etat_general", "État général")} required error={fieldErrors?.etat_general}>
            <Select value={etat} onChange={(e) => setEtat(e.target.value as ChecklistEtatGeneral)} options={ETAT_OPTIONS} />
          </Field>
          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface-2 px-3 py-2.5 text-sm text-fg">
            <input
              type="checkbox"
              checked={accessoires}
              onChange={(e) => setAccessoires(e.target.checked)}
              className="size-4 accent-accent"
            />
            {copy.accessoires}
          </label>
          <Field label={tr("materiel.remarques", "Remarques")} error={fieldErrors?.remarques} hint={tr("materiel.rayures_pieces_manquantes", "Rayures, pièces manquantes, dysfonctionnements…")}>
            <Textarea value={remarques} onChange={(e) => setRemarques(e.target.value)} rows={3} maxLength={2000} />
          </Field>
          {fieldErrors?.non_field_errors && <p role="alert" className="text-sm text-danger">{fieldErrors.non_field_errors.join(" ")}</p>}
        </div>
      )}
    </Modal>
  );
}
