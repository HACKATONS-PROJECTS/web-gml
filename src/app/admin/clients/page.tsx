import AdminGuard from "@/components/admin/AdminGuard";
import { ADMIN_SECTIONS } from "@/lib/permissions";
import ClientsManager from "@/components/admin/ClientsManager";
import PageHeader from "@/components/PageHeader";

export default function ClientsAdminPage() {
  return (
    <AdminGuard anyOf={ADMIN_SECTIONS.clients}>
      <div className="space-y-6">
        <PageHeader
          kickerKey="admin.pages.clients.kicker"
          titleKey="admin.pages.clients.title"
          descriptionKey="admin.pages.clients.description"
        />
        <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
          <ClientsManager />
        </div>
      </div>
    </AdminGuard>
  );
}
