// export const instant = false;

import AdminGuard from "@/components/admin/AdminGuard";
import { ADMIN_SECTIONS } from "@/lib/permissions";
import UsersManager from "@/components/admin/UsersManager";
import PageHeader from "@/components/PageHeader";

export default function Utilisateurs() {
  return (
    <AdminGuard anyOf={ADMIN_SECTIONS.utilisateurs}>
      <div className="space-y-6">
        <PageHeader kickerKey="nav.administration" kicker="Administration" titleKey="admin.pages.utilisateurs.title" />
        <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
          <UsersManager />
        </div>
      </div>
    </AdminGuard>
  );
}
