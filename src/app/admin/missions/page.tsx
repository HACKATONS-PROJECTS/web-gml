import AdminGuard from "@/components/admin/AdminGuard";
import { ADMIN_SECTIONS } from "@/lib/permissions";
import MissionsManager from "@/components/admin/MissionsManager";
import PageHeader from "@/components/PageHeader";

export default function MissionsAdminPage() {
  return (
    <AdminGuard anyOf={ADMIN_SECTIONS.missions}>
      <div className="space-y-6">
        <PageHeader kickerKey="nav.administration" kicker="Administration" titleKey="admin.pages.missions.title" />
        <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
          <MissionsManager />
        </div>
      </div>
    </AdminGuard>
  );
}
