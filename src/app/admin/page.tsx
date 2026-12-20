"use client";

import AdminGuard from "@/components/admin/AdminGuard";
import AdminOverview from "@/components/admin/AdminOverview";
import PageHeader from "@/components/PageHeader";
import { ADMIN_ACCESS } from "@/lib/permissions";
import { useTranslation } from "@/lib/i18n";

export default function AdminHome() {
  const { t } = useTranslation();

  return (
    <AdminGuard anyOf={ADMIN_ACCESS}>
      <div className="space-y-6">
        <PageHeader kicker={t("nav.administration", "Administration")} title={t("nav.adminOverview", "Vue d’ensemble")} />
        <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
          <AdminOverview />
        </div>
      </div>
    </AdminGuard>
  );
}
