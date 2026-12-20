"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  Compass,
  ExternalLink,
  MapPin,
  Package,
  PackageX,
  Pencil,
  RefreshCw,
  Trash2,
  UserPlus,
  Users2,
} from "lucide-react";
import {
  Button,
  buttonClasses,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
  StatusBadge,
  useToast,
  type Column,
} from "@/components/materiel/ui";
import {
  ApiError,
  getErrorMessage,
  type MissionEquipementReserve,
  type MissionTeamMember,
} from "@/lib/materiel/api";
import { fmtDate, fmtDateTime, fmtNumber, trn } from "@/lib/materiel/format";
import { PERM } from "@/lib/materiel/permissions";
import {
  useDeleteMission,
  useMission,
  usePermissions,
  useRemoveTeamMember,
} from "@/lib/materiel/queries";
import { MissionFormModal } from "./MissionFormModal";
import { MissionStatusModal } from "./MissionStatusModal";
import { TeamMemberModal } from "./TeamMemberModal";
import { tr } from "@/lib/i18n-core";

type Tab = "overview" | "materiel" | "equipe";

export function MissionDetail({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { can } = usePermissions();

  const canEdit = can(PERM.MISSIONS_EDIT);
  const canDelete = can(PERM.MISSIONS_DELETE);
  const canUpdateStatus = can(PERM.MISSIONS_UPDATE_STATUS);
  const canAssignTeam = can(PERM.MISSIONS_ASSIGN_TEAM);

  const missionQuery = useMission(id);
  const removeMission = useDeleteMission();
  const removeMember = useRemoveTeamMember(id);

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [statusOpen, setStatusOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<MissionTeamMember | null>(null);

  if (missionQuery.isPending) {
    return (
      <div className="space-y-6" aria-busy>
        <Skeleton className="h-8 w-72" />
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-card" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-card" />
      </div>
    );
  }

  if (missionQuery.isError) {
    if (missionQuery.error instanceof ApiError && missionQuery.error.status === 404) {
      return (
        <EmptyState
          icon={<PackageX size={24} />}
          title={tr("materiel.mission_introuvable", "Mission introuvable")}
          description={tr("materiel.cette_mission_n_existe_pas_ou_a_ete", "Cette mission n'existe pas ou a été supprimée.")}
          action={
            <Link href="/materiel/missions" className={buttonClasses("secondary")}>
              {tr("materiel.retour_a_la_liste_des_missions", "Retour à la liste des missions")}</Link>
          }
        />
      );
    }
    return (
      <ErrorState
        message={getErrorMessage(missionQuery.error)}
        onRetry={() => missionQuery.refetch()}
        retrying={missionQuery.isFetching}
      />
    );
  }

  const m = missionQuery.data;
  const equipe = m.equipe ?? [];
  const equipements = m.equipements_reserves ?? [];

  const hasGps = Boolean(m.localisation?.latitude && m.localisation?.longitude);
  const mapsUrl = hasGps
    ? `https://www.google.com/maps?q=${m.localisation?.latitude},${m.localisation?.longitude}`
    : null;

  const handleDeleteMission = () => {
    removeMission.mutate(m.id_mission, {
      onSuccess: () => {
        toast.success(tr("materiel.mission_supprimee", "Mission supprimée"), m.reference);
        router.push("/materiel/missions");
      },
      onError: (e) => toast.error(tr("materiel.suppression_impossible", "Suppression impossible"), getErrorMessage(e)),
    });
  };

  const handleRemoveMember = () => {
    if (!memberToRemove) return;
    const name = memberToRemove.utilisateur_nom;
    removeMember.mutate(memberToRemove.id_affectation, {
      onSuccess: () => {
        toast.success(tr("materiel.membre_retire_de_l_equipe", "Membre retiré de l'équipe"), name);
        setMemberToRemove(null);
      },
      onError: (e) => toast.error(tr("materiel.retrait_impossible", "Retrait impossible"), getErrorMessage(e)),
    });
  };

  const equipColumns: Column<MissionEquipementReserve>[] = [
    {
      key: "nom",
      header: tr("materiel.equipement", "Équipement"),
      cell: (e) => (
        <div className="min-w-0">
          <Link
            href={`/materiel/equipements/${e.id_equipement}`}
            className="font-medium text-fg hover:text-accent-fg hover:underline"
          >
            {e.nom}
          </Link>
          <p className="font-mono text-xs text-fg-subtle">{e.reference}</p>
        </div>
      ),
    },
    {
      key: "categorie",
      header: tr("materiel.categorie", "Catégorie"),
      cell: (e) => e.categorie_nom || "—",
    },
    {
      key: "statut",
      header: tr("materiel.statut_reservation", "Statut réservation"),
      cell: (e) => <StatusBadge kind="reservation" value={e.statut} />,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (e) => (
        <Link
          href={`/materiel/reservations/${e.id_reservation}`}
          className="text-xs font-medium text-accent-fg hover:underline"
        >
          {tr("materiel.fiche_reservation", "Fiche réservation →")}</Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={m.titre}
        description={tr("materiel.reference_x_2", { reference: m.reference }, "Référence : {reference}")}
        back={{ href: "/materiel/missions", label: tr("materiel.toutes_les_missions", "Toutes les missions") }}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canUpdateStatus && (
              <Button
                variant="primary"
                icon={<RefreshCw size={14} aria-hidden />}
                onClick={() => setStatusOpen(true)}
              >
                {tr("materiel.changer_de_statut", "Changer de statut")}</Button>
            )}
            {canEdit && (
              <Button
                variant="secondary"
                icon={<Pencil size={14} aria-hidden />}
                onClick={() => setEditOpen(true)}
              >
                {tr("materiel.modifier", "Modifier")}</Button>
            )}
            {canDelete && (
              <Button
                variant="secondary"
                icon={<Trash2 size={14} aria-hidden />}
                onClick={() => setDeleteOpen(true)}
                className="text-danger-fg hover:bg-danger-soft hover:text-danger-fg"
              >
                {tr("materiel.supprimer", "Supprimer")}</Button>
            )}
          </div>
        }
      />

      {/* Résumé haut */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-fg-subtle">{tr("materiel.statut_prestation", "Statut & Prestation")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge kind="mission" value={m.statut} />
            <StatusBadge kind="prestation" value={m.type_prestation} />
          </div>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-fg-subtle">{tr("materiel.client_rattache", "Client rattaché")}</p>
          <p className="mt-1 text-base font-semibold text-fg truncate">
            {m.client_nom || tr("materiel.client_interne_non_specifie", "Client interne / Non spécifié")}
          </p>
          {m.projet_nom && (
            <p className="text-xs text-fg-subtle truncate">{tr("materiel.projet_x", { projet_nom: m.projet_nom }, "Projet : {projet_nom}")}</p>
          )}
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-fg-subtle">{tr("materiel.site_rattachement", "Site / Rattachement")}</p>
          <div className="mt-1">
            {m.site ? (
              <Link
                href={`/materiel/sites/${m.site}`}
                className="text-sm font-semibold text-accent-fg hover:underline truncate block"
              >
                {m.site_nom}
              </Link>
            ) : (
              <p className="text-sm font-semibold text-fg">{tr("materiel.aucun_site", "Aucun site")}</p>
            )}
            {m.departement_nom && (
              <p className="text-xs text-fg-subtle">{tr("materiel.dep_x", { departement_nom: m.departement_nom }, "Dép. : {departement_nom}")}</p>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-fg-subtle">{tr("materiel.responsable", "Responsable")}</p>
          <p className="mt-1 text-base font-semibold text-fg truncate">
            {m.responsable_nom || tr("materiel.non_designe", "Non désigné")}
          </p>
          <p className="text-xs text-fg-subtle">
            {trn(equipe.length, "materiel.n_membres_equipe", "{n} membre dans l’équipe", "{n} membres dans l’équipe")}</p>
        </Card>
      </div>

      {/* Onglets */}
      <div className="mb-6 border-b border-border">
        <div className="flex gap-4">
          {(
            [
              { id: "overview", label: tr("materiel.vue_d_ensemble_planning", "Vue d'ensemble & Planning") },
              { id: "materiel", label: tr("materiel.materiel_reserve_x", { length: fmtNumber(equipements.length) }, "Matériel réservé ({length})") },
              { id: "equipe", label: tr("materiel.equipe_de_mission_x", { length: fmtNumber(equipe.length) }, "Équipe de mission ({length})") },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab.id
                  ? "border-accent-fg text-accent-fg font-semibold"
                  : "border-transparent text-fg-muted hover:text-fg"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contenu Onglet 1 : Vue d'ensemble */}
      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Bloc Planning chronologique */}
          <Card className="p-5 space-y-4">
            <h3 className="font-semibold text-fg flex items-center gap-2">
              <Clock size={18} className="text-accent-fg" />
              {tr("materiel.chronologie_de_la_mission", "Chronologie de la mission")}</h3>

            <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
              <div className="relative">
                <span className="absolute -left-6 top-1 size-2.5 rounded-full bg-surface-3 ring-4 ring-surface" />
                <p className="text-xs font-medium text-fg-subtle">{tr("materiel.heure_de_depart", "Heure de départ")}</p>
                <p className="text-sm font-medium text-fg">
                  {m.date_depart ? fmtDateTime(m.date_depart) : tr("materiel.non_precisee", "Non précisée")}
                </p>
              </div>

              <div className="relative">
                <span className="absolute -left-6 top-1 size-2.5 rounded-full bg-info ring-4 ring-surface" />
                <p className="text-xs font-medium text-fg-subtle">{tr("materiel.installation_sur_place", "Installation sur place")}</p>
                <p className="text-sm font-medium text-fg">
                  {m.date_installation ? fmtDateTime(m.date_installation) : tr("materiel.non_precisee", "Non précisée")}
                </p>
              </div>

              <div className="relative">
                <span className="absolute -left-6 top-1 size-2.5 rounded-full bg-accent-fg ring-4 ring-surface" />
                <p className="text-xs font-medium text-fg-subtle">{tr("materiel.debut_de_couverture", "Début de couverture")}</p>
                <p className="text-sm font-semibold text-fg">
                  {m.date_debut ? fmtDateTime(m.date_debut) : tr("materiel.date_non_fixee", "Date non fixée")}
                </p>
              </div>

              <div className="relative">
                <span className="absolute -left-6 top-1 size-2.5 rounded-full bg-success ring-4 ring-surface" />
                <p className="text-xs font-medium text-fg-subtle">{tr("materiel.fin_prevue", "Fin prévue")}</p>
                <p className="text-sm font-semibold text-fg">
                  {m.date_fin ? fmtDateTime(m.date_fin) : tr("materiel.date_non_fixee", "Date non fixée")}
                </p>
              </div>
            </div>
          </Card>

          {/* Bloc Lieu & Localisation */}
          <Card className="p-5 space-y-4">
            <h3 className="font-semibold text-fg flex items-center gap-2">
              <MapPin size={18} className="text-accent-fg" />
              {tr("materiel.lieu_d_apos_intervention_acces", "Lieu d’intervention & Accès")}</h3>

            <dl className="grid gap-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-fg-subtle">{tr("materiel.adresse_precise", "Adresse précise")}</dt>
                <dd className="text-fg font-medium mt-0.5 whitespace-pre-wrap">
                  {m.adresse || tr("materiel.aucune_adresse_physique_renseignee", "Aucune adresse physique renseignée.")}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-fg-subtle">{tr("materiel.indications_d_apos_acces_parking", "Indications d’accès / Parking")}</dt>
                <dd className="text-fg mt-0.5">
                  {m.indications_acces || tr("materiel.aucune_indication_particuliere", "Aucune indication particulière.")}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-fg-subtle">{tr("materiel.coordonnees_gps", "Coordonnées GPS")}</dt>
                <dd className="text-fg mt-0.5">
                  {hasGps ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs bg-surface-2 px-2.5 py-1 rounded">
                        {tr("materiel.lat_x_long_x", { latitude: m.localisation?.latitude, longitude: m.localisation?.longitude }, "Lat : {latitude} · Long : {longitude}")}</span>
                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-accent-fg hover:underline font-medium"
                        >
                          <span>{tr("materiel.itineraire_google_maps", "Itinéraire Google Maps")}</span>
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  ) : (
                    <span className="text-fg-subtle italic">{tr("materiel.coordonnees_gps_non_saisies", "Coordonnées GPS non saisies")}</span>
                  )}
                </dd>
              </div>
            </dl>
          </Card>

          {/* Bloc Consignes techniques */}
          <Card className="p-5 space-y-3">
            <h3 className="font-semibold text-fg flex items-center gap-2">
              <Compass size={18} className="text-accent-fg" />
              {tr("materiel.consignes_techniques_brief", "Consignes techniques & Brief")}</h3>
            <p className="text-sm text-fg whitespace-pre-wrap">
              {m.consignes || tr("materiel.aucune_consigne_technique_specifique", "Aucune consigne technique spécifique renseignée.")}
            </p>
          </Card>

          {/* Bloc Livrables attendus */}
          <Card className="p-5 space-y-3">
            <h3 className="font-semibold text-fg flex items-center gap-2">
              <Calendar size={18} className="text-accent-fg" />
              {tr("materiel.livrables_attendus_delais", "Livrables attendus & Délais")}</h3>
            <p className="text-sm text-fg whitespace-pre-wrap">
              {m.livrables_attendus || tr("materiel.aucun_livrable_particulier_specifie", "Aucun livrable particulier spécifié.")}
            </p>
          </Card>

          {/* Bloc Compte-rendu & Incidents (si renseignés) */}
          {(m.compte_rendu || m.incidents) && (
            <Card className="p-5 space-y-4 lg:col-span-2">
              <h3 className="font-semibold text-fg">{tr("materiel.bilan_retours_de_mission", "Bilan & Retours de mission")}</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {m.compte_rendu && (
                  <div>
                    <p className="text-xs font-medium text-fg-subtle">{tr("materiel.compte_rendu_d_apos_intervention", "Compte rendu d’intervention")}</p>
                    <p className="text-sm text-fg mt-1 whitespace-pre-wrap">{m.compte_rendu}</p>
                  </div>
                )}
                {m.incidents && (
                  <div>
                    <p className="text-xs font-medium text-danger-fg">{tr("materiel.incidents_ou_difficultes_rencontrees", "Incidents ou difficultés rencontrées")}</p>
                    <p className="text-sm text-fg mt-1 whitespace-pre-wrap">{m.incidents}</p>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Contenu Onglet 2 : Matériel réservé */}
      {activeTab === "materiel" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-fg-muted">
              {trn(equipements.length, "materiel.n_equipements_reserves_mission", "{n} équipement réservé pour cette mission.", "{n} équipements réservés pour cette mission.")}</p>
            <Link
              href={`/materiel/reservations/nouvelle?mission=${m.id_mission}`}
              className={buttonClasses("primary", "sm")}
            >
              <Package size={14} className="mr-1 inline" />
              {tr("materiel.reserver_du_materiel_supplementaire", "Réserver du matériel supplémentaire")}</Link>
          </div>

          {equipements.length === 0 ? (
            <EmptyState
              icon={<Package size={24} />}
              title={tr("materiel.aucun_materiel_reserve", "Aucun matériel réservé")}
              description={tr("materiel.aucun_equipement_de_l_inventaire_n", "Aucun équipement de l'inventaire n'est encore lié à cette mission.")}
              action={
                <Link
                  href={`/materiel/reservations/nouvelle?mission=${m.id_mission}`}
                  className={buttonClasses("primary")}
                >
                  {tr("materiel.faire_une_reservation_de_materiel", "Faire une réservation de matériel")}</Link>
              }
            />
          ) : (
            <Card>
              <DataTable
                rows={equipements}
                columns={equipColumns}
                rowKey={(e) => e.id_reservation}
              />
            </Card>
          )}
        </div>
      )}

      {/* Contenu Onglet 3 : Équipe de mission */}
      {activeTab === "equipe" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-fg-muted">
              {tr("materiel.collaborateurs_et_roles_operationnels", "Collaborateurs et rôles opérationnels affectés à la mission.")}</p>
            {canAssignTeam && (
              <Button
                size="sm"
                icon={<UserPlus size={14} aria-hidden />}
                onClick={() => setTeamModalOpen(true)}
              >
                {tr("materiel.ajouter_un_collaborateur", "Ajouter un collaborateur")}</Button>
            )}
          </div>

          {equipe.length === 0 ? (
            <EmptyState
              icon={<Users2 size={24} />}
              title={tr("materiel.equipe_non_constituee", "Équipe non constituée")}
              description={tr("materiel.aucun_collaborateur_n_est_encore", "Aucun collaborateur n'est encore affecté à cette mission.")}
              action={
                canAssignTeam ? (
                  <Button
                    icon={<UserPlus size={14} aria-hidden />}
                    onClick={() => setTeamModalOpen(true)}
                  >
                    {tr("materiel.affecter_un_premier_collaborateur", "Affecter un premier collaborateur")}</Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {equipe.map((member) => (
                <Card key={member.id_affectation} className="p-4 space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-fg truncate">
                          {member.utilisateur_nom || "Collaborateur"}
                        </p>
                        <p className="text-xs text-fg-subtle truncate">{member.utilisateur_email}</p>
                      </div>
                      <StatusBadge kind="roleMission" value={member.role} />
                    </div>

                    <p className="text-xs text-fg-subtle">
                      {tr("materiel.affecte_le_x", { date_affectation: fmtDate(member.date_affectation) }, "Affecté le {date_affectation}")}</p>
                  </div>

                  {canAssignTeam && member.role !== "responsable" && (
                    <div className="pt-2 border-t border-border-subtle flex justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setMemberToRemove(member)}
                        className="text-danger-fg hover:bg-danger-soft hover:text-danger-fg"
                        title={tr("materiel.retirer_de_l_equipe", "Retirer de l'équipe")}
                      >
                        <Trash2 size={13} className="mr-1 inline" />
                        {tr("materiel.retirer", "Retirer")}</Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Changement de Statut */}
      <MissionStatusModal
        open={statusOpen}
        onClose={() => setStatusOpen(false)}
        mission={m}
      />

      {/* Modal Modification Mission */}
      <MissionFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        mission={m}
      />

      {/* Modal Ajout Membre */}
      <TeamMemberModal
        open={teamModalOpen}
        onClose={() => setTeamModalOpen(false)}
        missionId={m.id_mission}
        missionReference={m.reference}
        existingMemberIds={equipe.map((mem) => String(mem.utilisateur))}
      />

      {/* Confirmation Suppression Mission */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteMission}
        loading={removeMission.isPending}
        tone="danger"
        title={tr("materiel.supprimer_la_mission", "Supprimer la mission ?")}
        message={tr("materiel.etes_vous_certain_de_vouloir", { reference: m.reference, titre: m.titre }, "Êtes-vous certain de vouloir supprimer la mission « [{reference}] {titre} » ? Tout le matériel réservé sera libéré.")}
        confirmLabel={tr("materiel.supprimer_definitivement", "Supprimer définitivement")}
      />

      {/* Confirmation Retrait Membre */}
      <ConfirmDialog
        open={memberToRemove !== null}
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleRemoveMember}
        loading={removeMember.isPending}
        tone="danger"
        title={tr("materiel.retirer_ce_collaborateur", "Retirer ce collaborateur ?")}
        message={
          memberToRemove
            ? tr("materiel.retirer_x_de_l_equipe_de_cette_mission", { utilisateur_nom: memberToRemove.utilisateur_nom }, "Retirer {utilisateur_nom} de l'équipe de cette mission ?")
            : ""
        }
        confirmLabel={tr("materiel.retirer_le_collaborateur", "Retirer le collaborateur")}
      />
    </>
  );
}
