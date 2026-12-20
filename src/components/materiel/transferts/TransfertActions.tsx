"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PackageCheck, Trash2, Truck } from "lucide-react";
import { Button, ConfirmDialog, useToast, type ButtonSize } from "@/components/materiel/ui";
import { getErrorMessage } from "@/lib/materiel/api";
import type { Transfert } from "@/lib/materiel/api/materiel";
import { PERM } from "@/lib/materiel/permissions";
import { useDeleteTransfert, usePermissions, useReceiveTransfert, useTransitTransfert } from "@/lib/materiel/queries";
import { tr } from "@/lib/i18n-core";

type Action = "transit" | "receive";

/**
 * Actions de workflow d'un transfert (permission equipment.validate_reservation) :
 * « Mettre en transit » sur `demande`, « Confirmer la réception » sur `en_transit`.
 * `annule` / `recu` : aucune action.
 */
export function TransfertActions({ transfert, size = "md", onDone }: { transfert: Transfert; size?: ButtonSize; onDone?: () => void }) {
  const { can } = usePermissions();
  const toast = useToast();
  const transit = useTransitTransfert();
  const receive = useReceiveTransfert();
  const [open, setOpen] = useState<Action | null>(null);

  if (!can(PERM.VALIDATE_RESERVATION)) return null;
  const action: Action | null = transfert.statut === "demande" ? "transit" : transfert.statut === "en_transit" ? "receive" : null;
  if (!action) return null;

  const pending = transit.isPending || receive.isPending;
  const confirm = () => {
    const mutation = open === "transit" ? transit : receive;
    mutation.mutate(transfert.id_transfert, {
      onSuccess: () => {
        setOpen(null);
        if (open === "transit") toast.success(tr("materiel.transfert_mis_en_transit", "Transfert mis en transit"), transfert.equipement_nom);
        else toast.success(tr("materiel.reception_confirmee", "Réception confirmée"), tr("materiel.x_est_desormais_sur_v", { equipement_nom: transfert.equipement_nom, v: transfert.site_destination_nom ? tr("materiel.le_site_x", { nom: transfert.site_destination_nom }, "le site {nom}") : tr("materiel.le_site_de_destination", "le site de destination") }, "{equipement_nom} est désormais sur {v}."));
        onDone?.();
      },
      onError: (e) => toast.error(open === "transit" ? tr("materiel.mise_en_transit_impossible", "Mise en transit impossible") : tr("materiel.reception_impossible", "Réception impossible"), getErrorMessage(e)),
    });
  };

  return (
    <>
      {action === "transit" ? (
        <Button size={size} variant="secondary" icon={<Truck size={16} aria-hidden />} onClick={(e) => { e.stopPropagation(); setOpen("transit"); }}>
          {tr("materiel.mettre_en_transit", "Mettre en transit")}</Button>
      ) : (
        <Button size={size} icon={<PackageCheck size={16} aria-hidden />} onClick={(e) => { e.stopPropagation(); setOpen("receive"); }}>
          {tr("materiel.confirmer_la_reception", "Confirmer la réception")}</Button>
      )}

      <ConfirmDialog
        open={open === "transit"}
        onClose={() => setOpen(null)}
        onConfirm={confirm}
        loading={pending}
        title={tr("materiel.mettre_en_transit_2", "Mettre en transit ?")}
        confirmLabel={tr("materiel.mettre_en_transit", "Mettre en transit")}
        message={
          <>
            <strong className="text-fg">{transfert.equipement_nom}</strong> {tr("materiel.quitte", "quitte")}<strong className="text-fg">{transfert.site_origine_nom ?? tr("materiel.le_site_d_origine", "le site d’origine")}</strong> {tr("materiel.pour", "pour")}<strong className="text-fg">{transfert.site_destination_nom ?? "le site de destination"}</strong>{tr("materiel.vous_serez_enregistre_comme", ". Vous serez enregistré comme validateur du transfert.")}</>
        }
      />
      <ConfirmDialog
        open={open === "receive"}
        onClose={() => setOpen(null)}
        onConfirm={confirm}
        loading={pending}
        title={tr("materiel.confirmer_la_reception_2", "Confirmer la réception ?")}
        confirmLabel={tr("materiel.confirmer_la_reception", "Confirmer la réception")}
        message={
          <>
            {tr("materiel.confirmez_que", "Confirmez que")}{" "}<strong className="text-fg">{transfert.equipement_nom}</strong> {tr("materiel.est_bien_arrive_l_equipement_sera", "est bien arrivé. L’équipement sera rattaché au site")}<strong className="text-fg">{transfert.site_destination_nom ?? "de destination"}</strong> {tr("materiel.il_quittera_l_inventaire_de", ": il quittera l’inventaire de")}<strong className="text-fg">{transfert.site_origine_nom ?? tr("materiel.son_site_d_origine", "son site d’origine")}</strong>{tr("materiel.cette_action_est_definitive_2", ". Cette action est définitive.")}</>
        }
      />
    </>
  );
}

/**
 * Suppression d'une demande de transfert (permission equipment.transfers).
 * Proposée uniquement au statut `demande` : un transfert parti ou reçu fait partie de l'historique de l'équipement.
 * Le backend n'a pas d'action « annuler » : la suppression est le seul moyen d'abandonner une demande.
 */
export function TransfertDeleteButton({ transfert }: { transfert: Transfert }) {
  const { can } = usePermissions();
  const toast = useToast();
  const router = useRouter();
  const del = useDeleteTransfert();
  const [open, setOpen] = useState(false);

  if (!can(PERM.TRANSFERS) || transfert.statut !== "demande") return null;

  const confirm = () =>
    del.mutate(transfert.id_transfert, {
      onSuccess: () => {
        setOpen(false);
        toast.success(tr("materiel.demande_de_transfert_supprimee", "Demande de transfert supprimée"), transfert.equipement_nom);
        router.push("/admin/materiel?tab=transferts");
      },
      onError: (e) => toast.error(tr("materiel.suppression_impossible", "Suppression impossible"), getErrorMessage(e)),
    });

  return (
    <>
      <Button variant="danger" icon={<Trash2 size={16} aria-hidden />} onClick={() => setOpen(true)}>
        {tr("materiel.supprimer", "Supprimer")}</Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        loading={del.isPending}
        tone="danger"
        title={tr("materiel.supprimer_la_demande_de_transfert", "Supprimer la demande de transfert ?")}
        confirmLabel={tr("materiel.supprimer", "Supprimer")}
        message={
          <>
            {tr("materiel.la_demande_de_transfert_de", "La demande de transfert de")}{" "}<strong className="text-fg">{transfert.equipement_nom}</strong> {tr("materiel.vers", "vers")}<strong className="text-fg">{transfert.site_destination_nom ?? "le site de destination"}</strong> {tr("materiel.sera_definitivement_supprimee_l", "sera définitivement supprimée. L’équipement reste sur son site actuel.")}</>
        }
      />
    </>
  );
}
