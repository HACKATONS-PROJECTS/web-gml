"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CalendarPlus, CheckCircle2, PackageX, Pencil, Trash2, Truck, Wrench } from "lucide-react";
import {
  Button, buttonClasses, Card, ConfirmDialog, EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge, useToast,
} from "@/components/materiel/ui";
import { cn } from "@/lib/materiel/cn";
import { ApiError, getErrorMessage, type Equipement } from "@/lib/materiel/api";
import { useDeleteEquipement, useEquipement, useMarkAvailable, useMarkMaintenance, usePermissions } from "@/lib/materiel/queries";
import { PERM } from "@/lib/materiel/permissions";
import { fmtDate, fmtDateTime, fmtFCFA } from "@/lib/materiel/format";
import { EquipementHistory } from "./EquipementHistory";
import { EquipementImagesCard } from "./EquipementImagesCard";
import { EquipementThumb, MaintenanceAlert, orDash } from "./shared";
import { tr } from "@/lib/i18n-core";

type Img = { key: string; src: string; legende: string };

function gallery(e: Equipement): Img[] {
  const list: Img[] = [];
  if (e.photo_url) list.push({ key: "photo", src: e.photo_url, legende: tr("materiel.photo_principale", "Photo principale") });
  for (const i of e.images ?? []) if (i.image_url) list.push({ key: i.id_image, src: i.image_url, legende: i.legende });
  return list;
}

