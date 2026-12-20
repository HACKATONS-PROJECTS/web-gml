import { Suspense } from "react";
import AdminGuard from "@/components/admin/AdminGuard";
import { ADMIN_SECTIONS } from "@/lib/permissions";
import MaterielManager from "@/components/admin/MaterielManager";
import PageHeader from "@/components/PageHeader";

export default function MaterielAdminPage() {
  return (
    <AdminGuard anyOf={ADMIN_SECTIONS.materiel}>
      <div className="space-y-6">
        <PageHeader
          kickerKey="admin.pages.materiel.kicker"
          titleKey="admin.pages.materiel.title"
          descriptionKey="admin.pages.materiel.description"
        />
        <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
          <Suspense fallback={null}>
            <MaterielManager />
          </Suspense>
        </div>
      </div>
    </AdminGuard>
  );
}
