"use client";
import Link from "next/link";
import { Building2, Compass, FileText, MessageSquare, Users } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import QueryBoundary from "@/components/QueryBoundary";
import type { ApiMissionItem } from "@/lib/api/projects";
import type { DepartementItem, UserListItem } from "@/lib/api/types";
import { useTranslation } from "@/lib/i18n";
import { useDepartements, useDirectory, useDocs, useFieldMissions } from "@/lib/queries";

/** Une carte par département réel : effectif, missions en cours et documents viennent de l'API (aucune valeur écrite en dur). */
function DepartmentCard({ dept, users, missions }: { dept: DepartementItem; users: UserListItem[]; missions: ApiMissionItem[] }) {
  const { t } = useTranslation();
  const docs = useDocs({ departement: dept.id_departement });
  const members = users.filter((u) => u.departements_ids?.includes(dept.id_departement) || u.departements?.includes(dept.nom)).length;
  const active = missions.filter((m) => m.departement === dept.id_departement && m.statut === "en_cours");
  const docCount = docs.data?.count;

  return (
    <div className="card lift flex flex-col justify-between space-y-4 p-5">
      <div className="space-y-3">
        <div className="flex size-11 items-center justify-center rounded-2xl border border-accent/30 bg-accent/10 text-accent-dark">
          <Building2 size={22} />
        </div>
        <div>
          <h3 className="font-display text-base font-bold text-ink">{dept.nom}</h3>
          {dept.site_nom && <div className="mt-0.5 text-xs font-medium text-accent-dark">{dept.site_nom}</div>}
        </div>
        {dept.description && <p className="text-xs leading-relaxed text-soft">{dept.description}</p>}
      </div>

      <div className="space-y-3 border-t border-line pt-3 text-xs">
        <div className="flex items-start justify-between gap-3 text-soft">
          <span className="flex shrink-0 items-center gap-1.5">
            <Compass size={13} className="text-emerald-700" /> {t("share.activeMission", "Mission active")}
          </span>
          <span className="max-w-[170px] truncate text-right font-semibold text-ink" title={active.map((m) => m.titre).join(", ")}>
            {active.length === 0
              ? t("share.noActiveMission", "Aucune")
              : active.length === 1
                ? active[0].titre
                : t("share.activeMissions", { count: active.length }, "{count} missions en cours")}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs text-soft">
          <span className="flex items-center gap-1.5">
            <FileText size={13} />
            {docCount === undefined ? "…" : t("share.documents", { count: docCount }, "{count} document(s)")}
          </span>
          <span className="flex items-center gap-1.5">
            <Users size={13} />
            {t("share.members", { count: members }, "{count} collaborateur(s)")}
          </span>
        </div>

        <Link href="/discussions" className="btn-ghost !min-h-8 flex items-center justify-center gap-1.5 text-xs">
          <MessageSquare size={13} /> {t("share.joinChannel", "Rejoindre le canal")}
        </Link>
      </div>
    </div>
  );
}

export default function PartagePage() {
  const { t } = useTranslation();
  const depts = useDepartements();
  const directory = useDirectory();
  const missions = useFieldMissions();

  return (
    <div className="space-y-6">
      <PageHeader kicker={t("share.kicker", "Collaboration inter-pôles")} title={t("share.title", "Espace de partage départemental")}>
        <Link href="/discussions" className="btn">
          <MessageSquare size={16} /> {t("share.openDiscussions", "Ouvrir les discussions")}
        </Link>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
        <QueryBoundary query={depts} empty={t("share.empty", "Aucun département n’est configuré pour le moment.")}>
          {(list) => (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((d) => (
                <DepartmentCard key={d.id_departement} dept={d} users={directory.data ?? []} missions={missions.data ?? []} />
              ))}
            </div>
          )}
        </QueryBoundary>
      </div>
    </div>
  );
}
