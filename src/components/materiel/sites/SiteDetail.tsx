"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Clock,
  ExternalLink,
  MapPin,
  Package,
  PackageX,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Truck,
  Users2,
} from "lucide-react";
import {
  Badge,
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
import { ApiError, getErrorMessage, type Affiliation, type EquipementListItem, type Departement } from "@/lib/materiel/api";
import { fmtDate, fmtNumber, trn } from "@/lib/materiel/format";
import { PERM } from "@/lib/materiel/permissions";
import {
  useDeleteDepartement,
  useDeleteSite,
  useEquipements,
  usePermissions,
  useSite,
  useSiteAffiliations,
  useSiteDepartements,
} from "@/lib/materiel/queries";
import { DepartementFormModal } from "./DepartementFormModal";
import { SiteFormModal } from "./SiteFormModal";
import { tr } from "@/lib/i18n-core";

type Tab = "overview" | "equipements" | "departements" | "equipe";

export function SiteDetail({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { can } = usePermissions();
  const canManage = can(PERM.ORGANIZATION_MANAGE);

  const siteQuery = useSite(id);
  const deptQuery = useSiteDepartements(id);
  const affQuery = useSiteAffiliations(id);
  const equipQuery = useEquipements({ site: id, page: 1 });

  const removeSite = useDeleteSite();
  const removeDept = useDeleteDepartement(id);

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [newDeptOpen, setNewDeptOpen] = useState(false);
  const [deptToDelete, setDeptToDelete] = useState<Departement | null>(null);

  if (siteQuery.isPending) {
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

  if (siteQuery.isError) {
    if (siteQuery.error instanceof ApiError && siteQuery.error.status === 404) {
      return (
        <EmptyState
          icon={<PackageX size={24} />}
          title={tr("materiel.site_introuvable", "Site introuvable")}
          description={tr("materiel.le_site_demande_n_existe_pas_ou_a_ete", "Le site demandé n'existe pas ou a été supprimé.")}
          action={
            <Link href="/materiel/sites" className={buttonClasses("secondary")}>
              {tr("materiel.retour_a_la_liste_des_sites", "Retour à la liste des sites")}</Link>
          }
        />
      );
    }
    return (
      <ErrorState
        message={getErrorMessage(siteQuery.error)}
        onRetry={() => siteQuery.refetch()}
        retrying={siteQuery.isFetching}
      />
    );
  }

  const site = siteQuery.data;
  const departements = deptQuery.data ?? site.departements ?? [];
  const affiliations = affQuery.data ?? [];
  const equipements = equipQuery.data?.results ?? [];
  const totalEquipements = equipQuery.data?.count ?? 0;

  const hasGps = Boolean(site.localisation?.latitude && site.localisation?.longitude);
  const mapsUrl = hasGps
    ? `https://www.google.com/maps?q=${site.localisation?.latitude},${site.localisation?.longitude}`
    : null;

  const handleDeleteSite = () => {
    removeSite.mutate(site.id_site, {
      onSuccess: () => {
        toast.success(tr("materiel.site_supprime", "Site supprimé"), site.nom);
        router.push("/materiel/sites");
      },
      onError: (e) => toast.error(tr("materiel.suppression_impossible", "Suppression impossible"), getErrorMessage(e)),
    });
  };

  const handleDeleteDept = () => {
    if (!deptToDelete) return;
    const nom = deptToDelete.nom;
    removeDept.mutate(deptToDelete.id_departement, {
      onSuccess: () => {
        toast.success(tr("materiel.departement_supprime", "Département supprimé"), nom);
        setDeptToDelete(null);
      },
      onError: (e) => toast.error(tr("materiel.suppression_impossible", "Suppression impossible"), getErrorMessage(e)),
    });
  };

  const equipColumns: Column<EquipementListItem>[] = [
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
      cell: (e) => e.categorie_nom ?? "—",
    },
    {
      key: "marque",
      header: tr("materiel.marque_modele_2", "Marque / Modèle"),
      cell: (e) =>
        e.marque || e.modele ? `${e.marque ?? ""} ${e.modele ?? ""}`.trim() : "—",
    },
    {
      key: "etat",
      header: tr("materiel.etat", "État"),
      cell: (e) => <StatusBadge kind="equipement" value={e.etat} />,
    },
  ];

  return (
    <>
      <PageHeader
        title={site.nom}
        description={site.role || tr("materiel.fiche_detaillee_du_site", "Fiche détaillée du site")}
        back={{ href: "/materiel/sites", label: tr("materiel.tous_les_sites", "Tous les sites") }}
        actions={
          canManage && (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                icon={<Pencil size={15} aria-hidden />}
                onClick={() => setEditOpen(true)}
              >
                {tr("materiel.modifier", "Modifier")}</Button>
              <Button
                variant="secondary"
                icon={<Trash2 size={15} aria-hidden />}
                onClick={() => setDeleteOpen(true)}
                className="text-danger-fg hover:bg-danger-soft hover:text-danger-fg"
              >
                {tr("materiel.supprimer", "Supprimer")}</Button>
            </div>
          )
        }
      />

      {/* Résumé haut */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-fg-subtle">{tr("materiel.type_de_site", "Type de site")}</p>
          <div className="mt-2 flex items-center gap-2">
            <StatusBadge kind="typeSite" value={site.type_site} />
            {site.est_siege && (
              <Badge tone="accent">
                <Sparkles size={11} className="mr-1 inline" />
                {tr("materiel.siege", "Siège")}</Badge>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-fg-subtle">{tr("materiel.materiel_rattache", "Matériel rattaché")}</p>
          <p className="mt-1 text-2xl font-semibold text-fg">
            {fmtNumber(totalEquipements)}
          </p>
          <p className="text-xs text-fg-subtle">{tr("materiel.equipements_affectes_a_ce_site", "équipements affectés à ce site")}</p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-fg-subtle">{tr("materiel.departements", "Départements")}</p>
          <p className="mt-1 text-2xl font-semibold text-fg">
            {fmtNumber(departements.length)}
          </p>
          <p className="text-xs text-fg-subtle">{tr("materiel.services_operationnels", "services opérationnels")}</p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-fg-subtle">{tr("materiel.membres_rattaches", "Membres rattachés")}</p>
          <p className="mt-1 text-2xl font-semibold text-fg">
            {fmtNumber(affiliations.length)}
          </p>
          <p className="text-xs text-fg-subtle">{tr("materiel.collaborateurs_affilies", "collaborateurs affiliés")}</p>
        </Card>
      </div>

      {/* Onglets */}
      <div className="mb-6 border-b border-border">
        <div className="flex gap-4">
          {(
            [
              { id: "overview", label: tr("materiel.vue_d_ensemble_coordonnees", "Vue d'ensemble & Coordonnées") },
              { id: "equipements", label: tr("materiel.equipements_x", { totalEquipements: fmtNumber(totalEquipements) }, "Équipements ({totalEquipements})") },
              { id: "departements", label: tr("materiel.departements_x", { length: fmtNumber(departements.length) }, "Départements ({length})") },
              { id: "equipe", label: tr("materiel.personnel_x", { length: fmtNumber(affiliations.length) }, "Personnel ({length})") },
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
          <Card className="p-5 space-y-4">
            <h3 className="font-semibold text-fg flex items-center gap-2">
              <Building2 size={18} className="text-accent-fg" />
              {tr("materiel.informations_generales", "Informations générales")}</h3>

            <dl className="grid gap-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-fg-subtle">{tr("materiel.role_fonction", "Rôle / Fonction")}</dt>
                <dd className="text-fg font-medium mt-0.5">{site.role || "—"}</dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-fg-subtle">{tr("materiel.description", "Description")}</dt>
                <dd className="text-fg mt-0.5 whitespace-pre-wrap">{site.description || tr("materiel.aucune_description_renseignee", "Aucune description renseignée.")}</dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-fg-subtle">{tr("materiel.horaires_d_apos_ouverture", "Horaires d’ouverture")}</dt>
                <dd className="text-fg mt-0.5 flex items-center gap-1.5">
                  <Clock size={14} className="text-fg-subtle" />
                  <span>{site.horaires_ouverture || tr("materiel.non_specifies", "Non spécifiés")}</span>
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5 space-y-4">
            <h3 className="font-semibold text-fg flex items-center gap-2">
              <MapPin size={18} className="text-accent-fg" />
              {tr("materiel.adresse_geolocalisation", "Adresse & Géolocalisation")}</h3>

            <dl className="grid gap-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-fg-subtle">{tr("materiel.adresse_complete", "Adresse complète")}</dt>
                <dd className="text-fg mt-0.5 whitespace-pre-wrap">{site.adresse || tr("materiel.aucune_adresse_physique_renseignee", "Aucune adresse physique renseignée.")}</dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-fg-subtle">{tr("materiel.coordonnees_gps", "Coordonnées GPS")}</dt>
                <dd className="text-fg mt-0.5">
                  {hasGps ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs bg-surface-2 px-2.5 py-1 rounded">
                        {tr("materiel.lat_x_long_x", { latitude: site.localisation?.latitude, longitude: site.localisation?.longitude }, "Lat : {latitude} · Long : {longitude}")}</span>
                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-accent-fg hover:underline font-medium"
                        >
                          <span>{tr("materiel.ouvrir_dans_google_maps", "Ouvrir dans Google Maps")}</span>
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  ) : (
                    <span className="text-fg-subtle italic">{tr("materiel.coordonnees_non_enregistrees", "Coordonnées non enregistrées")}</span>
                  )}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      )}

      {/* Contenu Onglet 2 : Équipements */}
      {activeTab === "equipements" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-fg-muted">
              {trn(totalEquipements, "materiel.n_equipements_affectes_site", "{n} équipement affecté à ce site.", "{n} équipements affectés à ce site.")}</p>
            <div className="flex items-center gap-2">
              <Link
                href={`/materiel/equipements?site=${site.id_site}`}
                className={buttonClasses("secondary", "sm")}
              >
                <Package size={14} className="mr-1 inline" />
                {tr("materiel.voir_dans_l_apos_inventaire_complet", "Voir dans l’inventaire complet")}</Link>
              <Link
                href={`/materiel/transferts/nouveau?site_origine=${site.id_site}`}
                className={buttonClasses("primary", "sm")}
              >
                <Truck size={14} className="mr-1 inline" />
                {tr("materiel.transferer_du_materiel", "Transférer du matériel")}</Link>
            </div>
          </div>

          {equipQuery.isPending ? (
            <Skeleton className="h-64 w-full rounded-card" />
          ) : equipements.length === 0 ? (
            <EmptyState
              icon={<Package size={24} />}
              title={tr("materiel.aucun_equipement_sur_ce_site", "Aucun équipement sur ce site")}
              description={tr("materiel.aucun_materiel_n_est_actuellement", "Aucun matériel n'est actuellement affecté à ce site dans l'inventaire.")}
              action={
                <Link
                  href={`/materiel/transferts/nouveau?site_destination=${site.id_site}`}
                  className={buttonClasses("primary")}
                >
                  {tr("materiel.transferer_du_materiel_vers_ce_site", "Transférer du matériel vers ce site")}</Link>
              }
            />
          ) : (
            <DataTable
              rows={equipements}
              columns={equipColumns}
              rowKey={(e) => e.id_equipement}
            />
          )}
        </div>
      )}

      {/* Contenu Onglet 3 : Départements */}
      {activeTab === "departements" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-fg-muted">
              {tr("materiel.departements_et_services_bases_sur_le", { nom: site.nom }, "Départements et services basés sur le site « {nom} ».")}</p>
            {canManage && (
              <Button
                size="sm"
                icon={<Plus size={14} aria-hidden />}
                onClick={() => setNewDeptOpen(true)}
              >
                {tr("materiel.ajouter_un_departement", "Ajouter un département")}</Button>
            )}
          </div>

          {deptQuery.isPending ? (
            <Skeleton className="h-48 w-full rounded-card" />
          ) : departements.length === 0 ? (
            <EmptyState
              icon={<Users2 size={24} />}
              title={tr("materiel.aucun_departement", "Aucun département")}
              description={tr("materiel.aucun_departement_n_a_encore_ete", "Aucun département n'a encore été rattaché à ce site.")}
              action={
                canManage ? (
                  <Button
                    icon={<Plus size={14} aria-hidden />}
                    onClick={() => setNewDeptOpen(true)}
                  >
                    {tr("materiel.creer_le_premier_departement", "Créer le premier département")}</Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {departements.map((dept) => (
                <Card key={dept.id_departement} className="p-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-fg">{dept.nom}</h4>
                    <p className="text-xs text-fg-muted">
                      {dept.description || tr("materiel.aucune_description_pour_ce_departement", "Aucune description pour ce département.")}
                    </p>
                  </div>
                  {canManage && (
                    <div className="pt-3 mt-3 border-t border-border-subtle flex justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeptToDelete(dept)}
                        className="text-danger-fg hover:bg-danger-soft hover:text-danger-fg"
                        title={tr("materiel.supprimer_le_departement", "Supprimer le département")}
                      >
                        <Trash2 size={13} className="mr-1 inline" />
                        {tr("materiel.supprimer", "Supprimer")}</Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Contenu Onglet 4 : Personnel & Affiliations */}
      {activeTab === "equipe" && (
        <div className="space-y-4">
          <p className="text-sm text-fg-muted">
            {tr("materiel.collaborateurs_et_gestionnaires", "Collaborateurs et gestionnaires affiliés à ce site physique.")}</p>

          {affQuery.isPending ? (
            <Skeleton className="h-48 w-full rounded-card" />
          ) : affiliations.length === 0 ? (
            <EmptyState
              icon={<Users2 size={24} />}
              title={tr("materiel.aucune_affiliation_enregistree", "Aucune affiliation enregistrée")}
              description={tr("materiel.aucun_collaborateur_n_est_directement", "Aucun collaborateur n'est directement rattaché à ce site dans l'annuaire.")}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {affiliations.map((aff: Affiliation) => (
                <Card key={aff.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-fg truncate">
                        {aff.utilisateur_nom_complet || "Collaborateur"}
                      </p>
                      <p className="text-xs text-fg-subtle truncate">{aff.utilisateur_email}</p>
                    </div>
                    <Badge tone={aff.role === "responsable" ? "accent" : "neutral"}>
                      {aff.role === "responsable" ? "Responsable" : aff.role}
                    </Badge>
                  </div>
                  {aff.date_affiliation && (
                    <p className="text-xs text-fg-subtle pt-2 border-t border-border-subtle">
                      {tr("materiel.rattache_le_x", { date_affiliation: fmtDate(aff.date_affiliation) }, "Rattaché le {date_affiliation}")}</p>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Modification du Site */}
      <SiteFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        site={site}
      />

      {/* Modal Nouveau Département */}
      <DepartementFormModal
        open={newDeptOpen}
        onClose={() => setNewDeptOpen(false)}
        siteId={site.id_site}
        siteNom={site.nom}
      />

      {/* Dialogue Suppression du Site */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteSite}
        loading={removeSite.isPending}
        tone="danger"
        title={tr("materiel.supprimer_ce_site", "Supprimer ce site ?")}
        message={tr("materiel.etes_vous_certain_de_vouloir_3", { nom: site.nom }, "Êtes-vous certain de vouloir supprimer le site « {nom} » ? Cette action est irréversible.")}
        confirmLabel={tr("materiel.supprimer_definitivement", "Supprimer définitivement")}
      />

      {/* Dialogue Suppression d'un Département */}
      <ConfirmDialog
        open={deptToDelete !== null}
        onClose={() => setDeptToDelete(null)}
        onConfirm={handleDeleteDept}
        loading={removeDept.isPending}
        tone="danger"
        title={tr("materiel.supprimer_ce_departement", "Supprimer ce département ?")}
        message={
          deptToDelete
            ? tr("materiel.supprimer_le_departement_x_du_site", { nom: deptToDelete.nom }, "Supprimer le département « {nom} » du site ?")
            : ""
        }
        confirmLabel={tr("materiel.supprimer_le_departement", "Supprimer le département")}
      />
    </>
  );
}
