"use client";
import { tr } from "@/lib/i18n-core";
import { Loader2, ShieldAlert } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { canAny } from "@/lib/permissions";
import { useMe } from "@/lib/queries";

// Garde d'interface : cache les écrans aux profils sans droit. La vraie protection est celle de l'API Django
// (RBACPermission renvoie 403 sur chaque action non autorisée).
export default function AdminGuard({ anyOf, children }: { anyOf: readonly string[] | string[]; children: React.ReactNode }) {
  const { data: me, isPending } = useMe();
  if (isPending) return <div role="status" className="flex items-center gap-2 py-6 text-sm text-soft"><Loader2 size={16} className="animate-spin" aria-hidden /> {tr("admin.guard.checking")}</div>;
  if (!canAny(me, anyOf)) {
    return (
      <>
        <PageHeader kicker={tr("nav.administration")} title={tr("admin.guard.denied")} />
        <div className="card flex max-w-xl items-start gap-3"><ShieldAlert className="mt-0.5 shrink-0 text-accent-dark" size={22} aria-hidden />
          <p className="leading-relaxed">{tr("admin.guard.deniedText")}</p></div>
      </>
    );
  }
  return <>{children}</>;
}
