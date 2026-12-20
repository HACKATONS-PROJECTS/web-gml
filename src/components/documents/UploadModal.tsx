"use client";
import { tr } from "@/lib/i18n-core";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CloudUpload, Loader2, Upload } from "lucide-react";
import Modal from "@/components/admin/Modal";
import SearchableSelect from "@/components/SearchableSelect";
import FormStepper from "@/components/FormStepper";
import { getErrorMessage } from "@/lib/api/client";
import type { DocNiveau } from "@/lib/api/documents";
import { NIVEAUX, docHref } from "@/lib/documents";
import { useDocCategories, useUploadDoc } from "@/lib/queries";
import { useSiteDepartement } from "@/lib/useSiteDepartement";

const label = "mb-1.5 block text-sm font-semibold text-ink";
const ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.mp4,.mov,.mp3,.wav,.zip,.txt,.csv";

const steps = () => [
  { id: 1, label: tr("documents.uploadForm.stepFile") },
  { id: 2, label: tr("documents.uploadForm.stepAccess") },
];

/** Dépôt d'un document en plusieurs étapes claires. */
export default function UploadModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const upload = useUploadDoc();
  const categories = useDocCategories();
  const org = useSiteDepartement();
  const input = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [categorie, setCategorie] = useState("");
  const [niveau, setNiveau] = useState<DocNiveau>("interne");
  const [submit, setSubmit] = useState(true);
  const [error, setError] = useState("");

  const pick = (f: File | undefined) => {
    if (!f) return;
    setFile(f);
    if (!titre) setTitre(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
  };

  const nextStep = () => {
    if (!file) return setError(tr("documents.uploadForm.errPickFile"));
    if (titre.trim().length < 3) return setError(tr("calendar.form.errTitle"));
    setError("");
    setStep(2);
  };

  const prevStep = () => {
    setError("");
    setStep(1);
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 2) {
      nextStep();
      return;
    }
    if (!file) return setError(tr("documents.uploadForm.errFile"));
    if (titre.trim().length < 3) return setError(tr("calendar.form.errTitle"));
    setError("");
    upload.mutate(
      { fichier: file, titre: titre.trim(), description, categorie, site: org.site, departement: org.departement, niveau_habilitation: niveau, submit },
      { onSuccess: (d) => { onClose(); router.push(docHref((d as { id_document: string }).id_document)); } },
    );
  };

  const catOptions = (categories.data ?? []).map((c) => ({
    value: c.id_categorie,
    label: c.nom,
  }));

  return (
    <Modal
      open
      onClose={onClose}
      title={tr("documents.upload")}
      subtitle={tr("documents.uploadForm.subtitle")}
      icon={<Upload size={20} />}
      size="lg"
    >
      <div className="space-y-6">
        {/* Stepper */}
        <FormStepper steps={steps()} currentStep={step} onStepClick={(s) => s < step && setStep(s)} />

        <form onSubmit={(e) => { e.preventDefault(); if (step < 2) nextStep(); else send(e); }} className="space-y-5">
          {/* ══════════ ÉTAPE 1 : FICHIER & TITRE ══════════ */}
          {step === 1 && (
            <div className="space-y-5">
              {/* Zone de dépôt */}
              <button
                type="button"
                onClick={() => input.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]); }}
                className={`flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
                  dragging ? "border-accent bg-accent/5" : file ? "border-emerald-300 bg-emerald-50/50" : "border-line hover:border-stone-300 hover:bg-paper"
                }`}
              >
                {file ? <Check size={28} className="text-ok" aria-hidden /> : <CloudUpload size={30} className="text-soft" aria-hidden />}
                <span className="font-medium text-ink">{file ? file.name : tr("documents.uploadForm.drop")}</span>
                <span className="text-sm text-soft">
                  {file ? tr("documents.uploadForm.fileSize", { size: (file.size / 1024 / 1024).toFixed(1) }) : tr("documents.uploadForm.formats")}
                </span>
              </button>
              <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={(e) => pick(e.target.files?.[0])} />

              <div>
                <label htmlFor="doc-titre" className={label}>
                  {tr("documents.uploadForm.title")} <span className="text-urgent">*</span>
                </label>
                <input
                  id="doc-titre"
                  className="field !text-[15px]"
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  maxLength={250}
                  placeholder={tr("documents.uploadForm.titlePlaceholder")}
                />
              </div>

              <div>
                <label htmlFor="doc-desc" className={label}>
                  {tr("documents.uploadForm.description")} <span className="font-normal text-soft">{tr("common.optional")}</span>
                </label>
                <textarea
                  id="doc-desc"
                  rows={2}
                  className="field !text-[15px]"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={tr("documents.uploadForm.descriptionPlaceholder")}
                />
              </div>
            </div>
          )}

          {/* ══════════ ÉTAPE 2 : ACCÈS & VALIDATION ══════════ */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <SearchableSelect
                    id="doc-cat"
                    label={tr("documents.uploadForm.category")}
                    options={catOptions}
                    value={categorie}
                    onChange={(val) => setCategorie(val)}
                    placeholder={tr("documents.uploadForm.noCategory")}
                    searchPlaceholder={tr("documents.uploadForm.searchCategory")}
                    clearable
                  />
                </div>
                <div>
                  <SearchableSelect
                    id="doc-site"
                    label={tr("calendar.form.site")}
                    options={org.siteOptions}
                    value={org.site}
                    onChange={(val) => org.setSite(val)}
                    placeholder={tr("calendar.form.allSites")}
                    searchPlaceholder={tr("calendar.form.searchSite")}
                    clearable
                  />
                </div>
                <div>
                  <SearchableSelect
                    id="doc-dept"
                    label={tr("documents.uploadForm.department")}
                    options={org.deptOptions}
                    value={org.departement}
                    onChange={(val) => org.setDepartement(val)}
                    placeholder={tr("documents.uploadForm.allGeneral")}
                    searchPlaceholder={tr("calendar.form.searchDept")}
                    clearable
                  />
                </div>
              </div>

              <fieldset>
                <legend className={label}>{tr("documents.uploadForm.visibility")}</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(["public", "interne", "confidentiel"] as DocNiveau[]).map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={niveau === n}
                      onClick={() => setNiveau(n)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        niveau === n ? "border-accent bg-accent/5 ring-1 ring-accent" : "border-line hover:border-stone-300"
                      }`}
                    >
                      <span className="block text-sm font-semibold text-ink">{NIVEAUX[n].label}</span>
                      <span className="block text-xs text-soft mt-0.5">{NIVEAUX[n].hint}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-paper p-3.5 text-[15px]">
                <input type="checkbox" className="mt-0.5 size-4 accent-[#2b66a6]" checked={submit} onChange={(e) => setSubmit(e.target.checked)} />
                <span>
                  <span className="font-medium text-ink">{tr("documents.uploadForm.submitDirect")}</span>
                  <span className="block text-sm text-soft">{tr("documents.uploadForm.submitDirectHint")}</span>
                </span>
              </label>
            </div>
          )}

          {/* Erreurs */}
          {(error || upload.isError) && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-urgent ring-1 ring-red-200">
              {error || getErrorMessage(upload.error)}
            </p>
          )}

          {/* Actions de navigation */}
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {step > 1 ? (
                <button type="button" className="btn-ghost !w-auto" onClick={prevStep}>
                  <ArrowLeft size={16} /> {tr("common.previous")}
                </button>
              ) : (
                <button type="button" className="btn-ghost !w-auto" onClick={onClose}>
                  {tr("common.cancel")}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {step === 1 ? (
                <button
                  key="upload-btn-next-1"
                  type="button"
                  className="btn !w-auto"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    nextStep();
                  }}
                >
                  {tr("common.continue")} <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  key="upload-btn-submit"
                  type="submit"
                  className="btn !w-auto"
                  disabled={upload.isPending}
                >
                  {upload.isPending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Upload size={16} aria-hidden />}
                  {tr("documents.uploadForm.submit")}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
}
