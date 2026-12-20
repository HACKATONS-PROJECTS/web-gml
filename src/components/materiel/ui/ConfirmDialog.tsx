"use client";
import type { ReactNode } from "react";
import { Button } from "./Button";
import { Modal } from "./Modal";

export type ConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: ReactNode;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger = bouton rouge (suppression, refus…). */
  tone?: "primary" | "danger";
  /** Action en cours : spinner, fermeture bloquée. */
  loading?: boolean;
  /** Contenu additionnel (ex. champ « motif »). */
  children?: ReactNode;
};

/** Confirmation d'une action. Ne se ferme pas tout seul : appeler onClose dans le onSuccess de la mutation. */
export function ConfirmDialog({
  open, onClose, onConfirm, title, message, confirmLabel = "Confirmer", cancelLabel = "Annuler", tone = "primary", loading, children,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={message}
      size="sm"
      dismissible={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>{cancelLabel}</Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