function Gallery({ e }: { e: Equipement }) {
  const imgs = gallery(e);
  const [sel, setSel] = useState(0);
  const cur = imgs[Math.min(sel, imgs.length - 1)];
  return (
    <div className="space-y-2">
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-2">
        {cur ? (
          // eslint-disable-next-line @next/next/no-img-element -- médias Django servis hors next/image
          <img src={cur.src} alt={cur.legende || e.nom} className="h-full w-full object-cover" />
        ) : (
          <EquipementThumb src={null} alt="" size={96} className="border-0 bg-transparent" />
        )}
      </div>
      {imgs.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={tr("materiel.galerie", "Galerie")}>
          {imgs.map((img, i) => (
            <button
              key={img.key}
              type="button"
              onClick={() => setSel(i)}
              aria-label={tr("materiel.afficher_l_image_xx", { v: i + 1, v2: img.legende ? ` : ${img.legende}` : "" }, "Afficher l’image {v}{v2}")}
              aria-pressed={i === sel}
              className={cn("rounded-lg ring-offset-2 ring-offset-surface", i === sel && "ring-2 ring-accent-fg")}
            >
              <EquipementThumb src={img.src} alt="" size={56} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Info({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-xs font-medium uppercase tracking-wide text-fg-subtle">{label}</dt>
      <dd className="mt-1 whitespace-pre-line break-words text-sm text-fg">{children}</dd>
    </div>
  );
}

/** Fiche d'un équipement : en-tête, informations, actions et historique. */
export function EquipementDetail({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { can } = usePermissions();
  const q = useEquipement(id);
  const markMaintenance = useMarkMaintenance();
  const markAvailable = useMarkAvailable();
  const del = useDeleteEquipement();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (q.isPending) {
    return (
      <div className="space-y-6" aria-busy>
        <Skeleton className="h-8 w-72" />
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <Skeleton className="aspect-[4/3] w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }
  if (q.isError) {
    if (q.error instanceof ApiError && q.error.status === 404) {
      return (
        <EmptyState
          icon={<PackageX size={22} />}
          title={tr("materiel.equipement_introuvable", "Équipement introuvable")}
          description={tr("materiel.il_a_peut_etre_ete_supprime_ou_il_n", "Il a peut-être été supprimé, ou il n’est pas rattaché à l’un de vos sites.")}
          action={<Link href="/admin/materiel" className={buttonClasses("secondary")}>{tr("materiel.retour_a_l_inventaire", "Retour à l’inventaire")}</Link>}
        />
      );
    }
    return (
      <>
        <PageHeader title={tr("materiel.equipement", "Équipement")} back={{ href: "/admin/materiel", label: tr("materiel.equipements", "Équipements") }} />
        <ErrorState message={getErrorMessage(q.error)} onRetry={() => q.refetch()} retrying={q.isFetching} />
      </>
    );
  }

  const e = q.data;
  const manage = can(PERM.MANAGE);
  const canToMaintenance = manage && (e.etat === "disponible" || e.etat === "hors_service");
  const canToAvailable = manage && (e.etat === "en_maintenance" || e.etat === "hors_service");
  const busy = markMaintenance.isPending || markAvailable.isPending;

  const onMaintenance = () =>
    markMaintenance.mutate(e.id_equipement, {
      onSuccess: () => toast.success(tr("materiel.equipement_mis_en_maintenance", "Équipement mis en maintenance")),
      onError: (err) => toast.error(tr("materiel.action_impossible", "Action impossible"), getErrorMessage(err)),
    });
  const onAvailable = () =>
    markAvailable.mutate(e.id_equipement, {
      onSuccess: () => toast.success(tr("materiel.equipement_remis_disponible", "Équipement remis disponible")),
      onError: (err) => toast.error(tr("materiel.action_impossible", "Action impossible"), getErrorMessage(err)),
    });
  const onDelete = () =>
    del.mutate(e.id_equipement, {
      onSuccess: () => {
        setConfirmDelete(false);
        toast.success(tr("materiel.equipement_supprime", "Équipement supprimé"), e.nom);
        router.push("/admin/materiel");
      },
      onError: (err) => toast.error(tr("materiel.suppression_impossible", "Suppression impossible"), getErrorMessage(err)),
    });

  const enc = encodeURIComponent(e.id_equipement);

  return (
    <>
      <PageHeader
        back={{ href: "/admin/materiel", label: tr("materiel.equipements", "Équipements") }}
        title={e.nom}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className="tabular-nums">{e.reference}</span>
            <StatusBadge kind="equipement" value={e.etat} />
            <MaintenanceAlert jours={e.prochaine_maintenance_jours} />
          </span>
        }
        actions={
          <>
            {can(PERM.RESERVE) && e.etat === "disponible" && (
              <Link href={`/materiel`} className={buttonClasses("primary")}>
                <CalendarPlus size={16} aria-hidden /> {tr("materiel.reserver", "Réserver")}</Link>
            )}
            {manage && (
              <Link href={`/admin/materiel?tab=maintenances&signaler=${enc}`} className={buttonClasses("secondary")}>
                <AlertTriangle size={16} aria-hidden /> {tr("materiel.signaler_une_panne", "Signaler une panne")}</Link>
            )}
            {can(PERM.TRANSFERS) && (
              <Link href={`/admin/materiel/transferts/nouveau?equipement=${enc}`} className={buttonClasses("secondary")}>
                <Truck size={16} aria-hidden /> {tr("materiel.transferer", "Transférer")}</Link>
            )}
            {manage && (
              <Link href={`/admin/materiel?modifier=${enc}`} className={buttonClasses("secondary")}>
                <Pencil size={16} aria-hidden /> {tr("materiel.modifier", "Modifier")}</Link>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card padded>
            <Gallery key={e.id_equipement} e={e} />
          </Card>

          {manage && <EquipementImagesCard e={e} />}

          {manage && (
            <Card title={tr("materiel.gestion", "Gestion")}>
              <div className="flex flex-col gap-2">
                {canToMaintenance && (
                  <Button variant="secondary" icon={<Wrench size={16} aria-hidden />} onClick={onMaintenance} loading={markMaintenance.isPending} disabled={busy}>
                    {tr("materiel.mettre_en_maintenance", "Mettre en maintenance")}</Button>
                )}
                {canToAvailable && (
                  <Button variant="secondary" icon={<CheckCircle2 size={16} aria-hidden />} onClick={onAvailable} loading={markAvailable.isPending} disabled={busy}>
                    {tr("materiel.remettre_disponible", "Remettre disponible")}</Button>
                )}
                {!canToMaintenance && !canToAvailable && (
                  <p className="text-sm text-fg-muted">
                    {tr("materiel.l_etat_x_est_pilote_par_la", { v: e.etat === "reserve" ? tr("materiel.reserve", "Réservé") : tr("materiel.en_mission", "En mission") }, "L’état « {v} » est piloté par la réservation en cours.")}</p>
                )}
                <Button variant="ghost" className="text-danger hover:text-danger" icon={<Trash2 size={16} aria-hidden />} onClick={() => setConfirmDelete(true)}>
                  {tr("materiel.supprimer_l_equipement", "Supprimer l’équipement")}</Button>
              </div>
            </Card>
          )}
        </div>

        <div className="min-w-0 space-y-6">
          <Card title={tr("materiel.informations", "Informations")}>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Info label={tr("materiel.categorie", "Catégorie")}>{orDash(e.categorie_nom)}</Info>
              <Info label={tr("materiel.site", "Site")}>
                {orDash(e.site_nom)}
              </Info>
              <Info label={tr("materiel.marque", "Marque")}>{orDash(e.marque)}</Info>
              <Info label={tr("materiel.modele", "Modèle")}>{orDash(e.modele)}</Info>
              <Info label={tr("materiel.n_de_serie", "N° de série")}><span className="tabular-nums">{orDash(e.numero_serie)}</span></Info>
              <Info label={tr("materiel.reference", "Référence")}><span className="tabular-nums">{e.reference}</span></Info>
              {e.description && <Info label={tr("materiel.description", "Description")} wide>{e.description}</Info>}
            </dl>
          </Card>

          <Card title={tr("materiel.acquisition_et_maintenance", "Acquisition et maintenance")}>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Info label={tr("materiel.date_d_acquisition", "Date d’acquisition")}>{fmtDate(e.date_acquisition)}</Info>
              <Info label={tr("materiel.valeur_d_achat", "Valeur d’achat")}><span className="tabular-nums">{fmtFCFA(e.valeur_achat)}</span></Info>
              <Info label={tr("materiel.derniere_maintenance", "Dernière maintenance")}>{fmtDate(e.date_derniere_maintenance)}</Info>
              <Info label={tr("materiel.prochaine_maintenance", "Prochaine maintenance")}>
                <span className="inline-flex flex-wrap items-center gap-2">
                  {fmtDate(e.prochaine_maintenance)}
                  <MaintenanceAlert jours={e.prochaine_maintenance_jours} compact />
                </span>
              </Info>
              {e.notes && <Info label={tr("materiel.notes", "Notes")} wide>{e.notes}</Info>}
              <Info label={tr("materiel.cree_le", "Créé le")}>{fmtDateTime(e.date_creation)}</Info>
              <Info label={tr("materiel.modifie_le", "Modifié le")}>{fmtDateTime(e.date_modification)}</Info>
            </dl>
          </Card>

          <EquipementHistory id={e.id_equipement} />
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={onDelete}
        title={tr("materiel.supprimer_cet_equipement", "Supprimer cet équipement ?")}
        message={tr("materiel.x_x_et_son_historique_de_reservations", { nom: e.nom, reference: e.reference }, "« {nom} » ({reference}) et son historique de réservations, maintenances et transferts seront supprimés. Cette action est irréversible.")}
        confirmLabel={tr("materiel.supprimer", "Supprimer")}
        tone="danger"
        loading={del.isPending}
      />
    </>
  );
}
