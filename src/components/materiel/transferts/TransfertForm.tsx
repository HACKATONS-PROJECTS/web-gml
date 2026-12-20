"use client";
import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowRight, MapPinOff, Search, ShieldOff } from "lucide-react";
import { Button, buttonClasses, Card, EmptyState, ErrorState, Field, Input, Select, Skeleton, StatusBadge, Textarea, useToast } from "@/components/materiel/ui";
import { ApiError, getErrorMessage } from "@/lib/materiel/api";
import type { EquipementListItem } from "@/lib/materiel/api/materiel";
import { useCreateTransfert, useEquipementsAll, usePermissions, useSites } from "@/lib/materiel/queries";
import { tr } from "@/lib/i18n-core";

/** Lit `?equipement=<id>` et remonte le formulaire quand il change (l'état des routes quittées est conservé). */
export function TransfertFormFromParams() {
  const equipement = useSearchParams().get("equipement") ?? "";
  return <TransfertForm key={equipement} initialEquipement={equipement} />;
}

const FORM_FIELDS = ["equipement", "site_origine", "site_destination", "motif"];
const label = (e: EquipementListItem) => `${e.nom}${e.reference ? ` — ${e.reference}` : ""}`;

export function TransfertForm({ initialEquipement = "" }: { initialEquipement?: string }) {
  const router = useRouter();
  const toast = useToast();
  const { can } = usePermissions();
  const canSites = can("organization.view");

  const equipements = useEquipementsAll();
  const sites = useSites({ enabled: canSites });
  const create = useCreateTransfert();

  const [equipementId, setEquipementId] = useState(initialEquipement);
  const [destination, setDestination] = useState("");
  const [motif, setMotif] = useState("");
  const [search, setSearch] = useState("");

  const all = useMemo(() => equipements.data ?? [], [equipements.data]);
  const selected = all.find((e) => e.id_equipement === equipementId);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? all.filter((e) => [e.nom, e.reference, e.marque, e.modele, e.site_nom].some((v) => v?.toLowerCase().includes(q)))
      : all;
    // Garder l'équipement choisi visible même s'il ne correspond plus à la recherche.
    return selected && !list.includes(selected) ? [selected, ...list] : list;
  }, [all, search, selected]);

  const destinations = (sites.data ?? []).filter((s) => s.id_site !== selected?.site);
  const fields = create.error instanceof ApiError ? create.error.fields : undefined;
  // Erreurs DRF : par champ sous chaque contrôle ; non_field_errors (ex. origine = destination) ou autres en bandeau.
  const fieldErrorShown = !!fields && Object.keys(fields).some((k) => FORM_FIELDS.includes(k));
  const globalError = !create.error
    ? null
    : (fields?.non_field_errors?.join(" ") ?? (fieldErrorShown ? null : getErrorMessage(create.error)));

  const missingSite = !!selected && !selected.site;
  const prefillUnknown = !!initialEquipement && equipements.isSuccess && !all.some((e) => e.id_equipement === initialEquipement);
  const canSubmit = !!selected?.site && !!destination && destination !== selected.site && !create.isPending;

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!selected?.site || !destination) return;
    create.mutate(
      { equipement: selected.id_equipement, site_origine: selected.site, site_destination: destination, motif: motif.trim() || undefined },
      {
        onSuccess: (t) => {
          toast.success(tr("materiel.transfert_demande", "Transfert demandé"), `${t.equipement_nom} : ${t.site_origine_nom ?? "—"} → ${t.site_destination_nom ?? "—"}`);
          router.push(`/admin/materiel/transferts/${t.id_transfert}`);
        },
        onError: (e) => toast.error(tr("materiel.creation_du_transfert_impossible", "Création du transfert impossible"), getErrorMessage(e)),
      },
    );
  };

  if (!canSites) {
    return (
      <Card>
        <EmptyState
          icon={<ShieldOff size={22} />}
          title={tr("materiel.acces_aux_sites_requis", "Accès aux sites requis")}
          description={tr("materiel.pour_choisir_un_site_de_destination", "Pour choisir un site de destination, vous devez pouvoir consulter les sites de l’organisation. Contactez un administrateur.")}
        />
      </Card>
    );
  }

  if (equipements.isError || sites.isError) {
    return (
      <Card>
        <ErrorState
          message={getErrorMessage(equipements.error ?? sites.error)}
          onRetry={() => {
            if (equipements.isError) equipements.refetch();
            if (sites.isError) sites.refetch();
          }}
          retrying={equipements.isFetching || sites.isFetching}
        />
      </Card>
    );
  }

  if (equipements.isPending || sites.isPending) {
    return (
      <Card>
        <div className="space-y-4" aria-busy>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-24 w-full" />
        </div>
      </Card>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-2xl space-y-6">
      <Card title={tr("materiel.equipement", "Équipement")} description={tr("materiel.le_site_d_origine_est_le_site_actuel", "Le site d’origine est le site actuel de l’équipement.")}>
        <div className="space-y-4">
          {prefillUnknown && (
            <p role="alert" className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
              <AlertTriangle size={16} aria-hidden className="mt-0.5 shrink-0" />
              {tr("materiel.l_equipement_demande_est_introuvable", "L’équipement demandé est introuvable ou ne fait pas partie de vos sites. Choisissez-en un autre.")}</p>
          )}
          <div className="relative">
            <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr("materiel.filtrer_par_nom_reference_marque_site", "Filtrer par nom, référence, marque, site…")}
              aria-label={tr("materiel.filtrer_les_equipements", "Filtrer les équipements")}
              className="pl-9"
            />
          </div>
          <Field label={tr("materiel.equipement", "Équipement")} required error={fields?.equipement}>
            <Select
              value={equipementId}
              onChange={(e) => {
                setEquipementId(e.target.value);
                setDestination("");
              }}
              placeholder={filtered.length ? tr("materiel.choisir_un_equipement", "Choisir un équipement") : tr("materiel.aucun_equipement_trouve", "Aucun équipement trouvé")}
            >
              {filtered.map((e) => (
                <option key={e.id_equipement} value={e.id_equipement}>
                  {label(e)}
                  {e.site_nom ? ` (${e.site_nom})` : " (sans site)"}
                </option>
              ))}
            </Select>
          </Field>

          {selected && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm">
              <Link href={`/admin/materiel/${selected.id_equipement}`} className="font-medium text-fg hover:text-accent-fg hover:underline">
                {selected.nom}
              </Link>
              <StatusBadge kind="equipement" value={selected.etat} />
            </div>
          )}

          {missingSite && (
            <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
              <MapPinOff size={16} aria-hidden className="mt-0.5 shrink-0" />
              {tr("materiel.cet_equipement_n_est_rattache_a_aucun", "Cet équipement n’est rattaché à aucun site : il ne peut pas être transféré. Affectez-lui d’abord un site depuis sa fiche.")}</p>
          )}
          {selected && selected.site && selected.etat !== "disponible" && (
            <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
              <AlertTriangle size={16} aria-hidden className="mt-0.5 shrink-0" />
              {tr("materiel.cet_equipement_n_est_pas_disponible", "Cet équipement n’est pas disponible actuellement : vérifiez qu’il peut être déplacé.")}</p>
          )}
        </div>
      </Card>

      <Card title={tr("materiel.trajet", "Trajet")}>
        <div className="grid items-start gap-4 sm:grid-cols-[1fr_auto_1fr]">
          <Field label={tr("materiel.site_d_origine", "Site d’origine")} hint={tr("materiel.deduit_de_l_equipement", "Déduit de l’équipement")} error={fields?.site_origine}>
            <Input value={selected ? (selected.site_nom ?? tr("materiel.aucun_site", "Aucun site")) : ""} placeholder="—" readOnly disabled />
          </Field>
          <ArrowRight size={18} aria-hidden className="mx-auto hidden text-fg-subtle sm:mt-9 sm:block" />
          <Field label={tr("materiel.site_de_destination", "Site de destination")} required error={fields?.site_destination}>
            <Select
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              disabled={!selected?.site}
              placeholder={!selected?.site ? tr("materiel.choisir_d_abord_un_equipement", "Choisir d’abord un équipement") : destinations.length ? tr("materiel.choisir_un_site", "Choisir un site") : tr("materiel.aucun_autre_site", "Aucun autre site")}
              options={destinations.map((s) => ({ value: s.id_site, label: s.est_siege ? tr("materiel.x_siege", { nom: s.nom }, "{nom} (siège)") : s.nom }))}
            />
          </Field>
        </div>
      </Card>

      <Card title={tr("materiel.motif", "Motif")}>
        <Field label={tr("materiel.motif_du_transfert", "Motif du transfert")} hint={tr("materiel.facultatif_ex_besoin_pour_une_mission", "Facultatif — ex. besoin pour une mission sur place.")} error={fields?.motif}>
          <Textarea value={motif} onChange={(e) => setMotif(e.target.value)} rows={3} maxLength={2000} />
        </Field>
      </Card>

      {globalError && (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          <AlertTriangle size={16} aria-hidden className="mt-0.5 shrink-0" />
          {globalError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href="/admin/materiel?tab=transferts" className={buttonClasses("secondary", "md")}>
          {tr("materiel.annuler", "Annuler")}</Link>
        <Button type="submit" loading={create.isPending} disabled={!canSubmit}>
          {tr("materiel.demander_le_transfert", "Demander le transfert")}</Button>
      </div>
    </form>
  );
}
