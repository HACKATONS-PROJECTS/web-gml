"use client";
import { tr } from "@/lib/i18n-core";
import Link from "next/link";
import {
  Building2,
  Calendar,
  CircleCheck,
  FolderKanban,
  Handshake,
  MapPinned,
  Package,
  ShieldCheck,
  Trophy,
  UserPlus,
  UserX,
  Users,
  type LucideIcon,
} from "lucide-react";
import RolesBarChart from "@/components/charts/RolesBarChart";
import StatusDonut from "@/components/charts/StatusDonut";
import QueryBoundary from "@/components/QueryBoundary";
import { MaterielEmbed } from "@/components/materiel/Embed";
import { Dashboard as MaterielDashboard } from "@/components/materiel/dashboard/Dashboard";
import { fmtDate } from "@/lib/format";
import { ADMIN_SECTIONS, can, canAny } from "@/lib/permissions";
import { useAllProjects, useClients, useDepartements, useEquipements, useMe, useRoles, useSites, useUsers, useQuizList, useBadges } from "@/lib/queries";

const steps = () => [
  tr("admin.overview.creerCompteEMail"),
  tr("admin.overview.transmettreIdentifiantMotPasse"),
  tr("admin.overview.personneSeConnectePeut"),
  tr("admin.overview.responsableRhCompleteSa"),
];

