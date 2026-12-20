import AdminGuard from "@/components/admin/AdminGuard";
import { ADMIN_SECTIONS } from "@/lib/permissions";
import GamificationManager from "@/components/admin/GamificationManager";
import PageHeader from "@/components/PageHeader";

export default function AdminAnimationPage() {
  return (
    <AdminGuard anyOf={ADMIN_SECTIONS.animation}>
      <div className="space-y-6">
        <PageHeader
          kickerKey="admin.pages.animation.kicker"
          titleKey="admin.pages.animation.title"
          descriptionKey="admin.pages.animation.description"
        />
        <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
          <GamificationManager />
        </div>
      </div>
    </AdminGuard>
  );
}
