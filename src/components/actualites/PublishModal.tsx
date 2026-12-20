"use client";
import { tr } from "@/lib/i18n-core";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  Send,
  Upload,
  X,
} from "lucide-react";
import Modal from "@/components/admin/Modal";
import FormStepper from "@/components/FormStepper";
import { getErrorMessage } from "@/lib/api/client";
import { publicationsApi, type PublicationDetail, type PublicationInput, type PublicationPriorite, type PublicationType } from "@/lib/api/social";
import { PRIORITIES, PUBLICATION_TYPES, TYPE_ORDER, publicationHref } from "@/lib/publications";
import { useCreatePublication, useDepartements, useSites, useUpdatePublication } from "@/lib/queries";

const EMPTY: PublicationInput = {
  titre: "",
  resume: "",
  contenu: "",
  type_publication: "note_service",
  priorite: "info",
  statut: "publiee",
  sites: [],
  departements: [],
  confirmation_lecture_requise: false,
  est_epinglee: false,
};

/** Formulaire prérempli à partir d'une publication existante (mode modification). */
const fromPublication = (p: PublicationDetail): PublicationInput => ({
  titre: p.titre,
  resume: p.resume ?? "",
  contenu: p.contenu,
  type_publication: p.type_publication,
  priorite: p.priorite,
  statut: p.statut === "publiee" ? "publiee" : "brouillon",
  sites: p.sites,
  departements: p.departements,
  confirmation_lecture_requise: p.confirmation_lecture_requise,
  est_epinglee: p.est_epinglee,
});

const label = "mb-1.5 block text-sm font-semibold text-ink";
const ACCEPT = "image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.txt";

const steps = () => [
  { id: 1, label: tr("news.publishForm.step1") },
  { id: 2, label: tr("news.publishForm.step2") },
  { id: 3, label: tr("news.publishForm.step3") },
];

interface AttachedMedia {
  id: string;
  file: File;
  previewUrl?: string;
  isImage: boolean;
  isVideo: boolean;
}