export default function AdminOverview() {
  const { data: me } = useMe();
  // Mêmes droits que le menu et la garde de chaque page (ADMIN_SECTIONS)
  const canUsers = canAny(me, ADMIN_SECTIONS.utilisateurs);
  const canRoles = can(me, "rbac.view");
  const canEquipment = canAny(me, ADMIN_SECTIONS.materiel);
  const canProjects = canAny(me, ADMIN_SECTIONS.projets);
  const canClients = canAny(me, ADMIN_SECTIONS.clients);
  const canMissions = canAny(me, ADMIN_SECTIONS.missions);
  const canOrg = canAny(me, ADMIN_SECTIONS.organisation);
  const canGamification = canAny(me, ADMIN_SECTIONS.animation);

  const all = useUsers({ page: 1 });
  const actifs = useUsers({ page: 1, statut: "actif" });
  const inactifs = useUsers({ page: 1, statut: "inactif" });
  const roles = useRoles();
  const equipements = useEquipements();
  const projects = useAllProjects();
  const clients = useClients(canClients);
  const sites = useSites();
  const departements = useDepartements();
  const quiz = useQuizList("gestion");
  const badges = useBadges("gestion");

  const tiles: { label: string; value: number | undefined; failed: boolean; icon: LucideIcon; visible: boolean }[] = [
    { label: tr("admin.overview.comptes"), value: all.data?.count, failed: all.isError, icon: Users, visible: canUsers },
    { label: tr("admin.overview.actifs"), value: actifs.data?.count, failed: actifs.isError, icon: CircleCheck, visible: canUsers },
    { label: tr("admin.overview.desactives"), value: inactifs.data?.count, failed: inactifs.isError, icon: UserX, visible: canUsers },
    { label: tr("admin.overview.roles"), value: roles.data?.length, failed: roles.isError, icon: ShieldCheck, visible: canRoles },
  ].filter((t) => t.visible);

  return (
    <div className="space-y-6">
      {tiles.length > 0 && (
        <div className={`grid grid-cols-2 md:grid-cols-${Math.min(tiles.length, 4)} gap-3.5 pb-2`}>
          {tiles.map(({ label, value, failed, icon: Icon }) => (
            <div key={label} className="card">
              <Icon size={26} strokeWidth={1.5} aria-hidden />
              <div className="mt-3 font-display text-3xl font-bold text-accent-dark">{failed ? "—" : value ?? "…"}</div>
              <div className="kicker mt-1">{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Raccourcis Modules Métier Administration */}
      {(canEquipment || canProjects || canClients || canMissions || canOrg || canGamification) && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
          {canOrg && (
            <div className="card flex items-center justify-between p-4 border-l-4 border-l-emerald-500">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Building2 size={18} className="text-emerald-600" />
                  <h4 className="font-bold text-sm text-ink">{tr("admin.overview.sitesPoles")}</h4>
                </div>
                <p className="text-xs text-soft">
                  {sites.data ? tr("admin.overview.sitesDepartements", { length: sites.data.length, p1: departements.data?.length ?? 0 }) : tr("admin.overview.chargement")}
                </p>
              </div>
              <Link href="/admin/organisation" className="btn btn-secondary text-xs py-1.5 px-3">
                {tr("admin.overview.gerer")}
              </Link>
            </div>
          )}
          {canEquipment && (
            <div className="card flex items-center justify-between p-4 border-l-4 border-l-accent">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Package size={18} className="text-accent-dark" />
                  <h4 className="font-bold text-sm text-ink">{tr("admin.overview.materielParc")}</h4>
                </div>
                <p className="text-xs text-soft">
                  {equipements.data ? tr("admin.overview.equipementsRepertories", { length: equipements.data.length }) : tr("admin.overview.chargementParc")}
                </p>
              </div>
              <Link href="/admin/materiel" className="btn btn-primary text-xs py-1.5 px-3">
                {tr("admin.overview.gerer")}
              </Link>
            </div>
          )}

          {canProjects && (
            <div className="card flex items-center justify-between p-4 border-l-4 border-l-indigo-500">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FolderKanban size={18} className="text-indigo-600" />
                  <h4 className="font-bold text-sm text-ink">{tr("admin.overview.projets")}</h4>
                </div>
                <p className="text-xs text-soft">
                  {projects.data ? tr("admin.overview.projetsTransversaux", { length: projects.data.length }) : tr("admin.overview.chargement")}
                </p>
              </div>
              <Link href="/admin/projets" className="btn btn-secondary text-xs py-1.5 px-3">
                {tr("admin.overview.gerer")}
              </Link>
            </div>
          )}

          {canClients && (
            <div className="card flex items-center justify-between p-4 border-l-4 border-l-teal-500">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Handshake size={18} className="text-teal-600" />
                  <h4 className="font-bold text-sm text-ink">{tr("admin.overview.clients")}</h4>
                </div>
                <p className="text-xs text-soft">
                  {clients.data ? tr("admin.overview.clientEnregistre", { length: clients.data.length, p1: clients.data.length > 1 ? "s" : "", p2: clients.data.length > 1 ? "s" : "" }) : tr("admin.overview.chargement")}
                </p>
              </div>
              <Link href="/admin/clients" className="btn btn-secondary text-xs py-1.5 px-3">
                {tr("admin.overview.gerer")}
              </Link>
            </div>
          )}

          {canMissions && (
            <div className="card flex items-center justify-between p-4 border-l-4 border-l-blue-500">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <MapPinned size={18} className="text-blue-600" />
                  <h4 className="font-bold text-sm text-ink">{tr("admin.overview.missions")}</h4>
                </div>
                <p className="text-xs text-soft">{tr("admin.overview.planificationDeploiementTerrain")}</p>
              </div>
              <Link href="/admin/missions" className="btn btn-secondary text-xs py-1.5 px-3">
                {tr("admin.overview.gerer")}
              </Link>
            </div>
          )}

          {canGamification && (
            <div className="card flex items-center justify-between p-4 border-l-4 border-l-amber-500">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Trophy size={18} className="text-amber-600" />
                  <h4 className="font-bold text-sm text-ink">{tr("admin.overview.animation")}</h4>
                </div>
                <p className="text-xs text-soft">
                  {quiz.data && badges.data ? `${quiz.data.length} quiz · ${badges.data.length} badges` : "Quiz & badges"}
                </p>
              </div>
              <Link href="/admin/animation" className="btn btn-secondary text-xs py-1.5 px-3">
                {tr("admin.overview.gerer")}
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Tableau de bord du matériel (indicateurs, réservations à valider, retards, maintenances, transferts) */}
      {canEquipment && (
        <MaterielEmbed>
          <MaterielDashboard />
        </MaterielEmbed>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-3.5">
        {canRoles && (
          <section className="card">
            <div className="flex items-center justify-between gap-3">
              <div className="kicker">{tr("admin.overview.utilisateursRole")}</div>
              {canUsers && (
                <Link href="/admin/utilisateurs" className="btn">
                  <UserPlus size={16} /> {tr("admin.overview.gererComptes")}
                </Link>
              )}
            </div>
            <QueryBoundary query={roles} empty={tr("admin.overview.aucunRoleCreeMoment")}>
              {(list) => <RolesBarChart data={list.map((r) => ({ role: r.designation, utilisateurs: r.nb_utilisateurs }))} />}
            </QueryBoundary>
          </section>
        )}

        {canUsers && (
          <section className="card">
            <div className="flex items-center justify-between gap-3">
              <div className="kicker">{tr("admin.overview.comptesActifsVsInactifs")}</div>
              {can(me, "rbac.view") && (
                <Link href="/admin/roles" className="btn-ghost">
                  {tr("admin.overview.consulterDroits")}
                </Link>
              )}
            </div>
            <StatusDonut actifs={actifs.data?.count ?? 0} inactifs={inactifs.data?.count ?? 0} />
          </section>
        )}

        {can(me, "users.create") && (
          <section className="card flex flex-col justify-between">
            <div>
              <div className="kicker">{tr("admin.overview.bonnesPratiques")}</div>
              <h3 className="font-display text-lg font-bold text-ink">{tr("admin.overview.creationCompte")}</h3>
              <ol className="mt-4 space-y-2.5 text-xs text-soft">
                {steps().map((s, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[11px] font-bold text-accent-dark">
                      {i + 1}
                    </span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>
            <p className="mt-4 border-t border-line pt-3 text-[11px] text-soft">
              {tr("admin.overview.derniereConnexionEnregistree")} {me?.derniere_connexion ? fmtDate(me.derniere_connexion) : tr("admin.overview.premiereSession")}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
