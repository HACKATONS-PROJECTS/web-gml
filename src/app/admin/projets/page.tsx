import AdminGuard from "@/components/admin/AdminGuard";
import { ADMIN_SECTIONS } from "@/lib/permissions";
import ProjectsManager from "@/components/admin/ProjectsManager";
import PageHeader from "@/components/PageHeader";

export default function ProjetsAdminPage() {
  return (
    <AdminGuard anyOf={ADMIN_SECTIONS.projets}>
      <div className="space-y-6">
        <PageHeader
          kickerKey="admin.pages.projets.kicker"
          titleKey="admin.pages.projets.title"
          descriptionKey="admin.pages.projets.description"
        />
        <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
          <ProjectsManager />
        </div>
      </div>
    </AdminGuard>
  );
}
