"use client";
import Link from "next/link";
import {
  Building2,
  Camera,
  Compass,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { useTranslation } from "@/lib/i18n";

export default function PartagePage() {
  const { t } = useTranslation();

  const DEPARTMENTS = [
    {
      name: t("share.departments.studio.name", "Dokoti Studio"),
      tagline: t("share.departments.studio.tagline", "Pôle Audiovisuel & Post-production"),
      desc: t("share.departments.studio.desc", "Partage de rushs, fiches techniques de tournage, briefs créatifs et validations clients."),
      activeMission: t("share.departments.studio.activeMission", "Shooting Corporate TechCam"),
      filesCount: t("share.departments.studio.filesCount", "42 fichiers"),
      members: t("share.departments.studio.members", "14 collaborateurs"),
      icon: Camera,
      color: "text-amber-700 bg-amber-500/10 border-amber-500/30",
    },
    {
      name: t("share.departments.events.name", "Dokoti Events"),
      tagline: t("share.departments.events.tagline", "Pôle Événementiel & Logistique"),
      desc: t("share.departments.events.desc", "Cahiers des charges scénographiques, plannings de déploiement et fiches prestataires."),
      activeMission: t("share.departments.events.activeMission", "Soirée de Gala Annuelle"),
      filesCount: t("share.departments.events.filesCount", "38 fichiers"),
      members: t("share.departments.events.members", "22 collaborateurs"),
      icon: Sparkles,
      color: "text-emerald-700 bg-emerald-500/10 border-emerald-500/30",
    },
    {
      name: t("share.departments.immo.name", "Dokoti IMMO"),
      tagline: t("share.departments.immo.tagline", "Pôle Gestion & Expertise Immobilière"),
      desc: t("share.departments.immo.desc", "Dossiers d'audit, baux locatifs, fiches d'état des lieux et rapports notariés."),
      activeMission: t("share.departments.immo.activeMission", "Inspection Complexe Bonapriso"),
      filesCount: t("share.departments.immo.filesCount", "56 fichiers"),
      members: t("share.departments.immo.members", "18 collaborateurs"),
      icon: Building2,
      color: "text-blue-700 bg-blue-500/10 border-blue-500/30",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={t("share.kicker", "Collaboration inter-pôles")}
        title={t("share.title", "Espace de partage départemental")}
      >
        <Link
          href="/discussions"
          className="btn"
        >
          <MessageSquare size={16} /> {t("share.openDiscussions", "Ouvrir les discussions")}
        </Link>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DEPARTMENTS.map((dept) => {
          const Icon = dept.icon;
          return (
            <div
              key={dept.name}
              className="card lift flex flex-col justify-between p-5 space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div
                    className={`flex size-11 items-center justify-center rounded-2xl border ${dept.color}`}
                  >
                    <Icon size={22} />
                  </div>
                  <span className="tag bg-accent/15 text-accent-dark text-xs">
                    {t("share.active", "Actif")}
                  </span>
                </div>

                <div>
                  <h3 className="font-display font-bold text-base text-ink">
                    {dept.name}
                  </h3>
                  <div className="text-xs font-medium text-accent-dark mt-0.5">
                    {dept.tagline}
                  </div>
                </div>

                <p className="text-xs text-soft leading-relaxed">
                  {dept.desc}
                </p>
              </div>

              <div className="space-y-3 border-t border-line pt-3 text-xs">
                <div className="flex items-center justify-between text-soft">
                  <span className="flex items-center gap-1.5">
                    <Compass size={13} className="text-emerald-700" /> {t("share.activeMission", "Mission active")}
                  </span>
                  <span className="font-semibold text-ink truncate max-w-[150px]">
                    {dept.activeMission}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-soft">
                  <span>{dept.filesCount}</span>
                  <span>{dept.members}</span>
                </div>

                <Link
                  href="/discussions"
                  className="btn-ghost !min-h-8 text-xs flex items-center justify-center gap-1.5"
                >
                  <MessageSquare size={13} /> {t("share.joinChannel", "Rejoindre le canal")}
                </Link>
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </div>
  );
}
