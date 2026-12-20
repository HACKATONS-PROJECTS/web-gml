"use client";
import { tr } from "@/lib/i18n-core";
import { useMemo, useState } from "react";
import { ClipboardList, Loader2, Plus, Search } from "lucide-react";
import Modal from "@/components/admin/Modal";
import QueryBoundary from "@/components/QueryBoundary";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import type { Tache, TacheFilters, TacheStatut } from "@/lib/api/taches";
import { useCreateTache, useTaches, useUpdateTache } from "@/lib/queries";
import { TacheCard } from "./TacheParts";

export interface Candidat {
  id: string;
  nom: string;
  detail?: string;
}

// Ordre d'affichage : ce qui demande une action d'abord
const ORDRE: Record<TacheStatut, number> = { a_valider: 0, en_cours: 1, a_faire: 2, terminee: 3 };
export const trierTaches = (taches: Tache[]) => [...taches].sort((a, b) => ORDRE[a.statut] - ORDRE[b.statut]);

/**
 * Tâches d'une mission ou d'un projet : le chef crée, affecte plusieurs personnes,
 * suit la part de chacune puis valide ou refuse.
 */
export default function TachesBoard({
  mission,
  projet,
  candidats,
  peutCreer,
}: {
  mission?: string;
  projet?: string;
  /** Personnes qu'on peut affecter (équipe de la mission, ou annuaire pour un projet). */
  candidats: Candidat[];
  peutCreer: boolean;
}) {
  const filtre: TacheFilters = mission ? { mission } : { projet };
  const q = useTaches(filtre);
  const [edition, setEdition] = useState<Tache | "nouvelle" | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink">
          <ClipboardList size={16} aria-hidden /> {tr("tasks.title")}
          {q.data && q.data.length > 0 && (
            <span className="text-xs font-normal text-soft">
              {tr("tasks.doneCount", { done: q.data.filter((t) => t.statut === "terminee").length, total: q.data.length })}
            </span>
          )}
        </p>
        {peutCreer && (
          <button type="button" className="btn !min-h-9 !px-3" onClick={() => setEdition("nouvelle")}>
            <Plus size={15} aria-hidden /> {tr("tasks.new")}
          </button>
        )}
      </div>
      <QueryBoundary query={q} empty={tr("tasks.empty")}>
        {(taches) => (
          <div className="space-y-2">
            {trierTaches(taches).map((t) => (
              <TacheCard key={t.id_tache} t={t} onEdit={setEdition} />
            ))}
          </div>
        )}
      </QueryBoundary>

      {/* Montée seulement quand elle s'ouvre : le formulaire part de la tâche éditée */}
      {edition !== null && (
        <TacheFormModal
          onClose={() => setEdition(null)}
          tache={edition === "nouvelle" ? null : edition}
          mission={mission}
          projet={projet}
          candidats={candidats}
        />
      )}
    </div>
  );
}

