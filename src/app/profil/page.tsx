"use client";

import PageHeader from "@/components/PageHeader";
import ProfilePanel from "@/components/ProfilePanel";
import { useTranslation } from "@/lib/i18n";

export default function Profil() {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <PageHeader kicker={t("profile.kicker", "Mon compte")} title={t("profile.title", "Mon profil")} />
      <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
        <ProfilePanel />
      </div>
    </div>
  );
}
