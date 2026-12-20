"use client";
import { useState, type FormEvent } from "react";
import { Button, Field, Input, Modal, Textarea, useToast } from "@/components/materiel/ui";
import { ApiError, getErrorMessage } from "@/lib/materiel/api";
import { useCreateDepartement } from "@/lib/materiel/queries";
import { tr } from "@/lib/i18n-core";

type Props = {
  open: boolean;
  onClose: () => void;
  siteId: string;
  siteNom: string;
};

const FORM_ID = "departement-form";

export function DepartementFormModal({ open, onClose, siteId, siteNom }: Props) {
  const create = useCreateDepartement(siteId);
  const pending = create.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!pending}
      title={tr("materiel.nouveau_departement", "Nouveau département")}
      description={tr("materiel.rattache_au_site_x", { siteNom }, "Rattaché au site « {siteNom} »")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {tr("materiel.annuler", "Annuler")}</Button>
          <Button type="submit" form={FORM_ID} loading={pending}>
            {tr("materiel.creer_le_departement", "Créer le département")}</Button>
        </>
      }
    >
      {open && (
        <DepartementForm
          siteId={siteId}
          onDone={onClose}
          create={create}
        />
      )}
    </Modal>
  );
}

function DepartementForm({
  siteId,
  onDone,
  create,
}: {
  siteId: string;
  onDone: () => void;
  create: ReturnType<typeof useCreateDepartement>;
}) {
  const toast = useToast();
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [genericError, setGenericError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setGenericError(null);
    setFields({});

    const trimmedNom = nom.trim();
    if (!trimmedNom) {
      setFields({ nom: [tr("materiel.le_nom_du_departement_est_obligatoire", "Le nom du département est obligatoire.")] });
      return;
    }

    create.mutate(
      {
        site: siteId,
        nom: trimmedNom,
        description: description.trim(),
      },
      {
        onSuccess: (dept) => {
          toast.success(tr("materiel.departement_cree", "Département créé"), dept.nom);
          onDone();
        },
        onError: (err) => {
          if (err instanceof ApiError && err.fields) {
            setFields(err.fields);
          } else {
            setGenericError(getErrorMessage(err));
          }
        },
      },
    );
  };

  return (
    <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-4">
      {genericError && (
        <div className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger-fg" role="alert">
          {genericError}
        </div>
      )}

      <Field label={tr("materiel.nom_du_departement", "Nom du département")} required error={fields.nom?.[0]}>
        <Input
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          placeholder={tr("materiel.ex_audiovisuel_post_production_regie", "Ex : Audiovisuel, Post-production, Régie...")}
          autoFocus
        />
      </Field>

      <Field label={tr("materiel.description", "Description")} error={fields.description?.[0]}>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={tr("materiel.activites_et_responsabilites_du", "Activités et responsabilités du département...")}
          rows={3}
        />
      </Field>
    </form>
  );
}
