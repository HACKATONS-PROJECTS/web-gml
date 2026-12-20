"use client";
import { tr } from "@/lib/i18n-core";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, FileUp, History, Info, Loader2, MessageCircle, Send, X } from "lucide-react";
import QueryBoundary from "@/components/QueryBoundary";
import { getErrorMessage } from "@/lib/api/client";
import { downloadHref, type DocDetail } from "@/lib/api/documents";
import { HISTORY_ACTIONS, NIVEAUX, docStatus, fileType } from "@/lib/documents";
import { fmtDateTime, initials } from "@/lib/publications";
import { useCommentDoc, useDoc, useNewDocVersion, useRejectDoc, useSubmitDoc, useValidateDoc } from "@/lib/queries";

/** Fiche d'un document : statut et validation, téléchargement, nouvelle version, versions, journal et commentaires. */
export default function DocView({ id }: { id: string }) {
  const q = useDoc(id);
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 pt-5 sm:px-6 sm:pt-6 lg:px-8">
      <Link href="/documents" className="link-action -ml-2">
        <ArrowLeft size={16} aria-hidden /> {tr("documents.view.adminDocs")}
      </Link>
      <QueryBoundary query={q}>
        {(d) => (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-8">
              <Header d={d} />
              <Comments d={d} />
            </div>
            <aside className="space-y-5 lg:col-span-4">
              <Details d={d} />
              <Versions d={d} />
              <Journal d={d} />
            </aside>
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}

function Header({ d }: { d: DocDetail }) {
  const type = fileType(d.type_fichier);
  const status = docStatus(d.statut);
  const TypeIcon = type.icon;
  const StatusIcon = status.icon;
  const [versioning, setVersioning] = useState(false);
  const canDownload = d.peut_telecharger && !!d.url_fichier;

  return (
    <section className="card !p-5 sm:!p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <span className={`grid size-16 shrink-0 place-items-center rounded-2xl ring-1 ${type.tile}`}>
          <TypeIcon size={30} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ring-1 ${status.badge}`}>
            <StatusIcon size={15} aria-hidden /> {status.label}
            <span className="font-normal opacity-80">· {status.hint}</span>
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">{d.titre}</h1>
          <p className="mt-1.5 text-sm text-soft">
            {d.reference} · {type.label} · {d.taille_lisible} · {tr("documents.view.versionLower", { n: d.version_courante })}
          </p>
          {d.description && <p className="mt-4 text-base leading-relaxed text-ink/90">{d.description}</p>}
        </div>
      </div>

      <Workflow d={d} />

      <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
        {canDownload ? (
          <a href={downloadHref(d.id_document)} download={d.nom_original} className="btn">
            <Download size={17} aria-hidden /> {tr("documents.view.download")}
          </a>
        ) : (
          <span className="inline-flex min-h-10 items-center rounded-lg bg-paper px-4 text-sm text-soft">
            {d.url_fichier ? tr("documents.view.downloadForbidden") : tr("documents.view.noFile")}
          </span>
        )}
        {d.peut_modifier && d.statut !== "archive" && (
          <button type="button" className="btn-ghost !w-auto" onClick={() => setVersioning((v) => !v)} aria-expanded={versioning}>
            <FileUp size={17} aria-hidden /> {tr("documents.view.newVersion")}
          </button>
        )}
      </div>
      {versioning && <NewVersion id={d.id_document} onDone={() => setVersioning(false)} />}
    </section>
  );
}

/** Encadré de statut + actions de validation selon les droits renvoyés par l'API. */
function Workflow({ d }: { d: DocDetail }) {
  const submit = useSubmitDoc();
  const validate = useValidateDoc();
  const reject = useRejectDoc();
  const [rejecting, setRejecting] = useState(false);
  const [motif, setMotif] = useState("");
  const error = submit.error || validate.error || reject.error;

  let box: React.ReactNode = null;
  if (d.statut === "valide") {
    box = (
      <p className="text-[15px] text-emerald-900">
        <strong>{tr("documents.view.refVersion")}</strong> {d.valide_par_nom && <>{tr("documents.view.validatedBy", { name: d.valide_par_nom })}</>}
        {d.date_validation && <> {tr("tasks.onDate", { date: fmtDateTime(d.date_validation) })}</>}. {tr("documents.view.refVersionText")}
      </p>
    );
  } else if (d.statut === "rejete") {
    box = (
      <div className="space-y-1 text-[15px] text-urgent">
        <p><strong>{tr("documents.view.rejected")}</strong> {tr("documents.view.rejectedText")}</p>
        {d.motif_rejet && <p className="text-ink">{tr("documents.view.reason", { reason: d.motif_rejet })}</p>}
      </div>
    );
  } else if (d.statut === "brouillon") {
    box = (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[15px] text-soft"><strong className="text-ink">{tr("documents.view.draft")}</strong> {tr("documents.view.draftText")}</p>
        {d.peut_modifier && (
          <button type="button" className="btn shrink-0" disabled={submit.isPending} onClick={() => submit.mutate(d.id_document)}>
            {submit.isPending && <Loader2 size={16} className="animate-spin" aria-hidden />} {tr("documents.view.submit")}
          </button>
        )}
      </div>
    );
  } else if (d.statut === "a_valider" || d.statut === "en_revision") {
    box = (
      <div className="space-y-3">
        <p className="text-[15px] text-accent-dark">
          <strong>{tr("documents.view.review")}</strong> {tr("documents.view.reviewText")}
        </p>
        {d.peut_valider && d.statut === "a_valider" && !rejecting && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" disabled={validate.isPending} onClick={() => validate.mutate(d.id_document)}>
              {validate.isPending && <Loader2 size={16} className="animate-spin" aria-hidden />} {tr("tasks.validate")}
            </button>
            <button type="button" className="btn-ghost !w-auto" onClick={() => setRejecting(true)}>{tr("documents.view.reject")}</button>
          </div>
        )}
        {rejecting && (
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (motif.trim()) reject.mutate({ id: d.id_document, motif: motif.trim() }, { onSuccess: () => setRejecting(false) });
            }}
          >
            <input autoFocus className="field flex-1 !text-[15px]" value={motif} onChange={(e) => setMotif(e.target.value)} placeholder={tr("documents.view.rejectPlaceholder")} aria-label={tr("documents.view.rejectReason")} />
            <button type="submit" className="btn" disabled={!motif.trim() || reject.isPending}>{tr("documents.view.confirmReject")}</button>
            <button type="button" onClick={() => setRejecting(false)} aria-label={tr("common.cancel")} className="grid size-10 place-items-center rounded-lg text-soft hover:bg-paper"><X size={18} /></button>
          </form>
        )}
      </div>
    );
  } else if (d.statut === "archive") {
    box = <p className="text-[15px] text-soft"><strong className="text-ink">{tr("documents.view.archived")}</strong> {tr("documents.view.archivedText")}</p>;
  }

  const tone =
    d.statut === "valide" ? "bg-emerald-50 ring-emerald-200" : d.statut === "rejete" ? "bg-red-50 ring-red-200" : d.statut === "a_valider" || d.statut === "en_revision" ? "bg-amber-50 ring-amber-200" : "bg-paper ring-line";

  return (
    <div className={`mt-6 rounded-xl p-4 ring-1 ${tone}`}>
      {box}
      {error && <p role="alert" className="mt-2 text-sm text-urgent">{getErrorMessage(error)}</p>}
    </div>
  );
}

function NewVersion({ id, onDone }: { id: string; onDone: () => void }) {
  const mutation = useNewDocVersion();
  const [file, setFile] = useState<File | null>(null);
  const [comment, setComment] = useState("");
  return (
    <form
      className="mt-4 space-y-3 rounded-xl border border-line p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (file) mutation.mutate({ id, fichier: file, commentaire: comment.trim() || tr("documents.view.newVersion") }, { onSuccess: onDone });
      }}
    >
      <p className="text-sm font-semibold text-ink">{tr("documents.view.uploadNewVersion")}</p>
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm text-soft file:mr-3 file:rounded-lg file:border-0 file:bg-paper file:px-3 file:py-2 file:font-semibold file:text-ink" aria-label={tr("documents.view.newVersionFile")} />
      <input className="field !text-[15px]" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={tr("documents.view.versionCommentPlaceholder")} aria-label={tr("documents.view.versionComment")} />
      {mutation.isError && <p role="alert" className="text-sm text-urgent">{getErrorMessage(mutation.error)}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-ghost !w-auto" onClick={onDone}>{tr("common.cancel")}</button>
        <button type="submit" className="btn" disabled={!file || mutation.isPending}>
          {mutation.isPending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <FileUp size={16} aria-hidden />} {tr("documents.view.saveVersion")}
        </button>
      </div>
    </form>
  );
}

function Comments({ d }: { d: DocDetail }) {
  const comment = useCommentDoc();
  const [text, setText] = useState("");
  return (
    <section className="card !p-5 sm:!p-6">
      <h2 className="section-title flex items-center gap-2"><MessageCircle size={18} aria-hidden /> {tr("documents.view.comments")}</h2>
      {d.commentaires.length === 0 && <p className="mt-2 text-[15px] text-soft">{tr("documents.view.commentsEmpty")}</p>}
      <ul className="mt-3 space-y-4">
        {d.commentaires.map((c) => (
          <li key={c.id_commentaire} className="flex gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-paper text-xs font-bold text-ink ring-1 ring-line">{initials(c.auteur_nom)}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                <span className="font-semibold text-ink">{c.auteur_nom}</span> <span className="text-soft">· {fmtDateTime(c.date_creation)}</span>
                {c.est_resolu && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">{tr("documents.view.resolved")}</span>}
              </p>
              <p className="mt-0.5 whitespace-pre-line text-[15px] leading-relaxed text-ink">{c.contenu}</p>
            </div>
          </li>
        ))}
      </ul>
      <form
        className="mt-5 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) comment.mutate({ id: d.id_document, contenu: text.trim() }, { onSuccess: () => setText("") });
        }}
      >
        <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={tr("documents.view.commentPlaceholder")} aria-label={tr("documents.view.yourComment")} className="field flex-1 resize-none !text-[15px]" />
        <button type="submit" className="btn !px-3.5" disabled={comment.isPending || !text.trim()} aria-label={tr("documents.view.sendComment")}>
          {comment.isPending ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
        </button>
      </form>
      {comment.isError && <p role="alert" className="mt-2 text-sm text-urgent">{getErrorMessage(comment.error)}</p>}
    </section>
  );
}

function Details({ d }: { d: DocDetail }) {
  const rows: [string, string | null | undefined][] = [
    [tr("documents.view.category"), d.categorie_nom],
    [tr("calendar.form.departmentShort"), d.departement_nom],
    [tr("calendar.form.site"), d.site_nom],
    [tr("labels.eventTypes.projet"), d.projet_nom],
    [tr("labels.eventTypes.mission"), d.mission_reference],
    [tr("documents.view.access"), NIVEAUX[d.niveau_habilitation]?.label],
    [tr("documents.view.uploadedBy"), d.auteur_nom],
    [tr("documents.view.createdOn"), fmtDateTime(d.date_creation)],
    [tr("documents.view.views"), tr("documents.view.viewsValue", { views: d.nb_vues, downloads: d.nb_telechargements })],
  ];
  return (
    <section className="card !p-5">
      <h2 className="section-title flex items-center gap-2"><Info size={18} aria-hidden /> {tr("documents.view.info")}</h2>
      <dl className="mt-3 divide-y divide-line">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2 text-sm">
            <dt className="text-soft">{k}</dt>
            <dd className="text-right font-medium text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Versions({ d }: { d: DocDetail }) {
  const versions = [...d.versions].sort((a, b) => b.numero_version - a.numero_version);
  return (
    <section className="card !p-5">
      <h2 className="section-title flex items-center gap-2"><FileUp size={18} aria-hidden /> {tr("documents.view.versions")}</h2>
      {versions.length === 0 ? (
        <p className="mt-2 text-sm text-soft">{tr("documents.view.noHistory", { n: d.version_courante })}</p>
      ) : (
        <ol className="mt-3 space-y-3">
          {versions.map((v) => (
            <li key={v.id_version} className={`rounded-xl border p-3 ${v.numero_version === d.version_courante ? "border-accent/40 bg-accent/5" : "border-line"}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  {tr("documents.view.version", { n: v.numero_version })}
                  {v.numero_version === d.version_courante && <span className="ml-2 text-xs font-semibold text-accent-dark">{tr("documents.view.current")}</span>}
                </p>
                {v.url_fichier && (
                  <a href={v.url_fichier} target="_blank" rel="noreferrer" aria-label={tr("documents.view.openVersion", { n: v.numero_version })} className="grid size-8 place-items-center rounded-lg text-soft hover:bg-paper hover:text-ink">
                    <Download size={16} />
                  </a>
                )}
              </div>
              <p className="text-sm text-soft">{fmtDateTime(v.date_creation)}{v.modifie_par_nom && <> · {v.modifie_par_nom}</>}</p>
              {v.commentaire && <p className="mt-1 text-sm text-ink">{v.commentaire}</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Journal({ d }: { d: DocDetail }) {
  if (!d.historique.length) return null;
  return (
    <section className="card !p-5">
      <h2 className="section-title flex items-center gap-2"><History size={18} aria-hidden /> {tr("documents.view.log")}</h2>
      <ol className="mt-3 space-y-3 border-l-2 border-line pl-4">
        {d.historique.map((h) => (
          <li key={h.id_historique} className="relative">
            <span aria-hidden className="absolute -left-[1.4rem] top-1.5 size-3 rounded-full bg-stone-300 ring-2 ring-white" />
            <p className="text-sm font-semibold text-ink">{HISTORY_ACTIONS[h.action] ?? h.action}</p>
            <p className="text-sm text-soft">{fmtDateTime(h.date_action)}{h.utilisateur_nom && <> · {h.utilisateur_nom}</>}</p>
            {h.commentaire && <p className="text-sm text-ink">{h.commentaire}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
