"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { FolderTree, Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, PageHeader, Select, Skeleton, useToast,
} from "@/components/materiel/ui";
import { getErrorMessage, type Categorie } from "@/lib/materiel/api";
import { trn } from "@/lib/materiel/format";
import { PERM } from "@/lib/materiel/permissions";
import { useCategories, useDeleteCategorie, usePermissions } from "@/lib/materiel/queries";
import { CategorieFormModal } from "./CategorieFormModal";
import { CategorieIcon } from "./CategorieIcon";
import { tr } from "@/lib/i18n-core";

type StatutFilter = "" | "actives" | "inactives";

const normalize = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function CategoriesView() {
  const { can } = usePermissions();
  const canManage = can(PERM.MANAGE);
  const q = useCategories();
  const toast = useToast();
  const remove = useDeleteCategorie();

  const [search, setSearch] = useState("");
  const [statut, setStatut] = useState<StatutFilter>("");
  const [editing, setEditing] = useState<Categorie | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Categorie | null>(null);

  const all = useMemo(() => q.data ?? [], [q.data]);
  const rows = useMemo(() => {
    const s = normalize(search.trim());
    return all.filter((c) =>
      (statut === "" || (statut === "actives" ? c.est_active : !c.est_active)) &&
      (!s || normalize(`${c.nom} ${c.description}`).includes(s)),
    );
  }, [all, search, statut]);
  const nextOrdre = all.length ? Math.max(...all.map((c) => c.ordre)) + 1 : 0;
  const totalEquipements = all.reduce((n, c) => n + c.nb_equipements, 0);
  const filtered = search.trim() !== "" || statut !== "";

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (c: Categorie) => { setEditing(c); setFormOpen(true); };

  const confirmDelete = () => {
    if (!toDelete) return;
    const nom = toDelete.nom;
    remove.mutate(toDelete.id_categorie, {
      onSuccess: () => { toast.success(tr("materiel.categorie_supprimee", "Catégorie supprimée"), nom); setToDelete(null); },
      onError: (e) => toast.error(tr("materiel.suppression_impossible", "Suppression impossible"), getErrorMessage(e)),
    });
  };

  return (
    <>
      <PageHeader
        title={tr("materiel.categories", "Catégories")}
        description={tr("materiel.classement_du_materiel_cameras_micros", "Classement du matériel (caméras, micros, drones…).")}
        actions={canManage && <Button icon={<Plus size={16} aria-hidden />} onClick={openCreate}>{tr("materiel.nouvelle_categorie", "Nouvelle catégorie")}</Button>}
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("materiel.rechercher_une_categorie", "Rechercher une catégorie")}
            aria-label={tr("materiel.rechercher_une_categorie", "Rechercher une catégorie")}
            className="pl-9"
          />
        </div>
        <div className="sm:w-48">
          <Select
            aria-label={tr("materiel.filtrer_par_statut", "Filtrer par statut")}
            value={statut}
            onChange={(e) => setStatut(e.target.value as StatutFilter)}
            options={[
              { value: "", label: tr("materiel.toutes", "Toutes") },
              { value: "actives", label: tr("materiel.actives", "Actives") },
              { value: "inactives", label: tr("materiel.inactives", "Inactives") },
            ]}
          />
        </div>
        {q.data && (
          <p className="text-sm text-fg-muted sm:ml-auto" aria-live="polite">
            {`${trn(rows.length, "materiel.n_categories", "{n} catégorie", "{n} catégories")} · ${trn(totalEquipements, "materiel.n_equipements_classes", "{n} équipement classé", "{n} équipements classés")}`}</p>
        )}
      </div>

      {q.isError && !q.data ? (
        <ErrorState message={getErrorMessage(q.error)} onRetry={() => q.refetch()} retrying={q.isFetching} />
      ) : q.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy>
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-40 w-full rounded-card" />)}
        </div>
      ) : rows.length === 0 ? (
        <Card>
          {filtered ? (
            <EmptyState
              icon={<Search size={22} />}
              title={tr("materiel.aucune_categorie_ne_correspond", "Aucune catégorie ne correspond")}
              description={tr("materiel.modifiez_la_recherche_ou_le_filtre_de", "Modifiez la recherche ou le filtre de statut.")}
              action={<Button variant="secondary" onClick={() => { setSearch(""); setStatut(""); }}>{tr("materiel.effacer_les_filtres", "Effacer les filtres")}</Button>}
            />
          ) : (
            <EmptyState
              icon={<FolderTree size={22} />}
              title={tr("materiel.aucune_categorie", "Aucune catégorie")}
              description={tr("materiel.creez_des_categories_pour_classer_le", "Créez des catégories pour classer le matériel et filtrer l’inventaire.")}
              action={canManage && <Button icon={<Plus size={16} aria-hidden />} onClick={openCreate}>{tr("materiel.nouvelle_categorie", "Nouvelle catégorie")}</Button>}
            />
          )}
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((c) => (
            <li key={c.id_categorie}>
              <CategorieCard categorie={c} canManage={canManage} onEdit={() => openEdit(c)} onDelete={() => setToDelete(c)} />
            </li>
          ))}
        </ul>
      )}

      {canManage && (
        <>
          <CategorieFormModal open={formOpen} onClose={() => setFormOpen(false)} categorie={editing} nextOrdre={nextOrdre} />
          <ConfirmDialog
            open={!!toDelete}
            onClose={() => setToDelete(null)}
            onConfirm={confirmDelete}
            loading={remove.isPending}
            tone="danger"
            title={tr("materiel.supprimer_la_categorie", "Supprimer la catégorie ?")}
            confirmLabel={tr("materiel.supprimer", "Supprimer")}
            message={
              toDelete && (
                <>
                  {tr("materiel.la_categorie", "La catégorie")}{" "}<strong className="text-fg">{toDelete.nom}</strong>{" "}{tr("materiel.sera_supprimee_definitivement", "sera supprimée définitivement.")}{" "}
                  {toDelete.nb_equipements > 0
                    ? trn(toDelete.nb_equipements, "materiel.equipements_sans_categorie", "Son équipement ne sera pas supprimé mais n’aura plus de catégorie.", "Ses {n} équipements ne seront pas supprimés mais n’auront plus de catégorie.")
                    : tr("materiel.aucun_equipement_n_y_est_rattache", "Aucun équipement n’y est rattaché.")}
                </>
              )
            }
          />
        </>
      )}
    </>
  );
}

