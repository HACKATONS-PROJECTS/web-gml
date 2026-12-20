import AdminGuard from "@/components/admin/AdminGuard";
import { ADMIN_ACCESS } from "@/lib/permissions";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminGuard anyOf={ADMIN_ACCESS}>{children}</AdminGuard>;
}