const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Création / modification d'une tâche avec sélection multiple des personnes affectées. */
function TacheFormModal({
  onClose,
  tache,
  mission,
  projet,
  candidats,
}: {
  onClose: () => void;
  tache: Tache | null;
  mission?: string;
  projet?: string;
  candidats: Candidat[];
}) {
  const create = useCreateTache();
  const update = useUpdateTache();
  const m = tache ? update : create;

  const [titre, setTitre] = useState(tache?.titre ?? "");
  const [description, setDescription] = useState(tache?.description ?? "");
  const [echeance, setEcheance] = useState(() => toLocalInput(tache?.echeance ?? null));
  const [assignes, setAssignes] = useState<string[]>(() => tache?.affectations.map((a) => a.utilisateur) ?? []);
  const [recherche, setRecherche] = useState("");

  // Les personnes déjà affectées restent visibles même si elles ne sont plus candidates
  const liste = useMemo(() => {
    const out = [...candidats];
    for (const a of tache?.affectations ?? []) {
      if (!out.some((c) => c.id === a.utilisateur)) out.push({ id: a.utilisateur, nom: a.utilisateur_nom, detail: a.utilisateur_email });
    }
    const r = recherche.trim().toLowerCase();
    return r ? out.filter((c) => `${c.nom} ${c.detail ?? ""}`.toLowerCase().includes(r)) : out;
  }, [candidats, tache, recherche]);

  const toggle = (id: string) => setAssignes((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      titre: titre.trim(),
      description: description.trim(),
      echeance: echeance ? new Date(echeance).toISOString() : null,
      assignes,
    };
    if (tache) await update.mutateAsync({ id: tache.id_tache, data });
    else await create.mutateAsync({ ...data, mission: mission ?? null, projet: projet ?? null });
    onClose();
  };

  const fields = m.error instanceof ApiError ? m.error.fields : undefined;
  const erreursAffectation = fields?.assignes;

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={tache ? tr("tasks.edit") : tr("tasks.new")}
      subtitle={tache ? tache.titre : tr("tasks.newSubtitle")}
      icon={<ClipboardList size={18} />}
      footer={
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-soft">{tr(assignes.length > 1 ? "tasks.assignedMany" : "tasks.assignedOne", { count: assignes.length })}</span>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost !w-auto" onClick={onClose}>{tr("common.cancel")}</button>
            <button type="submit" form="tache-form" className="btn" disabled={m.isPending || !titre.trim()}>
              {m.isPending && <Loader2 size={16} className="animate-spin" aria-hidden />}
              {tache ? tr("common.save") : tr("tasks.createAssign")}
            </button>
          </div>
        </div>
      }
    >
      <form id="tache-form" onSubmit={(e) => { submit(e).catch(() => {}); }} className="space-y-4">
        <label className="block text-sm font-medium text-ink">
          {tr("tasks.fieldTitle")}
          <input className="field mt-1" value={titre} onChange={(e) => setTitre(e.target.value)} required maxLength={200} placeholder={tr("tasks.titlePlaceholder")} />
        </label>
        <label className="block text-sm font-medium text-ink">
          {tr("tasks.fieldDescription")} <span className="font-normal text-soft">{tr("common.optional")}</span>
          <textarea className="field mt-1 min-h-20" value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-ink">
          {tr("tasks.fieldDue")} <span className="font-normal text-soft">{tr("common.optional")}</span>
          <input type="datetime-local" className="field mt-1" value={echeance} onChange={(e) => setEcheance(e.target.value)} />
        </label>

        <fieldset>
          <legend className="text-sm font-medium text-ink">{tr("tasks.assignees")}</legend>
          {candidats.length > 6 && (
            <div className="relative mt-1">
              <Search size={15} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
              <input className="field !pl-9" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder={tr("tasks.searchPerson")} aria-label={tr("tasks.searchPerson")} />
            </div>
          )}
          {liste.length ? (
            <ul className="mt-2 max-h-64 divide-y divide-line overflow-y-auto rounded-xl border border-line bg-white">
              {liste.map((c) => (
                <li key={c.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-paper/60">
                    <input type="checkbox" className="size-4 accent-[var(--color-accent-dark)]" checked={assignes.includes(c.id)} onChange={() => toggle(c.id)} />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ink">{c.nom}</span>
                      {c.detail && <span className="block truncate text-xs text-soft">{c.detail}</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-soft">
              {mission ? tr("tasks.addTeamFirst") : tr("tasks.nobodyAvailable")}
            </p>
          )}
          {erreursAffectation && (
            <ul role="alert" className="mt-2 space-y-1 rounded-lg bg-red-50 p-2.5 text-sm text-urgent ring-1 ring-red-200">
              {erreursAffectation.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
        </fieldset>

        {m.isError && !erreursAffectation && (
          <p role="alert" className="rounded-lg bg-red-50 p-2.5 text-sm text-urgent ring-1 ring-red-200">{getErrorMessage(m.error)}</p>
        )}
      </form>
    </Modal>
  );
}
