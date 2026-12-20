"use client";
import type { ReactNode } from "react";
import AdminGuard from "@/components/admin/AdminGuard";
import PageHeader from "@/components/PageHeader";
import { MaterielEmbed } from "@/components/materiel/Embed";
import { ADMIN_SECTIONS } from "@/lib/permissions";

/** Cadre commun des sous-pages de /admin/materiel (fiche équipement, réservation, transfert) : même bannière et même largeur que la page principale. */
export default function MaterielSubpage({ children }: { children: ReactNode }) {
  return (
    <AdminGuard anyOf={ADMIN_SECTIONS.materiel}>
      <div className="space-y-6">
        <PageHeader
          kickerKey="admin.pages.materiel.kicker"
          titleKey="admin.pages.materiel.title"
          descriptionKey="admin.pages.materiel.description"
        />
        <div className="mx-auto max-w-7xl px-3.5 pb-8 sm:px-6 lg:px-8">
          <MaterielEmbed>{children}</MaterielEmbed>
        </div>
      </div>
    </AdminGuard>
  );
}
