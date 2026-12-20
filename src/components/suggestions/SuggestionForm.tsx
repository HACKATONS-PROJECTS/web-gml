"use client";
import { tr } from "@/lib/i18n-core";
import { useState } from "react";
import { EyeOff, Loader2, Send } from "lucide-react";
import { getErrorMessage } from "@/lib/api/client";
import { can } from "@/lib/permissions";
import { useCreateSuggestion, useMe, useSuggestionCategories } from "@/lib/queries";
import { useSiteDepartement } from "@/lib/useSiteDepartement";

const label = "mb-1.5 block text-sm font-semibold text-ink";

/** Dépôt d'une suggestion : catégorie, sujet, détail, site et département concernés, envoi anonyme. */
export default function SuggestionForm({ onSent, onCancel }: { onSent: (anonyme: boolean) => void; onCancel: () => void }) {
  const { data: me } = useMe();
  const categories = useSuggestionCategories();
  const org = useSiteDepartement();
  const create = useCreateSuggestion();
  const [categorie, setCategorie] = useState<string | null>(null);
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [anonyme, setAnonyme] = useState(false);
  const [error, setError] = useState("");
  const canAnonymous = can(me, "suggestions.anonymous");

  if (!can(me, "suggestions.create")) {
    return <p className="text-[15px] text-soft">{tr("suggestions.form.readOnly")}</p>;
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (titre.trim().length < 5) return setError(tr("suggestions.form.errTitle"));
    if (!description.trim()) return setError(tr("suggestions.form.errDesc"));
    setError("");
    create.mutate(
      { titre: titre.trim(), description: description.trim(), categorie, site: org.site || null, departement: org.departement || null, est_anonyme: canAnonymous && anonyme },
      { onSuccess: () => onSent(canAnonymous && anonyme) },
    );
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className={label}>{tr("suggestions.form.category")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {[...(categories.data ?? [])].sort((a, b) => Number(a.nom === "Autres") - Number(b.nom === "Autres")).map((c) => {
            const active = categorie === c.id_categorie;
            return (
              <button
                key={c.id_categorie}
                type="button"
                aria-pressed={active}
                onClick={() => setCategorie(active ? null : c.id_categorie)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors ${
                  active ? "bg-ink text-white ring-ink" : "bg-white text-soft ring-line hover:text-ink"
                }`}
              >
                <span className="size-2 rounded-full" style={{ background: c.couleur }} />
                {c.nom}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor="sug-titre" className={label}>{tr("suggestions.form.title")}</label>
        <input id="sug-titre" className="field !text-[15px]" value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={200} placeholder={tr("suggestions.form.titlePlaceholder")} />
      </div>
      <div>
        <label htmlFor="sug-desc" className={label}>{tr("suggestions.form.details")}</label>
        <textarea
          id="sug-desc"
          rows={5}
          className="field !text-[15px] leading-relaxed"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={tr("suggestions.form.detailsPlaceholder")}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="sug-site" className={label}>
            {tr("suggestions.form.site")} <span className="font-normal text-soft">{tr("common.optional")}</span>
          </label>
          <select id="sug-site" className="field !text-[15px]" value={org.site} onChange={(e) => org.setSite(e.target.value)}>
            <option value="">{tr("calendar.form.allSites")}</option>
            {org.siteOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="sug-dept" className={label}>
            {tr("suggestions.form.dept")} <span className="font-normal text-soft">{tr("common.optional")}</span>
          </label>
          <select id="sug-dept" className="field !text-[15px]" value={org.departement} onChange={(e) => org.setDepartement(e.target.value)}>
            <option value="">{org.site ? tr("calendar.form.wholeSite") : tr("calendar.form.wholeCompany")}</option>
            {org.deptOptions.map((o) => <option key={o.value} value={o.value}>{o.sublabel ? `${o.label} · ${o.sublabel}` : o.label}</option>)}
          </select>
        </div>
      </div>

      {canAnonymous && (
        <label className={`flex cursor-pointer items-start gap-3 rounded-xl p-3.5 text-[15px] ring-1 transition-colors ${anonyme ? "bg-ink text-white ring-ink" : "bg-paper ring-line"}`}>
          <input type="checkbox" className="mt-0.5 size-4 accent-[#2b66a6]" checked={anonyme} onChange={(e) => setAnonyme(e.target.checked)} />
          <span>
            <span className="flex items-center gap-1.5 font-medium"><EyeOff size={16} aria-hidden /> {tr("suggestions.form.anonymous")}</span>
            <span className={`block text-sm ${anonyme ? "text-white/70" : "text-soft"}`}>{tr("suggestions.form.anonymousHint")}</span>
          </span>
        </label>
      )}

      {(error || create.isError) && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-urgent ring-1 ring-red-200">{error || getErrorMessage(create.error)}</p>
      )}
      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
        <button type="button" className="btn-ghost !w-auto" onClick={onCancel}>{tr("common.cancel")}</button>
        <button type="submit" className="btn !w-auto" disabled={create.isPending}>
          {create.isPending ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Send size={18} aria-hidden />} {tr("suggestions.form.submit")}
        </button>
      </div>
    </form>
  );
}
