"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Plus, Search, TriangleAlert, Wrench, X } from "lucide-react";
import { RequirePerm } from "@/components/materiel/auth/RequirePerm";
import {
  Button, buttonClasses, Card, DataTable, EmptyState, ErrorState, Input, PageHeader, Pagination, Select, StatusBadge,
  type Column,
} from "@/components/materiel/ui";
import { cn } from "@/lib/materiel/cn";
import { getErrorMessage, type Maintenance, type MaintenanceStatut, type MaintenanceType } from "@/lib/materiel/api";
import { fmtDate, fmtFCFA } from "@/lib/materiel/format";
import { PERM } from "@/lib/materiel/permissions";
import { useEquipementsAll, useMaintenances } from "@/lib/materiel/queries";
import { options } from "@/lib/materiel/status";
import { useDebounced } from "@/lib/materiel/useDebounced";
import { equipementLabel } from "./shared";
import { tr } from "@/lib/i18n-core";

const STATUTS = options("maintenance");
const TYPES = options("maintenanceType");

/** Liste des maintenances, filtres synchronisés avec l'URL (statut, type, equipement, q, page). */
export function MaintenancesList() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const statut = (sp.get("statut") ?? "") as MaintenanceStatut | "";
  const type = (sp.get("type") ?? "") as MaintenanceType | "";
  const equipement = sp.get("equipement") ?? "";
  const q = sp.get("q") ?? "";
  const page = Math.max(1, Number(sp.get("page")) || 1);

  /** Met à jour l'URL ; tout changement de filtre revient à la page 1. */
  const setParams = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(sp.toString());
    if (!("page" in patch)) next.delete("page");
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === "" || (k === "page" && v === 1)) next.delete(k);
      else next.set(k, String(v));
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // Recherche : saisie locale, poussée dans l'URL après un court délai.
  const [search, setSearch] = useState(q);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced.trim() !== q) setParams({ q: debounced.trim() });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ne réagit qu'à la saisie
  }, [debounced]);

  const list = useMaintenances({ statut, type_maintenance: type, equipement, search: q, page });
  const signales = useMaintenances({ statut: "signale" });
  const enCours = useMaintenances({ statut: "en_cours" });
  const equipements = useEquipementsAll();

  const equipementOptions = useMemo(
    () => (equipements.data ?? []).map((e) => ({ value: e.id_equipement, label: equipementLabel(e) })).sort((a, b) => a.label.localeCompare(b.label, "fr")),
    [equipements.data],
  );

  const hasFilters = !!(statut || type || equipement || q);

  const columns: Column<Maintenance>[] = [
    {
      key: "equipement",
      header: tr("materiel.equipement", "Équipement"),
      cell: (m) => (
        <Link
          href={`/materiel/equipements/${m.equipement}`}
          onClick={(e) => e.stopPropagation()}
          className="font-medium text-fg hover:text-accent-fg hover:underline"
        >
          {m.equipement_nom}
        </Link>
      ),
    },
    { key: "type", header: tr("materiel.type", "Type"), cell: (m) => <StatusBadge kind="maintenanceType" value={m.type_maintenance} /> },
    { key: "statut", header: tr("materiel.statut", "Statut"), cell: (m) => <StatusBadge kind="maintenance" value={m.statut} /> },
    {
      key: "signale",
      header: tr("materiel.signale", "Signalé"),
      hideOnMobile: true,
      cell: (m) => (
        <div className="leading-tight">
          <div>{m.signale_par_nom || "—"}</div>
          <div className="text-xs text-fg-subtle tabular-nums">{fmtDate(m.date_signalement)}</div>
        </div>
      ),
    },
    { key: "traite", header: tr("materiel.traite_par", "Traité par"), hideOnMobile: true, cell: (m) => m.traite_par_nom || <span className="text-fg-subtle">—</span> },
    { key: "cout", header: tr("materiel.cout", "Coût"), align: "right", hideOnMobile: true, cell: (m) => <span className="tabular-nums">{fmtFCFA(m.cout)}</span> },
    { key: "prestataire", header: tr("materiel.prestataire", "Prestataire"), hideOnMobile: true, cell: (m) => m.prestataire || <span className="text-fg-subtle">—</span> },
  ];

  return (
    <>
      <PageHeader
        title={tr("materiel.maintenances", "Maintenances")}
        description={tr("materiel.signalements_interventions_et_suivi", "Signalements, interventions et suivi des réparations.")}
        actions={
          <RequirePerm perm={PERM.MANAGE}>
            <Link href="/materiel/maintenances/nouvelle" className={buttonClasses("primary", "md")}>
              <Plus size={16} aria-hidden /> {tr("materiel.signaler_une_maintenance", "Signaler une maintenance")}</Link>
          </RequirePerm>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <CounterButton
          label={tr("materiel.signalees", "Signalées")}
          hint={tr("materiel.en_attente_de_traitement", "En attente de traitement")}
          icon={<TriangleAlert size={18} />}
          value={signales.data?.count}
          loading={signales.isPending}
          active={statut === "signale"}
          tone="warning"
          onClick={() => setParams({ statut: statut === "signale" ? "" : "signale" })}
        />
        <CounterButton
          label={tr("materiel.en_cours", "En cours")}
          hint={tr("materiel.equipements_en_maintenance", "Équipements en maintenance")}
          icon={<Wrench size={18} />}
          value={enCours.data?.count}
          loading={enCours.isPending}
          active={statut === "en_cours"}
          tone="accent"
          onClick={() => setParams({ statut: statut === "en_cours" ? "" : "en_cours" })}
        />
      </div>

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center">
          <div className="relative lg:flex-1">
            <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
            <Input
              type="search"
              aria-label={tr("materiel.rechercher", "Rechercher")}
              placeholder={tr("materiel.description_actions_prestataire", "Description, actions, prestataire…")}
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex">
            <Select aria-label={tr("materiel.statut", "Statut")} className="lg:w-40" placeholder={tr("materiel.tous_les_statuts", "Tous les statuts")} options={STATUTS} value={statut} onChange={(e) => setParams({ statut: e.target.value })} />
            <Select aria-label={tr("materiel.type", "Type")} className="lg:w-48" placeholder={tr("materiel.tous_les_types", "Tous les types")} options={TYPES} value={type} onChange={(e) => setParams({ type: e.target.value })} />
            <Select
              aria-label={tr("materiel.equipement", "Équipement")}
              className="lg:w-56"
              placeholder={equipements.isPending ? tr("materiel.chargement", "Chargement…") : tr("materiel.tous_les_equipements", "Tous les équipements")}
              options={equipementOptions}
              value={equipement}
              onChange={(e) => setParams({ equipement: e.target.value })}
            >
              {/* Équipement de l'URL absent de la liste (ex. hors de vos sites) : garder la valeur sélectionnable. */}
              {equipement && equipements.data && !equipementOptions.some((o) => o.value === equipement) && (
                <option value={equipement}>{tr("materiel.equipement_selectionne", "Équipement sélectionné")}</option>
              )}
            </Select>
          </div>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              icon={<X size={14} aria-hidden />}
              onClick={() => {
                setSearch("");
                router.replace(pathname, { scroll: false });
              }}
            >
              {tr("materiel.reinitialiser", "Réinitialiser")}</Button>
          )}
        </div>

        {list.isError ? (
          <div className="p-4">
            <ErrorState message={getErrorMessage(list.error)} onRetry={() => list.refetch()} retrying={list.isFetching} />
          </div>
        ) : (
          <>
            <DataTable
              caption={tr("materiel.liste_des_maintenances", "Liste des maintenances")}
              columns={columns}
              rows={list.data?.results}
              rowKey={(m) => m.id_maintenance}
              loading={list.isFetching}
              onRowClick={(m) => router.push(`/materiel/maintenances/${m.id_maintenance}`)}
              empty={
                hasFilters ? (
                  <EmptyState title={tr("materiel.aucune_maintenance_ne_correspond", "Aucune maintenance ne correspond")} description={tr("materiel.modifiez_ou_reinitialisez_les_filtres", "Modifiez ou réinitialisez les filtres.")} />
                ) : (
                  <EmptyState
                    icon={<CheckCircle2 size={22} />}
                    title={tr("materiel.aucune_maintenance", "Aucune maintenance")}
                    description={tr("materiel.les_pannes_signalees_et_interventions", "Les pannes signalées et interventions planifiées apparaîtront ici.")}
                    action={
                      <RequirePerm perm={PERM.MANAGE}>
                        <Link href="/materiel/maintenances/nouvelle" className={buttonClasses("secondary", "sm")}>
                          <Plus size={14} aria-hidden /> {tr("materiel.signaler_une_maintenance", "Signaler une maintenance")}</Link>
                      </RequirePerm>
                    }
                  />
                )
              }
            />
            <Pagination page={page} count={list.data?.count ?? 0} onPageChange={(p) => setParams({ page: p })} className="border-t border-border" />
          </>
        )}
      </Card>
    </>
  );
}

function CounterButton({
  label, hint, icon, value, loading, active, tone, onClick,
}: {
  label: string; hint: string; icon: React.ReactNode; value: number | undefined; loading: boolean; active: boolean; tone: "warning" | "accent"; onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex items-center gap-4 rounded-card border bg-surface p-4 text-left transition-colors hover:border-border-strong hover:bg-surface-2",
        active ? (tone === "warning" ? "border-warning/60" : "border-accent-fg/60") : "border-border",
      )}
    >
      <span aria-hidden className={cn("rounded-full p-2.5", tone === "warning" ? "bg-warning-soft text-warning" : "bg-accent-soft text-accent-fg")}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-fg-muted">{label}</span>
        <span className="block text-xs text-fg-subtle">{hint}</span>
      </span>
      <span className="text-2xl font-semibold tabular-nums text-fg">{loading ? "…" : value ?? "—"}</span>
    </button>
  );
}
