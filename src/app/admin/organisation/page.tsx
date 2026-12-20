import AdminGuard from "@/components/admin/AdminGuard";
import { ADMIN_SECTIONS } from "@/lib/permissions";
import OrganizationManager from "@/components/admin/OrganizationManager";
import PageHeader from "@/components/PageHeader";

export default function OrganisationAdminPage() {
  return (
    <AdminGuard anyOf={ADMIN_SECTIONS.organisation}>
      <div className="space-y-6">
        <PageHeader
          kickerKey="admin.pages.organisation.kicker"
          titleKey="admin.pages.organisation.title"
          descriptionKey="admin.pages.organisation.description"
        />
        <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
          <OrganizationManager />
        </div>
      </div>
    </AdminGuard>
  );
}
