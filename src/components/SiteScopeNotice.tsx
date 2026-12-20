"use client";

import { Info } from "lucide-react";
import { can } from "@/lib/permissions";
import { useMe } from "@/lib/queries";
import { useTranslation } from "@/lib/i18n";

export type ScopeNoticeKey = "projects" | "missions" | "equipment" | "calendar" | "documents" | "suggestions";

function resolveScopeKey(scopeKey?: ScopeNoticeKey, subject?: string): ScopeNoticeKey | null {
  if (scopeKey) return scopeKey;
  if (!subject) return null;
  const s = subject.toLowerCase();
  if (s.includes("projet")) return "projects";
  if (s.includes("mission")) return "missions";
  if (s.includes("équipement") || s.includes("equipement")) return "equipment";
  if (s.includes("activité") || s.includes("activite")) return "calendar";
  if (s.includes("document")) return "documents";
  if (s.includes("suggestion")) return "suggestions";
  return null;
}

/**
 * Rappelle que les données affichées sont limitées aux sites d'affiliation de l'utilisateur,
 * sauf s'il dispose de la permission transversale organization.all_sites
 * ou d'une permission de gestion du module (`fullAccess`) qui lui donne une vue complète.
 * `global` décrit les éléments visibles par tous, `own` ceux qui le concernent (null pour l'omettre).
 */
export default function SiteScopeNotice({
  scopeKey,
  subject = "les éléments",
  feminine = false,
  global = "sans site",
  own = "dont vous êtes responsable",
  fullAccess = [],
}: {
  scopeKey?: ScopeNoticeKey;
  subject?: string;
  feminine?: boolean;
  global?: string;
  own?: string | null;
  fullAccess?: string[];
}) {
  const { data: me } = useMe();
  const { t } = useTranslation();

  if (!me || can(me, "organization.all_sites") || fullAccess.some((code) => can(me, code))) return null;

  const sites = (me.sites_details ?? []).map((s) => s.nom);
  const resolvedKey = resolveScopeKey(scopeKey, subject);

  // Si on a une clé de scope reconnue, on utilise la traduction dédiée
  if (resolvedKey) {
    if (sites.length > 0) {
      return (
        <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm text-blue-900">
          <Info size={16} className="mt-0.5 shrink-0" />
          <p>
            {t(`notices.siteScope.${resolvedKey}.affiliated`, { sites: sites.join(", ") })}
          </p>
        </div>
      );
    }

    return (
      <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm text-blue-900">
        <Info size={16} className="mt-0.5 shrink-0" />
        <p>{t(`notices.siteScope.${resolvedKey}.unassigned`)}</p>
      </div>
    );
  }

  // Fallback générique
  const pronom = feminine ? "celles" : "ceux";
  const suite = own ? ` et ${pronom} ${own}` : "";

  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm text-blue-900">
      <Info size={16} className="mt-0.5 shrink-0" />
      <p>
        {sites.length > 0 ? (
          <>
            Vous voyez {subject} de vos sites d’affiliation (<strong>{sites.join(", ")}</strong>),{" "}
            {own ? `${pronom} ${global}${suite}` : `et ${pronom} ${global}`}.
          </>
        ) : (
          <>
            Vous n’êtes rattaché à aucun site : {feminine ? "seules" : "seuls"} {subject} {global}
            {suite} sont visibles. Contactez un administrateur pour être affilié à un site.
          </>
        )}
      </p>
    </div>
  );
}
