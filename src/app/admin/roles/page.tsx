import AdminGuard from "@/components/admin/AdminGuard";
import { ADMIN_SECTIONS } from "@/lib/permissions";
import RolesManager from "@/components/admin/RolesManager";
import PageHeader from "@/components/PageHeader";

export default function Roles() {
  return (
    <AdminGuard anyOf={ADMIN_SECTIONS.roles}>
      <div className="space-y-6">
        <PageHeader kickerKey="nav.administration" kicker="Administration" titleKey="admin.pages.roles.title" />
        <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
          <RolesManager />
        </div>
      </div>
    </AdminGuard>
  );
}
