"use client";
import { tr } from "@/lib/i18n-core";
import { useMemo, useState } from "react";
import { Building2, Loader2, Mail, Pencil, Phone, Plus, Search, Trash2 } from "lucide-react";
import ConfirmModal from "./ConfirmModal";
import Modal from "./Modal";
import QueryBoundary from "@/components/QueryBoundary";
import SearchableSelect from "@/components/SearchableSelect";
import TableActionsMenu from "@/components/TableActionsMenu";
import { CLIENT_TYPES, type ClientInput, type ClientItem, type ClientType } from "@/lib/api/projects";
import { getErrorMessage } from "@/lib/api/client";
import { can } from "@/lib/permissions";
import { useClientDetail, useClients, useCreateClient, useDeleteClient, useMe, useUpdateClient } from "@/lib/queries";
import { TablePager, usePaged } from "@/components/TablePager";

const typeLabel = (v: string) => CLIENT_TYPES.find((t) => t.value === v)?.label;
const typeFilters = () => [{ value: "", label: tr("admin.clients.tousTypes") }, ...CLIENT_TYPES];

/** Carnet des clients : consultation (clients.view), création / modification / suppression (clients.manage). */
export default function ClientsManager() {
  const { data: me } = useMe();
  const canManage = can(me, "clients.manage");
  const q = useClients();
  const supprimer = useDeleteClient();

  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  // null : fenêtre fermée · "nouveau" : création · ClientItem : modification
  const [edition, setEdition] = useState<ClientItem | "nouveau" | null>(null);
  const [aSupprimer, setASupprimer] = useState<ClientItem | null>(null);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (q.data ?? []).filter((c) => {
      if (type && c.type_client !== type) return false;
      if (!s) return true;
      return [c.nom, c.email, c.telephone].some((v) => v?.toLowerCase().includes(s));
    });
  }, [q.data, search, type]);
  const cliPaged = usePaged(filtered, `${search}|${type}`);

  return (
    <div className="card space-y-4 !p-4 sm:!p-5">
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr("admin.clients.rechercherNomEmailTelephone")}
            aria-label={tr("admin.clients.rechercherClient")}
            className="field !pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-48">
            <SearchableSelect
              id="clients-type-filter"
              options={typeFilters()}
              value={type}
              onChange={(v: string) => setType(v ?? "")}
              placeholder={tr("admin.clients.tousTypes")}
              clearable={false}
            />
          </div>
          {canManage && (
            <button type="button" className="btn !w-auto" onClick={() => setEdition("nouveau")}>
              <Plus size={16} aria-hidden /> {tr("admin.clients.nouveauClient")}
            </button>
          )}
        </div>
      </div>

      <QueryBoundary query={q}>
        {() => (
          <>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-left text-sm text-ink">
              <thead className="border-b border-line bg-paper/60 text-xs font-semibold uppercase tracking-wider text-soft">
                <tr>
                  <th scope="col" className="min-w-[220px] px-4 py-3">{tr("admin.clients.client")}</th>
                  <th scope="col" className="px-4 py-3">{tr("admin.clients.type")}</th>
                  <th scope="col" className="min-w-[220px] px-4 py-3">{tr("admin.clients.contact")}</th>
                  <th scope="col" className="px-4 py-3 text-right">{tr("admin.clients.missions")}</th>
                  {canManage && <th scope="col" className="px-4 py-3 text-right">{tr("admin.clients.actions")}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={canManage ? 5 : 4} className="px-4 py-8 text-center text-soft">
                      {q.data?.length ? tr("admin.clients.aucunClientNeCorrespond") : tr("admin.clients.aucunClientEnregistreInstant")}
                    </td>
                  </tr>
                ) : (
                  cliPaged.pageItems.map((c) => (
                    <tr key={c.id_client} className="transition-colors hover:bg-paper/40">
                      <td className="px-4 py-3.5">
                        <span className="flex items-center gap-2 font-semibold text-ink">
                          <Building2 size={15} aria-hidden className="shrink-0 text-soft" /> {c.nom}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-soft">{typeLabel(c.type_client) ?? c.type_client}</td>
                      <td className="px-4 py-3.5 text-xs text-soft">
                        {c.email && <p className="flex items-center gap-1.5"><Mail size={12} aria-hidden /> {c.email}</p>}
                        {c.telephone && <p className="flex items-center gap-1.5"><Phone size={12} aria-hidden /> {c.telephone}</p>}
                        {!c.email && !c.telephone && "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium">{c.nb_missions ?? 0}</td>
                      {canManage && (
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <TableActionsMenu
                            triggerLabel={tr("admin.clients.actions2", { nom: c.nom })}
                            items={[
                              { label: tr("admin.clients.modifier"), icon: <Pencil size={15} />, onClick: () => setEdition(c) },
                              {
                                label: tr("admin.clients.supprimerClient"),
                                icon: <Trash2 size={15} />,
                                onClick: () => setASupprimer(c),
                                variant: "danger",
                                divider: true,
                              },
                            ]}
                          />
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <TablePager page={cliPaged.page} pages={cliPaged.pages} total={cliPaged.total} onChange={cliPaged.setPage} />
          </>
        )}
      </QueryBoundary>

      {edition && <ClientFormModal client={edition === "nouveau" ? null : edition} onClose={() => setEdition(null)} />}

      <ConfirmModal
        open={!!aSupprimer}
        onClose={() => setASupprimer(null)}
        onConfirm={() => (aSupprimer ? supprimer.mutateAsync(aSupprimer.id_client) : undefined)}
        title={tr("admin.clients.supprimerClient")}
        message={
          <>
            {tr("admin.clients.supprimerDefinitivementClient")} <strong>{aSupprimer?.nom}</strong> ?
            {aSupprimer?.nb_missions ? tr("admin.clients.sesMissionSSeront", { nb_missions: aSupprimer.nb_missions }) : ""}{" "}
            {tr("admin.clients.sesAvisSerontConserves")}
          </>
        }
        confirmLabel={tr("admin.clients.supprimer")}
      />
    </div>
  );
}

/** Création ou modification d'un client (la fiche complète est rechargée pour l'adresse et les notes). */
function ClientFormModal({ client, onClose }: { client: ClientItem | null; onClose: () => void }) {
  const [form, setForm] = useState<ClientInput>({
    nom: client?.nom ?? "",
    type_client: client?.type_client ?? "entreprise",
    email: client?.email ?? "",
    telephone: client?.telephone ?? "",
    adresse: "",
    notes: "",
  });
  const detail = useClientDetail(client?.id_client ?? null);
  const [complete, setComplete] = useState(false);
  const create = useCreateClient();
  const update = useUpdateClient();
  const m = client ? update : create;

  // Complète le formulaire avec l'adresse et les notes, absentes de la liste
  if (detail.data && !complete) {
    setComplete(true);
    setForm((f) => ({ ...f, adresse: detail.data.adresse ?? "", notes: detail.data.notes ?? "" }));
  }
  const chargement = Boolean(client) && !complete && !detail.isError;

  const set = <K extends keyof ClientInput>(k: K, v: ClientInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const data: ClientInput = { ...form, nom: form.nom.trim(), email: form.email?.trim() || null };
    const opts = { onSuccess: onClose };
    if (client) update.mutate({ id: client.id_client, data }, opts);
    else create.mutate(data, opts);
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={client ? tr("admin.clients.modifierClient") : tr("admin.clients.nouveauClient")}
      subtitle={client?.nom}
      icon={<Building2 size={18} />}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost !w-auto" onClick={onClose}>{tr("admin.clients.annuler")}</button>
          <button type="submit" form="client-form" className="btn !w-auto" disabled={m.isPending || chargement || form.nom.trim().length < 2}>
            {m.isPending && <Loader2 size={16} className="animate-spin" aria-hidden />} {client ? tr("admin.clients.enregistrer") : tr("admin.clients.creerClient")}
          </button>
        </div>
      }
    >
      <form id="client-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-ink sm:col-span-2">
          {tr("admin.clients.nom")} <span className="text-urgent">*</span>
          <input className="field mt-1" value={form.nom} onChange={(e) => set("nom", e.target.value)} required minLength={2} maxLength={150} placeholder="Ex. TechCam SARL" />
        </label>
        <div className="sm:col-span-2">
          <SearchableSelect
            id="client-type"
            label={tr("admin.clients.typeClient")}
            options={CLIENT_TYPES}
            value={form.type_client}
            onChange={(v: ClientType) => set("type_client", v || "entreprise")}
            clearable={false}
            required
          />
        </div>
        <label className="block text-sm font-medium text-ink">
          {tr("admin.clients.email")} <span className="font-normal text-soft">{tr("admin.clients.facultatif")}</span>
          <input type="email" className="field mt-1" value={form.email ?? ""} onChange={(e) => set("email", e.target.value)} placeholder="contact@client.cm" />
        </label>
        <label className="block text-sm font-medium text-ink">
          {tr("admin.clients.telephone")} <span className="font-normal text-soft">{tr("admin.clients.facultatif")}</span>
          <input type="tel" className="field mt-1" value={form.telephone ?? ""} onChange={(e) => set("telephone", e.target.value)} placeholder="+237 6 …" />
        </label>
        <label className="block text-sm font-medium text-ink sm:col-span-2">
          {tr("admin.clients.adresse")} <span className="font-normal text-soft">{tr("admin.clients.facultatif")}</span>
          <textarea className="field mt-1 min-h-16" value={form.adresse ?? ""} onChange={(e) => set("adresse", e.target.value)} disabled={chargement} />
        </label>
        <label className="block text-sm font-medium text-ink sm:col-span-2">
          {tr("admin.clients.notes")} <span className="font-normal text-soft">{tr("admin.clients.facultatif")}</span>
          <textarea className="field mt-1 min-h-20" value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value)} disabled={chargement} placeholder={tr("admin.clients.interlocuteurPreferencesHistorique")} />
        </label>
        {m.isError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-urgent ring-1 ring-red-200 sm:col-span-2">{getErrorMessage(m.error)}</p>}
      </form>
    </Modal>
  );
}
