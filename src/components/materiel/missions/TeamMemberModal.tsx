"use client";
import { useState, type FormEvent } from "react";
import { Button, Field, Modal, Select, useToast } from "@/components/materiel/ui";
import { ApiError, getErrorMessage } from "@/lib/materiel/api";
import { useAddTeamMember, usePermissions, useUsers } from "@/lib/materiel/queries";
import { ROLE_MISSION, type RoleMission } from "@/lib/materiel/status";
import { tr } from "@/lib/i18n-core";

type Props = {
  open: boolean;
  onClose: () => void;
  missionId: string;
  missionReference: string;
  existingMemberIds: string[];
};

const FORM_ID = "team-member-form";

export function TeamMemberModal({
  open,
  onClose,
  missionId,
  missionReference,
  existingMemberIds,
}: Props) {
  const addMember = useAddTeamMember(missionId);
  const toast = useToast();
  const { can } = usePermissions();

  const canViewUsers = can("users.view");
  const usersQuery = useUsers({ enabled: open && canViewUsers });

  const [utilisateur, setUtilisateur] = useState("");
  const [role, setRole] = useState<RoleMission>("photographe");
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [genericError, setGenericError] = useState<string | null>(null);

  const availableUsers = (usersQuery.data ?? []).filter(
    (u) => !existingMemberIds.includes(String(u.id_utilisateur)),
  );

  const userOptions = [
    { value: "", label: tr("materiel.selectionner_un_collaborateur", "Sélectionner un collaborateur...") },
    ...availableUsers.map((u) => ({
      value: String(u.id_utilisateur),
      label: `${u.prenom} ${u.nom} (${u.email})`,
    })),
  ];

  const roleOptions = Object.entries(ROLE_MISSION).map(([val, meta]) => ({
    value: val,
    label: meta.label,
  }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setGenericError(null);
    setFields({});

    if (!utilisateur) {
      setFields({ utilisateur: [tr("materiel.veuillez_choisir_un_collaborateur", "Veuillez choisir un collaborateur.")] });
      return;
    }

    addMember.mutate(
      { utilisateur, role },
      {
        onSuccess: () => {
          toast.success(tr("materiel.membre_affecte_a_l_equipe", "Membre affecté à l'équipe"), `Mission ${missionReference}`);
          onClose();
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

  const pending = addMember.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!pending}
      title={tr("materiel.ajouter_un_membre_a_l_equipe", "Ajouter un membre à l'équipe")}
      description={tr("materiel.mission_x_2", { missionReference }, "Mission [{missionReference}]")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {tr("materiel.annuler", "Annuler")}</Button>
          <Button type="submit" form={FORM_ID} loading={pending}>
            {tr("materiel.affecter_a_la_mission", "Affecter à la mission")}</Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-4">
        {genericError && (
          <div className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger-fg" role="alert">
            {genericError}
          </div>
        )}

        <Field label={tr("materiel.collaborateur", "Collaborateur")} required error={fields.utilisateur?.[0]}>
          <Select
            value={utilisateur}
            onChange={(e) => setUtilisateur(e.target.value)}
            options={userOptions}
            disabled={usersQuery.isPending}
          />
        </Field>

        <Field label={tr("materiel.role_dans_la_mission", "Rôle dans la mission")} required error={fields.role?.[0]}>
          <Select
            value={role}
            onChange={(e) => setRole(e.target.value as RoleMission)}
            options={roleOptions}
          />
        </Field>
      </form>
    </Modal>
  );
}