function CategorieCard({ categorie: c, canManage, onEdit, onDelete }: {
  categorie: Categorie; canManage: boolean; onEdit: () => void; onDelete: () => void;
}) {
  return (
    <article className={`flex h-full flex-col rounded-card border border-border bg-surface p-4 transition-colors hover:border-border-strong ${c.est_active ? "" : "opacity-75"}`}>
      <div className="flex flex-1 items-start gap-3">
        <CategorieIcon icone={c.icone} couleur={c.couleur} nom={c.nom} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-sm font-semibold text-fg">{c.nom}</h2>
            {c.est_active ? <Badge tone="success" dot>{tr("materiel.active", "Active")}</Badge> : <Badge tone="neutral" dot>{tr("materiel.inactive", "Inactive")}</Badge>}
          </div>
          <p className="mt-1 line-clamp-2 text-sm text-fg-muted">{c.description || <span className="text-fg-subtle">{tr("materiel.pas_de_description", "Pas de description")}</span>}</p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
        <div className="flex min-w-0 items-center gap-3 text-sm">
          <Link
            href={`/materiel/equipements?categorie=${c.id_categorie}`}
            className="inline-flex items-center gap-1.5 rounded text-accent-fg hover:underline"
          >
            <Package size={14} aria-hidden />
            {trn(c.nb_equipements, "materiel.n_equipements", "{n} équipement", "{n} équipements")}</Link>
          <span className="text-xs text-fg-subtle" title={tr("materiel.ordre_d_affichage", "Ordre d’affichage")}>{tr("materiel.ordre_x", { ordre: c.ordre }, "Ordre {ordre}")}</span>
        </div>
        {canManage && (
          <div className="flex shrink-0 items-center gap-1">
            <Button size="sm" variant="ghost" onClick={onEdit} aria-label={`Modifier ${c.nom}`} icon={<Pencil size={14} aria-hidden />} />
            <Button size="sm" variant="ghost" onClick={onDelete} aria-label={`Supprimer ${c.nom}`} icon={<Trash2 size={14} aria-hidden />} className="hover:text-danger" />
          </div>
        )}
      </div>
    </article>
  );
}
