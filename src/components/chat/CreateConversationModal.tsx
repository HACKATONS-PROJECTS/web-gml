"use client";
import { tr } from "@/lib/i18n-core";
import { useMemo, useState } from "react";
import { Building2, Check, Loader2, Lock, MessageSquarePlus, Search, UsersRound } from "lucide-react";
import Modal from "@/components/admin/Modal";
import { avatarTone, personInitials } from "@/lib/chat-avatar";
import { useDepartements, useDirectory, useMe } from "@/lib/queries";
import { useCreateConversation, type ConversationView } from "@/lib/useDiscussions";
import { getErrorMessage } from "@/lib/api/client";

type Kind = "groupe" | "prive" | "departement";

const types = (): { id: Kind; label: string; hint: string; icon: typeof Lock }[] => [
  { id: "groupe", label: tr("labels.conversationKinds.groupe"), hint: tr("chat.create.groupHint"), icon: UsersRound },
  { id: "prive", label: tr("labels.conversationKinds.prive"), hint: tr("chat.create.privateHint"), icon: Lock },
  { id: "departement", label: tr("labels.conversationKinds.departement"), hint: tr("chat.create.deptHint"), icon: Building2 },
];

const label = "mb-1.5 block text-sm font-semibold text-ink";
const FORM_ID = "create-conversation-form";