export default function PublishModal({
  open,
  onClose,
  canPublish,
  canPin,
  publication,
}: {
  open: boolean;
  onClose: () => void;
  canPublish: boolean;
  canPin: boolean;
  /** Publication à modifier ; absente pour une nouvelle publication. Le parent monte la fenêtre à chaque ouverture. */
  publication?: PublicationDetail;
}) {
  const router = useRouter();
  const create = useCreatePublication();
  const update = useUpdatePublication();
  const initial = publication ? fromPublication(publication) : EMPTY;
  const editingPublished = publication?.statut === "publiee";
  // Un rédacteur sans social.publish ne peut qu'enregistrer un brouillon (soumis à validation).
  const mainStatut: PublicationInput["statut"] = editingPublished || canPublish ? "publiee" : "brouillon";
  const depts = useDepartements();
  const sites = useSites();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<PublicationInput>(initial);
  const [medias, setMedias] = useState<AttachedMedia[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const set = <K extends keyof PublicationInput>(k: K, v: PublicationInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (k: "sites" | "departements", id: string) =>
    setForm((f) => ({ ...f, [k]: f[k].includes(id) ? f[k].filter((x) => x !== id) : [...f[k], id] }));

  const close = () => {
    // Nettoyer les URL blob de prévisualisation
    medias.forEach((m) => {
      if (m.previewUrl) URL.revokeObjectURL(m.previewUrl);
    });
    setForm(initial);
    setMedias([]);
    setStep(1);
    setError("");
    setUploadStatus("");
    setIsSubmitting(false);
    create.reset();
    update.reset();
    onClose();
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const newItems: AttachedMedia[] = Array.from(files).map((file) => {
      const isImg = file.type.startsWith("image/");
      const isVid = file.type.startsWith("video/");
      return {
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        previewUrl: isImg ? URL.createObjectURL(file) : undefined,
        isImage: isImg,
        isVideo: isVid,
      };
    });
    setMedias((prev) => [...prev, ...newItems]);
  };

  const removeMedia = (id: string) => {
    setMedias((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((m) => m.id !== id);
    });
  };

  const nextStep = () => {
    setError("");
    if (step === 2) {
      if (form.titre.trim().length < 3) return setError(tr("calendar.form.errTitle"));
      if (!form.contenu.trim()) return setError(tr("news.publishForm.errContentRequired"));
    }
    setStep((s) => Math.min(s + 1, 3));
  };

  const prevStep = () => {
    setError("");
    setStep((s) => Math.max(s - 1, 1));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return tr("labels.size.bytes", { n: bytes });
    if (bytes < 1024 * 1024) return tr("labels.size.kb", { n: (bytes / 1024).toFixed(1) });
    return tr("labels.size.mb", { n: (bytes / (1024 * 1024)).toFixed(1) });
  };

  const submit = async (statut: PublicationInput["statut"]) => {
    if (step < 3) {
      nextStep();
      return;
    }
    if (form.titre.trim().length < 3) return setError(tr("calendar.form.errTitle"));
    if (!form.contenu.trim()) return setError(tr("news.publishForm.errContentEmpty"));
    if (statut === "publiee" && !form.sites.length && !form.departements.length && !publication?.utilisateurs_cibles.length) {
      return setError(tr("news.publishForm.errTargets"));
    }
    setError("");
    setIsSubmitting(true);

    try {
      setUploadStatus(tr("news.publishForm.saving"));
      const pub = publication
        ? await update.mutateAsync({ id: publication.id_publication, input: { ...form, statut } })
        : await create.mutateAsync({ ...form, statut });

      // Téléversement séquentiel des pièces jointes et médias
      if (medias.length > 0) {
        for (let i = 0; i < medias.length; i++) {
          setUploadStatus(tr("news.publishForm.uploading", { i: i + 1, total: medias.length, name: medias[i].file.name }));
          await publicationsApi.uploadAttachment(pub.id_publication, medias[i].file);
        }
      }

      close();
      if (!publication) router.push(publicationHref(pub.id_publication));
    } catch (err) {
      console.error("[Publication Error]", err);
      setError(getErrorMessage(err));
      setIsSubmitting(false);
      setUploadStatus("");
    }
  };

  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
      active ? "bg-ink text-white" : "bg-white text-soft ring-1 ring-line hover:text-ink"
    }`;

  return (
    <Modal
      open={open}
      onClose={close}
      title={publication ? tr("news.publishForm.editTitle") : tr("news.publishForm.newTitle")}
      subtitle={
        publication
          ? tr("news.publishForm.editSubtitle")
          : tr("news.publishForm.newSubtitle")
      }
      size="xl"
      icon={<FileText size={20} className="text-accent" />}
    >
      <div className="space-y-6">
        {/* Stepper de progression */}
        <FormStepper steps={steps()} currentStep={step} onStepClick={(s) => s < step && setStep(s)} />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (step < 3) {
              nextStep();
              return;
            }
            submit(mainStatut);
          }}
          className="space-y-5"
        >
          {/* ══════════ ÉTAPE 1 : FORMAT & URGENCE ══════════ */}
          {step === 1 && (
            <div className="space-y-5">
              <fieldset>
                <legend className={label}>{tr("news.publishForm.type")}</legend>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {TYPE_ORDER.map((t: PublicationType) => {
                    const meta = PUBLICATION_TYPES[t];
                    const Icon = meta.icon;
                    const active = form.type_publication === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={active}
                        onClick={() => set("type_publication", t)}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-sm font-medium transition-colors ${
                          active
                            ? "border-accent bg-accent/5 text-ink ring-1 ring-accent"
                            : "border-line text-soft hover:border-stone-300"
                        }`}
                      >
                        <span className={`grid size-8 shrink-0 place-items-center rounded-lg ring-1 ${meta.tile}`}>
                          <Icon size={16} aria-hidden />
                        </span>
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset>
                <legend className={label}>{tr("news.publishForm.priority")}</legend>
                <div className="flex flex-wrap gap-2">
                  {(["info", "important", "urgent"] as PublicationPriorite[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={form.priorite === p}
                      onClick={() => set("priorite", p)}
                      className={chip(form.priorite === p)}
                    >
                      {form.priorite === p && <Check size={14} aria-hidden />} {PRIORITIES[p].label}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          )}

          {/* ══════════ ÉTAPE 2 : RÉDACTION & MÉDIAS ══════════ */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label htmlFor="pub-titre" className={label}>
                  {tr("news.publishForm.title")} <span className="text-urgent">*</span>
                </label>
                <input
                  id="pub-titre"
                  className="field !text-[15px]"
                  value={form.titre}
                  onChange={(e) => set("titre", e.target.value)}
                  maxLength={200}
                  placeholder={tr("news.publishForm.titlePlaceholder")}
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="pub-resume" className={label}>
                  {tr("news.publishForm.summary")} <span className="font-normal text-soft">{tr("news.publishForm.summaryHint")}</span>
                </label>
                <input
                  id="pub-resume"
                  className="field !text-[15px]"
                  value={form.resume}
                  onChange={(e) => set("resume", e.target.value)}
                  maxLength={300}
                  placeholder={tr("news.publishForm.summaryPlaceholder")}
                />
              </div>

              <div>
                <label htmlFor="pub-contenu" className={label}>
                  {tr("news.publishForm.content")} <span className="text-urgent">*</span>
                </label>
                <textarea
                  id="pub-contenu"
                  rows={6}
                  className="field !text-[15px] leading-relaxed"
                  value={form.contenu}
                  onChange={(e) => set("contenu", e.target.value)}
                  placeholder={tr("news.publishForm.contentPlaceholder")}
                />
              </div>

              {/* 📸 Médias et Pièces Jointes */}
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between">
                  <label className={label}>
                    {tr("news.publishForm.media")}{" "}
                    <span className="font-normal text-soft">{tr("news.publishForm.selectedCount", { count: medias.length })}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-dark hover:underline"
                  >
                    <Upload size={14} /> {tr("news.publishForm.addFiles")}
                  </button>
                </div>

                {/* Zone de drop */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    handleFilesSelected(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
                    dragging
                      ? "border-accent bg-accent/5"
                      : "border-line bg-paper/50 hover:border-accent/50 hover:bg-paper"
                  }`}
                >
                  <Paperclip size={20} className="text-soft mb-1" />
                  <p className="text-xs font-medium text-ink">
                    {tr("news.publishForm.dropHere")} <span className="text-accent-dark underline">{tr("news.publishForm.browse")}</span>
                  </p>
                  <p className="text-[11px] text-soft mt-0.5">{tr("news.publishForm.formats")}</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={ACCEPT}
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                </div>

                {/* Liste des médias attachés */}
                {medias.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                    {medias.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center gap-2.5 rounded-lg border border-line bg-white p-2 text-xs"
                      >
                        {m.isImage && m.previewUrl ? (
                          <div className="relative size-10 shrink-0 overflow-hidden rounded-md border border-line">
                            <Image
                              src={m.previewUrl}
                              alt=""
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                        ) : m.isVideo ? (
                          <div className="grid size-10 shrink-0 place-items-center rounded-md bg-purple-50 text-purple-700">
                            <Film size={18} />
                          </div>
                        ) : (
                          <div className="grid size-10 shrink-0 place-items-center rounded-md bg-blue-50 text-blue-700">
                            <FileText size={18} />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-ink">{m.file.name}</p>
                          <p className="text-soft text-[11px]">{formatFileSize(m.file.size)}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeMedia(m.id)}
                          className="rounded p-1 text-soft hover:bg-paper hover:text-urgent"
                          title={tr("news.publishForm.removeFile")}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══════════ ÉTAPE 3 : DIFFUSION & CIBLES ══════════ */}
          {step === 3 && (
            <div className="space-y-5">
              <fieldset className="space-y-3">
                <legend className={label}>{tr("news.publishForm.recipients")}</legend>
                {sites.data && sites.data.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-soft">{tr("news.publishForm.sites")}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {sites.data.map((s) => (
                        <button
                          key={s.id_site}
                          type="button"
                          aria-pressed={form.sites.includes(s.id_site)}
                          onClick={() => toggle("sites", s.id_site)}
                          className={chip(form.sites.includes(s.id_site))}
                        >
                          {form.sites.includes(s.id_site) && <Check size={14} aria-hidden />} {s.nom}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5 pt-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-soft">{tr("news.publishForm.departments")}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {(depts.data ?? []).map((d) => (
                      <button
                        key={d.id_departement}
                        type="button"
                        aria-pressed={form.departements.includes(d.id_departement)}
                        onClick={() => toggle("departements", d.id_departement)}
                        className={chip(form.departements.includes(d.id_departement))}
                      >
                        {form.departements.includes(d.id_departement) && <Check size={14} aria-hidden />} {d.nom}
                      </button>
                    ))}
                  </div>
                </div>
                {depts.isPending && <p className="text-sm text-soft">{tr("news.publishForm.loadingDepts")}</p>}
              </fieldset>

              {/* Récapitulatif Médias */}
              {medias.length > 0 && (
                <div className="rounded-xl border border-line bg-paper p-3 text-xs text-soft">
                  <span className="font-semibold text-ink flex items-center gap-1.5 mb-1">
                    <Paperclip size={14} /> {tr("news.publishForm.attachedCount", { count: medias.length })}
                  </span>
                  <p className="truncate">
                    {medias.map((m) => m.file.name).join(", ")}
                  </p>
                </div>
              )}

              {/* Options complémentaires */}
              <div className="space-y-2.5 rounded-xl bg-paper p-3.5">
                <label className="flex cursor-pointer items-start gap-3 text-[15px]">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-[#2b66a6]"
                    checked={form.confirmation_lecture_requise}
                    onChange={(e) => set("confirmation_lecture_requise", e.target.checked)}
                  />
                  <span>
                    <span className="font-medium text-ink">{tr("news.publishForm.readConfirm")}</span>
                    <span className="block text-sm text-soft">{tr("news.publishForm.readConfirmHint")}</span>
                  </span>
                </label>
                {canPin && (
                  <label className="flex cursor-pointer items-center gap-3 text-[15px] font-medium text-ink">
                    <input
                      type="checkbox"
                      className="size-4 accent-[#2b66a6]"
                      checked={form.est_epinglee}
                      onChange={(e) => set("est_epinglee", e.target.checked)}
                    />
                    {tr("news.publishForm.pin")}
                  </label>
                )}
              </div>
            </div>
          )}

          {/* Statut d'envoi en cours */}
          {uploadStatus && (
            <div className="flex items-center gap-2 rounded-lg bg-accent/10 p-3 text-xs font-medium text-accent-dark ring-1 ring-accent/20">
              <Loader2 size={15} className="animate-spin shrink-0" />
              <span>{uploadStatus}</span>
            </div>
          )}

          {/* Message d'erreur contextuel */}
          {(error || create.isError || update.isError) && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-urgent ring-1 ring-red-200">
              {error || getErrorMessage(create.error ?? update.error)}
            </p>
          )}

          {/* ══════════ BARRE D'ACTIONS DE NAVIGATION ══════════ */}
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {step > 1 ? (
                <button type="button" className="btn-ghost !w-auto" disabled={isSubmitting} onClick={prevStep}>
                  <ArrowLeft size={16} /> {tr("common.previous")}
                </button>
              ) : (
                <button type="button" className="btn-ghost !w-auto" disabled={isSubmitting} onClick={close}>
                  {tr("common.cancel")}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {step === 3 && canPublish && !editingPublished && (
                <button
                  type="button"
                  className="btn-ghost sm:!w-auto"
                  disabled={isSubmitting}
                  onClick={() => submit("brouillon")}
                >
                  {tr("news.publishForm.saveDraft")}
                </button>
              )}

              {step < 3 ? (
                <button
                  key={`publish-btn-next-${step}`}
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
                  key="publish-btn-submit"
                  type="submit"
                  className="btn !w-auto"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden />
                  ) : (
                    <Send size={16} aria-hidden />
                  )}
                  {editingPublished
                    ? tr("news.publishForm.saveChanges")
                    : canPublish
                      ? tr("news.publishForm.publish")
                      : publication
                        ? tr("news.publishForm.saveTheDraft")
                        : tr("news.publishForm.sendForApproval")}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
}
