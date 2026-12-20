"use client";
import { useState } from "react";
import { Check, Trash2, X } from "lucide-react";
import { Button, ConfirmDialog, StatusBadge, useToast } from "@/components/materiel/ui";
import { getErrorMessage } from "@/lib/materiel/api";
import type { Checklist, ReservationStatut } from "@/lib/materiel/api/materiel";
import { fmtDateTime } from "@/lib/materiel/format";
import { PERM } from "@/lib/materiel/permissions";
import { useDeleteChecklist, usePermissions } from "@/lib/materiel/queries";
import { tr } from "@/lib/i18n-core";

/** Contenu d'une checklist : état, accessoires, remarques, photos, auteur. */
export function ChecklistSummary({ checklist: c }: { checklist: Checklist }) {
  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge kind="checklistType" value={c.type_checklist} />
        <StatusBadge kind="checklistEtat" value={c.etat_general} />
      </div>
      <p className="flex items-center gap-2 text-fg">
        {c.accessoires_rendus ? (
          <><Check size={16} aria-hidden className="text-success" /> {tr("materiel.accessoires_complets", "Accessoires complets")}</>
        ) : (
          <><X size={16} aria-hidden className="text-danger" /> {tr("materiel.accessoires_manquants", "Accessoires manquants")}</>
        )}
      </p>
      {c.remarques ? (
        <p className="whitespace-pre-line text-fg-muted">{c.remarques}</p>
      ) : (
        <p className="text-fg-subtle">{tr("materiel.aucune_remarque", "Aucune remarque.")}</p>
      )}
      {c.photos?.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {c.photos.map((url, i) => (
            <li key={url + i}>
              <a href={url} target="_blank" rel="noreferrer" className="text-accent-fg hover:underline">{tr("materiel.photo_x", { v: i + 1 }, "Photo {v}")}</a>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-fg-subtle">
        {fmtDateTime(c.date_checklist)}
        {c.realise_par_nom ? tr("materiel.par_x_3", { realise_par_nom: c.realise_par_nom }, "· par {realise_par_nom}") : ""}
      </p>
    </div>
  );
}

/**
 * Suppression d'une checklist (permission equipment.validate_reservation), pour corriger une saisie.
 * Proposée seulement tant qu'elle peut être refaite : départ avant la sortie (`validee`),
 * retour avant la clôture (`en_cours`). Ensuite, elle fait partie de l'historique.
 */
export function ChecklistDeleteButton({ checklist: c, statut }: { checklist: Checklist; statut: ReservationStatut }) {
  const { can } = usePermissions();
  const toast = useToast();
  const del = useDeleteChecklist();
  const [open, setOpen] = useState(false);

  const redoable = (c.type_checklist === "depart" && statut === "validee") || (c.type_checklist === "retour" && statut === "en_cours");
  if (!can(PERM.VALIDATE_RESERVATION) || !redoable) return null;

  const label = c.type_checklist === "depart" ? tr("materiel.de_depart", "de départ") : tr("materiel.de_retour", "de retour");
  const confirm = () =>
    del.mutate({ id: c.id_checklist, reservation: c.reservation }, {
      onSuccess: () => {
        setOpen(false);
        toast.success(tr("materiel.checklist_x_supprimee", { label }, "Checklist {label} supprimée"), tr("materiel.elle_sera_a_remplir_de_nouveau", "Elle sera à remplir de nouveau."));
      },
      onError: (e) => toast.error(tr("materiel.suppression_impossible", "Suppression impossible"), getErrorMessage(e)),
    });

  return (
    <>
      <Button size="sm" variant="ghost" icon={<Trash2 size={14} aria-hidden />} onClick={() => setOpen(true)}>
        {tr("materiel.supprimer", "Supprimer")}</Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        loading={del.isPending}
        tone="danger"
        title={tr("materiel.supprimer_la_checklist_x", { label }, "Supprimer la checklist {label} ?")}
        confirmLabel={tr("materiel.supprimer", "Supprimer")}
        message={tr("materiel.la_checklist_x_sera_definitivement", { label, v: c.type_checklist === "depart" ? tr("materiel.sortie_materiel", "sortie") : tr("materiel.retour_materiel", "réception") }, "La checklist {label} sera définitivement supprimée. Elle vous sera redemandée à la prochaine {v} du matériel.")}
      />
    </>
  );
}