export default function CreateConversationModal({
  isOpen,
  onClose,
  onCreated,
  existing,
}: {
  isOpen: boolean;
  onClose: () => void;
  /** Appelé avec l'identifiant de la discussion créée (ou déjà existante) */
  onCreated: (id: string) => void;
  existing: ConversationView[];
}) {
  const { data: me } = useMe();
  const directory = useDirectory();
  const departements = useDepartements();
  const create = useCreateConversation();

  const [kind, setKind] = useState<Kind>("groupe");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [departement, setDepartement] = useState("");
  const [memberQuery, setMemberQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");

  const people = useMemo(
    () =>
      (directory.data ?? [])
        .filter((u) => u.id_utilisateur !== me?.id_utilisateur && u.statut !== "inactif")
        .map((u) => ({
          id: u.id_utilisateur,
          name: `${u.prenom} ${u.nom}`.trim() || u.email,
          role: u.fonction,
          department: u.departements?.[0] ?? "",
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [directory.data, me?.id_utilisateur],
  );

  const q = memberQuery.trim().toLowerCase();
  const visible = q ? people.filter((p) => `${p.name} ${p.role} ${p.department}`.toLowerCase().includes(q)) : people;

  const reset = () => {
    setKind("groupe");
    setTitle("");
    setDescription("");
    setDepartement("");
    setMemberQuery("");
    setSelected([]);
    setError("");
    create.reset();
  };

  const close = () => {
    reset();
    onClose();
  };

  const toggle = (id: string) => {
    if (kind === "prive") setSelected((prev) => (prev[0] === id ? [] : [id]));
    else setSelected((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));
  };

  const switchKind = (k: Kind) => {
    setKind(k);
    setError("");
    if (k === "prive") setSelected((prev) => prev.slice(0, 1));
  };

  const canSubmit =
    kind === "groupe" ? !!title.trim() && selected.length > 0 : kind === "prive" ? selected.length === 1 : !!departement;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || create.isPending) return;
    setError("");

    // Une discussion privée ou un salon de département existe déjà : on l'ouvre plutôt que d'en créer un doublon
    const already =
      kind === "prive"
        ? existing.find((c) => c.kind === "prive" && c.participantIds.includes(selected[0]))
        : kind === "departement"
          ? existing.find((c) => c.kind === "departement" && c.departementId === departement)
          : undefined;
    if (already) {
      onCreated(already.id);
      close();
      return;
    }

    try {
      const res = await create.mutateAsync(
        kind === "groupe"
          ? { type_conversation: "groupe", nom: title.trim(), description: description.trim(), participants_ids: selected }
          : kind === "prive"
            ? { type_conversation: "prive", utilisateur_2: selected[0] }
            : {
                type_conversation: "departement",
                departement,
                nom: `Salon ${departements.data?.find((d) => d.id_departement === departement)?.nom ?? ""}`.trim(),
                description: description.trim(),
              },
      );
      onCreated(res.id_conversation);
      close();
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(/unique|existe/i.test(msg) ? tr("chat.create.exists") : msg);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={close}
      icon={<MessageSquarePlus size={18} />}
      title={tr("discussionsPage.newDiscussion")}
      subtitle={tr("chat.create.subtitle")}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-soft">
            {kind === "departement"
              ? tr("chat.create.allDeptMembers")
              : tr(selected.length > 0 ? "chat.create.participantsMany" : "chat.create.participantsOne", { count: selected.length + 1 })}
          </span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={close} className="btn-ghost !w-auto">
              {tr("common.cancel")}
            </button>
            <button type="submit" form={FORM_ID} className="btn" disabled={!canSubmit || create.isPending}>
              {create.isPending && <Loader2 size={16} className="animate-spin" />}
              {kind === "prive" ? tr("chat.create.write") : tr("common.create")}
            </button>
          </div>
        </div>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-5">
        <fieldset>
          <legend className={label}>{tr("chat.create.type")}</legend>
          <div className="grid grid-cols-3 gap-2">
            {types().map((item) => {
              const Icon = item.icon;
              const isSelected = kind === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => switchKind(item.id)}
                  className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-colors ${
                    isSelected ? "border-accent bg-accent/10" : "border-line bg-surface hover:border-stone-300 hover:bg-paper"
                  }`}
                >
                  <Icon size={18} className={isSelected ? "text-accent-dark" : "text-soft"} />
                  <span className="text-sm font-semibold text-ink">{item.label}</span>
                  <span className="hidden text-xs text-soft sm:block">{item.hint}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {kind === "groupe" && (
          <div>
            <label htmlFor="conv-title" className={label}>
              {tr("chat.create.groupName")} <span className="text-urgent">*</span>
            </label>
            <input
              id="conv-title"
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={tr("chat.create.namePlaceholder")}
              className="field"
            />
          </div>
        )}

        {kind === "departement" && (
          <div>
            <label htmlFor="conv-dept" className={label}>
              {tr("labels.conversationKinds.departement")} <span className="text-urgent">*</span>
            </label>
            <select id="conv-dept" value={departement} onChange={(e) => setDepartement(e.target.value)} className="field" required>
              <option value="">{tr("chat.create.chooseDept")}</option>
              {(departements.data ?? []).map((d) => (
                <option key={d.id_departement} value={d.id_departement}>
                  {d.nom}
                  {d.site_nom ? ` · ${d.site_nom}` : ""}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-soft">{tr("chat.create.deptAutoJoin")}</p>
          </div>
        )}

        {kind !== "prive" && (
          <div>
            <label htmlFor="conv-desc" className={label}>
              {tr("chat.create.goal")} <span className="font-normal text-soft">{tr("chat.create.optional")}</span>
            </label>
            <textarea
              id="conv-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={tr("chat.create.descPlaceholder")}
              className="field !h-auto py-2.5"
            />
          </div>
        )}

        {kind !== "departement" && (
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className={label + " !mb-0"}>
                {kind === "prive" ? tr("chat.create.withWhom") : tr("chat.create.invite")} <span className="text-urgent">*</span>
              </span>
              {kind === "groupe" && selected.length > 0 && (
                <span className="text-xs text-soft">
                  {tr("chat.create.selected", { count: selected.length })}
                </span>
              )}
            </div>
            <div className="relative mb-2">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
              <input
                type="search"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder={tr("chat.searchPeople")}
                className="field pl-9"
              />
            </div>
            <ul className="max-h-60 divide-y divide-line overflow-y-auto overscroll-contain rounded-xl border border-line sidebar-scroll">
              {directory.isLoading && (
                <li className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-soft">
                  <Loader2 size={15} className="animate-spin" /> {tr("chat.create.loadingDirectory")}
                </li>
              )}
              {directory.isError && (
                <li className="px-3 py-6 text-center text-sm text-urgent">{getErrorMessage(directory.error)}</li>
              )}
              {visible.map((p) => {
                const isChecked = selected.includes(p.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      role={kind === "prive" ? "radio" : "checkbox"}
                      aria-checked={isChecked}
                      onClick={() => toggle(p.id)}
                      className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                        isChecked ? "bg-accent/[0.07]" : "hover:bg-paper"
                      }`}
                    >
                      <span className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ${avatarTone(p.id)}`}>
                        {personInitials(p.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                        {(p.role || p.department) && (
                          <span className="block truncate text-xs text-soft">{[p.role, p.department].filter(Boolean).join(" · ")}</span>
                        )}
                      </span>
                      <span
                        className={`grid size-5 shrink-0 place-items-center border transition-colors ${
                          kind === "prive" ? "rounded-full" : "rounded-md"
                        } ${isChecked ? "border-accent bg-accent text-white" : "border-stone-300 bg-white"}`}
                      >
                        {isChecked && <Check size={13} strokeWidth={3} />}
                      </span>
                    </button>
                  </li>
                );
              })}
              {!directory.isLoading && !directory.isError && visible.length === 0 && (
                <li className="px-3 py-4 text-center text-sm text-soft">{tr("chat.create.noColleague")}</li>
              )}
            </ul>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-urgent">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
