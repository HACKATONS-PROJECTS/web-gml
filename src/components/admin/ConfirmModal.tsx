"use client";
import { tr } from "@/lib/i18n-core";

import React, { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import Modal from "@/components/admin/Modal";
import { getErrorMessage } from "@/lib/api/client";

export interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  /** Action confirmée : la modale reste ouverte et affiche l'erreur si la promesse échoue. */
  onConfirm: () => Promise<unknown> | void;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

/** Remplace window.confirm() : confirmation d'une action sensible (suppression…) dans le format de modal commun. */
export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  danger = true,
}: ConfirmModalProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setError("");
      setPending(false);
    }
  }, [open]);

  const confirm = async () => {
    setPending(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      icon={<AlertTriangle size={18} />}
      size="sm"
      footer={
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost !w-auto text-xs">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={pending}
            className={danger ? "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60" : "btn text-xs"}
          >
            {pending ? tr("modal.wait") : confirmLabel}
          </button>
        </div>
      }
    >
      <div className="space-y-3 text-sm text-ink">
        <div>{message}</div>
        {error && (
          <p role="alert" className="rounded border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
