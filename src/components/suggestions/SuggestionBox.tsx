"use client";
import { useMemo, useState } from "react";
import { CheckCircle2, Lightbulb, Plus, X } from "lucide-react";
import Modal from "@/components/admin/Modal";
import PageHeader from "@/components/PageHeader";
import SiteScopeNotice from "@/components/SiteScopeNotice";
import QueryBoundary from "@/components/QueryBoundary";
import { can } from "@/lib/permissions";
import { suggestionStatus } from "@/lib/suggestions";
import { useMe, useMySuggestions, useSuggestionCategories, useSuggestions } from "@/lib/queries";
import { useTranslation } from "@/lib/i18n";
import SuggestionCard from "./SuggestionCard";
import SuggestionForm from "./SuggestionForm";

type Tab = "all" | "mine" | "todo";

/** Boîte à suggestions : le canal de remontée vers la RH et la Direction, avec un suivi visible de tous. */
export default function SuggestionBox() {
  const { data: me } = useMe();
  const { t } = useTranslation();
  const all = useSuggestions();
  const mine = useMySuggestions();
  const categories = useSuggestionCategories();
  const canProcess = can(me, "suggestions.manage");
  const canCreate = can(me, "suggestions.create");
  const [tab, setTab] = useState<Tab>("all");
  const [creating, setCreating] = useState(false);
  // Confirmation affichée après l'envoi (la modal se referme)
  const [sent, setSent] = useState<"named" | "anonymous" | null>(null);

  const colorOf = useMemo(() => new Map(categories.data?.map((c) => [c.id_categorie, c.couleur])), [categories.data]);

  // Suivi du mois en cours (reçues, traitées, en cours d'examen, anonymes)
  // (calculé seulement une fois les données reçues, donc dans le navigateur : pas de date au pré-rendu)
  const stats = useMemo(() => {
    if (!all.data) return [];
    const now = new Date();
    const month = all.data.filter((s) => {
      const d = new Date(s.date_creation);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    return [
      { label: t("suggestions.stats.received"), value: month.length },
      { label: t("suggestions.stats.processed"), value: month.filter((s) => suggestionStatus(s.statut).done).length },
      { label: t("suggestions.stats.reviewing"), value: month.filter((s) => s.statut === "en_etude").length },
      { label: t("suggestions.stats.anonymous"), value: month.filter((s) => s.est_anonyme).length },
    ];
  }, [all.data, t]);

  const todo = (all.data ?? []).filter((s) => !suggestionStatus(s.statut).done);
  const list = tab === "mine" ? mine : all;
  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "all", label: t("chat.filters.all") },
    { id: "mine", label: t("suggestions.tabs.mine") },
    ...(canProcess ? [{ id: "todo" as Tab, label: t("missions.obs.toProcess"), count: todo.length }] : []),
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        kicker={t("suggestions.kicker", "Communication ascendante")}
        title={t("suggestions.title", "Boîte à suggestions")}
        description={t("suggestions.description", "Vos idées et vos préoccupations arrivent directement à la RH et à la Direction. Chaque suggestion reçoit une réponse, visible par tous.")}
      >
        {canCreate && (
          <button data-dokotia="nouvelle-suggestion" type="button" className="btn" onClick={() => setCreating(true)}>
            <Plus size={16} aria-hidden /> {t("common.create", "Nouvelle suggestion")}
          </button>
        )}
      </PageHeader>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title={t("suggestions.new")}
        subtitle={t("suggestions.monthlyProcessing")}
        icon={<Lightbulb size={20} />}
      >
        <SuggestionForm
          onCancel={() => setCreating(false)}
          onSent={(anonyme) => {
            setCreating(false);
            setSent(anonyme ? "anonymous" : "named");
            setTab("mine");
          }}
        />
      </Modal>

      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 sm:px-6 lg:px-8">
        <SiteScopeNotice
          subject="les suggestions"
          feminine
          global="adressées à toute l’entreprise"
          own="que vous avez déposées"
          fullAccess={["suggestions.manage"]}
        />

        {/* ── Suivi du mois ── */}
        <section aria-label={t("suggestions.monthTracking")} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {(stats.length ? stats : [t("suggestions.stats.received"), t("suggestions.stats.processed"), t("suggestions.stats.reviewing"), t("suggestions.stats.anonymous")].map((label) => ({ label, value: null }))).map((s) => (
            <div key={s.label} className="card !p-4">
              <p className="font-display text-3xl font-bold text-ink">{s.value ?? "–"}</p>
              <p className="text-sm text-soft">{t("suggestions.stats.thisMonth", { label: s.label })}</p>
            </div>
          ))}
        </section>

        {sent && (
          <div role="status" className="flex items-start gap-3 rounded-xl bg-emerald-50 p-3.5 text-[15px] text-emerald-900 ring-1 ring-emerald-200">
            <CheckCircle2 size={20} aria-hidden className="mt-0.5 shrink-0 text-ok" />
            <p className="flex-1">
              <strong>{t("suggestions.thanks")}</strong> {sent === "anonymous" ? t("suggestions.sentAnonymous") : t("suggestions.sentNamed")}
            </p>
            <button type="button" aria-label={t("suggestions.hideMessage")} className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-emerald-100" onClick={() => setSent(null)}>
              <X size={15} aria-hidden />
            </button>
          </div>
        )}

        {/* ── Suivi ── */}
        <section className="space-y-3">
          <div role="tablist" aria-label={t("nav.suggestions")} className="flex w-fit rounded-xl bg-white p-1 ring-1 ring-line">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold transition-colors ${tab === t.id ? "bg-ink text-white" : "text-soft hover:text-ink"}`}
              >
                {t.label}
                {t.count !== undefined && t.count > 0 && <span className="rounded-full bg-accent px-1.5 text-xs font-bold text-white">{t.count}</span>}
              </button>
            ))}
          </div>

          <QueryBoundary query={list}>
            {(items) => {
              const shown = tab === "todo" ? todo : items;
              if (!shown.length) {
                return (
                  <div className="card py-12 text-center">
                    <p className="font-medium text-ink">
                      {tab === "mine" ? t("suggestions.emptyMine") : tab === "todo" ? t("suggestions.emptyTodo") : t("suggestions.emptyAll")}
                    </p>
                    <p className="mt-1 text-sm text-soft">{t("suggestions.emptyHint")}</p>
                  </div>
                );
              }
              return (
                <div className="space-y-2.5">
                  {shown.map((s) => (
                    <SuggestionCard key={s.id_suggestion} s={s} canProcess={canProcess} color={s.categorie ? colorOf.get(s.categorie) : undefined} />
                  ))}
                </div>
              );
            }}
          </QueryBoundary>
        </section>
      </div>
    </div>
  );
}
