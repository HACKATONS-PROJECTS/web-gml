"use client";
import { tr } from "@/lib/i18n-core";
import { useState } from "react";
import { AlertTriangle, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import Modal from "./Modal";
import QueryBoundary from "@/components/QueryBoundary";
import { getErrorMessage } from "@/lib/api/client";
import type { PermissionModule, Role } from "@/lib/api/types";
import { can } from "@/lib/permissions";
import { useDeleteRole, useMe, usePermissionCatalog, useRoles, useSaveRole } from "@/lib/queries";

const MODULE_LABEL: Record<string, string> = {
  get accounts() { return tr("admin.roles.comptesAnnuaire"); }, get rbac() { return tr("admin.roles.rolesDroits"); }, get organization() { return tr("admin.roles.sitesDepartements"); }, get projects() { return tr("admin.roles.missionsProjets"); }, get clients() { return tr("admin.roles.clientsAvis"); },
  get social() { return tr("admin.roles.actualitesNotes"); }, get documents() { return tr("admin.roles.documents"); }, get calendar() { return tr("admin.roles.calendrier"); }, get equipment() { return tr("admin.roles.materiel"); }, get suggestions() { return tr("admin.roles.suggestions"); },
  get media() { return tr("admin.roles.mediatheque"); }, get gamification() { return tr("admin.roles.animation"); }, get notifications() { return tr("admin.roles.notifications"); }, get admin() { return tr("admin.roles.administration"); },
};
const moduleLabel = (m: string) => MODULE_LABEL[m] ?? m;

type ModalState = null | { type: "form"; role?: Role } | { type: "delete"; role: Role };

export default function RolesManager() {
  const { data: me } = useMe();
  const rolesQ = useRoles();
  const catalogQ = usePermissionCatalog();
  const del = useDeleteRole();
  const [modal, setModal] = useState<ModalState>(null);
  const [error, setError] = useState("");
  const canManage = can(me, "rbac.manage");
  const close = () => { setError(""); setModal(null); };

  return (
    <>
      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-2xl text-sm leading-relaxed text-soft">{tr("admin.roles.roleRegroupeDroitsChaque")}</p>
          {canManage && <button className="btn" onClick={() => { setError(""); setModal({ type: "form" }); }}><Plus size={16} /> {tr("admin.roles.nouveauRole")}</button>}
        </div>
        <QueryBoundary query={rolesQ} empty={tr("admin.roles.aucunRoleNExiste")}>
          {(roles) => (
            <div className="mt-4 grid gap-3.5 md:grid-cols-2">
              {roles.map((r) => {
                const byModule = new Map<string, number>();
                r.permissions.forEach((p) => byModule.set(p.module, (byModule.get(p.module) ?? 0) + 1));
                return (
                  <article key={r.id_role} className="flex flex-col gap-2 border border-accent/40 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div><h3 className="text-lg font-semibold">{r.designation}</h3><div className="font-mono text-xs text-soft">{r.id_role}</div></div>
                      {canManage && (
                        <div className="flex gap-1">
                          <button className="grid size-9 place-items-center hover:bg-sand" aria-label={tr("admin.roles.modifier", { designation: r.designation })} title={tr("admin.roles.modifier2")} onClick={() => { setError(""); setModal({ type: "form", role: r }); }}><Pencil size={16} /></button>
                          <button className="grid size-9 place-items-center hover:bg-sand disabled:cursor-not-allowed disabled:opacity-30" disabled={r.nb_utilisateurs > 0}
                            aria-label={tr("admin.roles.supprimer2", { designation: r.designation })} title={r.nb_utilisateurs > 0 ? tr("admin.roles.impossibleUtilisateursOntRole") : tr("admin.roles.supprimer")} onClick={() => { setError(""); setModal({ type: "delete", role: r }); }}><Trash2 size={16} /></button>
                        </div>
                      )}
                    </div>
                    {r.description && <p className="text-sm text-soft">{r.description}</p>}
                    <p className="text-[13px]"><b>{r.nb_utilisateurs}</b> {tr("admin.roles.utilisateur")}{r.nb_utilisateurs > 1 ? "s" : ""} · <b>{r.permissions.length}</b> {tr("admin.roles.droit")}{r.permissions.length > 1 ? "s" : ""}</p>
                    <div className="flex flex-wrap gap-1">
                      {[...byModule].map(([m, n]) => <span key={m} className="tag bg-accent/15 text-accent-dark">{moduleLabel(m)} · {n}</span>)}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </QueryBoundary>
      </section>

      <Modal wide open={modal?.type === "form"} onClose={close} title={modal?.type === "form" && modal.role ? tr("admin.roles.modifierRole", { designation: modal.role.designation }) : tr("admin.roles.nouveauRole")}>
        {modal?.type === "form" && (
          <QueryBoundary query={catalogQ}>
            {(catalog) => <RoleForm role={modal.role} catalog={catalog} onDone={close} />}
          </QueryBoundary>
        )}
      </Modal>
      <Modal open={modal?.type === "delete"} onClose={close} title={tr("admin.roles.supprimerRole")}>
        {modal?.type === "delete" && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed">{tr("admin.roles.role")} <b>{modal.role.designation}</b> {tr("admin.roles.seraSupprimeDefinitivementAction")}</p>
            {error && <div role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
            <div className="flex justify-end gap-2">
              <button className="btn-ghost !w-auto" onClick={close}>{tr("admin.roles.annuler")}</button>
              <button className="btn" disabled={del.isPending} onClick={async () => { setError(""); try { await del.mutateAsync(modal.role.id_role); close(); } catch (e) { setError(getErrorMessage(e)); } }}>
                {del.isPending && <Loader2 size={16} className="animate-spin" />} {tr("admin.roles.supprimer")}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

function RoleForm({ role, catalog, onDone }: { role?: Role; catalog: PermissionModule[]; onDone: () => void }) {
  const save = useSaveRole();
  const [designation, setDesignation] = useState(role?.designation ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [codes, setCodes] = useState<Set<string>>(() => new Set(role?.permissions.map((p) => p.code)));
  const [error, setError] = useState("");
  const notInstalled = catalog.some((m) => m.permissions.some((p) => p.id_permission === null));

  const toggle = (code: string, on: boolean) => setCodes((s) => { const n = new Set(s); if (on) n.add(code); else n.delete(code); return n; });
  const toggleModule = (m: PermissionModule, on: boolean) => setCodes((s) => { const n = new Set(s); m.permissions.forEach((p) => (on ? n.add(p.code) : n.delete(p.code))); return n; });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!designation.trim()) return setError(tr("admin.roles.designationRoleEstObligatoire"));
    setError("");
    try { await save.mutateAsync({ id: role?.id_role, data: { designation: designation.trim(), description: description.trim() }, codes: [...codes] }); onDone(); }
    catch (err) { setError(getErrorMessage(err)); }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3.5">
      {error && <div role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {/* {notInstalled && <div className="flex items-start gap-2 border border-accent bg-accent/10 p-3 text-sm"><AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden /> Certaines permissions ne sont pas encore installées en base : elles seront ignorées. Lancez <code className="font-mono">python manage.py seed_accounts</code> sur le serveur.</div>} */}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div><label htmlFor="designation" className="mb-1 block text-[13px] font-semibold">{tr("admin.roles.designation")}</label><input id="designation" className="field" value={designation} onChange={(e) => setDesignation(e.target.value)} autoComplete="off" /></div>
        <div><label htmlFor="rdesc" className="mb-1 block text-[13px] font-semibold">{tr("admin.roles.description")}</label><input id="rdesc" className="field" value={description} onChange={(e) => setDescription(e.target.value)} autoComplete="off" /></div>
      </div>
      <div className="space-y-3">
        <div className="flex items-center justify-between"><span className="text-[13px] font-semibold">{tr("admin.roles.droitsAccordes")}</span><span className="text-[13px] text-soft">{codes.size} {tr(codes.size > 1 ? "admin.roles.selectionnes" : "admin.roles.selectionne")}</span></div>
        {catalog.map((m) => {
          const all = m.permissions.every((p) => codes.has(p.code));
          return (
            <fieldset key={m.module} className="border border-[#d5e0ea] p-3">
              <legend className="flex items-center gap-3 px-1 text-sm font-semibold">{moduleLabel(m.module)}
                <button type="button" className="text-xs font-normal text-accent-dark underline underline-offset-2" onClick={() => toggleModule(m, !all)}>{all ? tr("admin.roles.toutDecocher") : tr("admin.roles.toutCocher")}</button></legend>
              <div className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
                {m.permissions.map((p) => (
                  <label key={p.code} className="flex items-start gap-2 text-sm">
                    <input type="checkbox" className="mt-0.5 size-4 accent-[#2b66a6]" checked={codes.has(p.code)} onChange={(e) => toggle(p.code, e.target.checked)} />
                    <span>{p.description}
                      {/* <span className="block font-mono text-xs text-soft">{p.code}</span> */}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className="btn-ghost !w-auto" onClick={onDone}>{tr("admin.roles.annuler")}</button>
        <button type="submit" className="btn" disabled={save.isPending}>{save.isPending && <Loader2 size={16} className="animate-spin" />}{role ? tr("admin.roles.enregistrer") : tr("admin.roles.creerRole")}</button>
      </div>
    </form>
  );
}
