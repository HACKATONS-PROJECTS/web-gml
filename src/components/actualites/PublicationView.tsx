"use client";
import MediaGallery from "./MediaGallery";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, FileText, Heart, History, Loader2, MessageCircle, Pencil, Pin, PinOff, Send, Trash2, Users } from "lucide-react";
import QueryBoundary from "@/components/QueryBoundary";
import { getErrorMessage } from "@/lib/api/client";
import type { PublicationComment, PublicationDetail, PublicationReader } from "@/lib/api/social";
import type { UserDetail } from "@/lib/api/types";
import { can } from "@/lib/permissions";
import { PRIORITIES, PUBLICATION_TYPES, fmtDateTime, initials } from "@/lib/publications";
import PublishModal from "./PublishModal";
import {
  useCommentPublication,
  useConfirmPublicationRead,
  useDeletePublication,
  useDeletePublicationComment,
  usePinPublication,
  useMarkPublicationRead,
  useMe,
  usePublication,
  usePublicationReaders,
  usePublishPublication,
  useTogglePublicationLike,
} from "@/lib/queries";
import { tr, useTranslation } from "@/lib/i18n";

/** Fiche complète d'une publication : contenu, confirmation de lecture, réactions, commentaires, diffusion et historique. */
export default function PublicationView({ id }: { id: string }) {
  const q = usePublication(id);
  const markRead = useMarkPublicationRead();

  // Ouvrir la fiche vaut lecture : une seule fois par publication affichée
  const marked = useRef<string | null>(null);
  useEffect(() => {
    if (q.data?.statut === "publiee" && marked.current !== id) {
      marked.current = id;
      markRead.mutate(id);
    }
  }, [id, q.data?.statut, markRead]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 pt-5 sm:px-6 sm:pt-6 lg:px-8">
      <Link href="/actualites" className="link-action -ml-2">
        <ArrowLeft size={16} aria-hidden /> {tr("nav.news")}
      </Link>
      <QueryBoundary query={q}>
        {(p) => (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-8">
              <Article p={p} />
              <Comments p={p} />
            </div>
            <aside className="space-y-5 lg:col-span-4">
              <ReadingPanel p={p} />
              <Versions p={p} />
            </aside>
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}

function Article({ p }: { p: PublicationDetail }) {
  const { data: me } = useMe();
  const { t } = useTranslation();
  const canPublish = can(me, "social.publish");
  const type = PUBLICATION_TYPES[p.type_publication];
  const prio = PRIORITIES[p.priorite];
  const TypeIcon = type.icon;
  const like = useTogglePublicationLike();
  const publish = usePublishPublication();
  const [publishError, setPublishError] = useState("");
  const edited = p.versions.length > 1;

  return (
    <article className="card relative overflow-hidden !p-5 sm:!p-8">
      <span aria-hidden className={`absolute inset-x-0 top-0 h-1 ${prio.bar}`} />

      {p.statut === "brouillon" && (
        <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50/90 p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-amber-200 text-amber-900">
                <FileText size={18} />
              </span>
              <div>
                <p className="font-semibold text-amber-950">{t("notices.news.draftTitle", "Publication à l'état de brouillon")}</p>
                <p className="text-sm text-amber-800">
                  {canPublish
                    ? t("notices.news.draftCanPublish", "Cette note n'a pas encore été diffusée auprès des collaborateurs. Vous pouvez la relire puis la publier dès que vous êtes prêt.")
                    : t("notices.news.draftCannotPublish", "Cette note n'a pas encore été diffusée. Elle sera publiée après validation par une personne habilitée.")}
                </p>
              </div>
            </div>
            {canPublish && (
            <button
              type="button"
              onClick={async () => {
                setPublishError("");
                try {
                  await publish.mutateAsync(p.id_publication);
                } catch (err) {
                  setPublishError(getErrorMessage(err));
                }
              }}
              disabled={publish.isPending}
              className="btn shrink-0 sm:!w-auto"
            >
              {publish.isPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {tr("news.view.publishNow")}
            </button>
            )}
          </div>
          {publishError && (
            <p className="mt-2 text-xs font-semibold text-red-600">{publishError}</p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <span className={`inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-semibold ring-1 ${type.tile}`}>
          <span className="grid size-6 place-items-center rounded-full bg-white/60">
            <TypeIcon size={14} aria-hidden />
          </span>
          {type.label}
        </span>
        {prio.badge && <span className={`rounded-full px-2.5 py-1 text-sm font-semibold ring-1 ${prio.badge}`}>{prio.label}</span>}
        {p.est_epinglee && (
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-soft">
            <Pin size={14} aria-hidden className="rotate-45" /> {tr("news.card.pinned")}
          </span>
        )}
        {p.statut !== "publiee" && <span className="rounded-full bg-paper px-2.5 py-1 text-sm font-semibold text-soft ring-1 ring-line">{p.statut === "brouillon" ? tr("labels.docStatus.brouillon.label") : tr("news.view.archived")}</span>}
        <ManageActions p={p} me={me} />
      </div>

      <h1 className="mt-4 font-display text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">{p.titre}</h1>

      <div className="mt-4 flex items-center gap-3">
        <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-ink font-display text-sm font-bold text-accent-light overflow-hidden">
          {p.auteur_photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.auteur_photo} alt="" className="size-full object-cover" />
          ) : (
            initials(p.auteur_nom)
          )}
        </span>
        <div className="text-sm">
          <p className="font-semibold text-ink">{p.auteur_nom ?? "Dokoti"}</p>
          <p className="text-soft">
            {fmtDateTime(p.date_publication ?? p.date_creation)}
            {edited && <> · {tr("news.view.editedOn", { date: fmtDateTime(p.date_modification) })}</>}
          </p>
        </div>
      </div>

      {p.resume && <p className="mt-6 text-lg leading-relaxed text-ink">{p.resume}</p>}
      <div className="mt-4 whitespace-pre-line text-base leading-[1.75] text-ink/90">{p.contenu}</div>

      {p.pieces_jointes.length > 0 && (
        <div className="mt-6 border-t border-line/60 pt-4">
          <MediaGallery attachments={p.pieces_jointes} />
        </div>
      )}

      {p.confirmation_lecture_requise && p.statut === "publiee" && <ConfirmRead id={p.id_publication} />}

      <div className="mt-6 flex items-center gap-2 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => like.mutate(p.id_publication)}
          aria-pressed={!!p.liked_by_user}
          className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-[15px] font-medium transition-colors ${
            p.liked_by_user ? "bg-red-50 text-urgent" : "text-soft hover:bg-paper hover:text-ink"
          }`}
        >
          <Heart size={18} aria-hidden className={p.liked_by_user ? "fill-current" : ""} /> {p.nb_likes} {tr("news.card.likes")}
        </button>
        <a href="#commentaires" className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-[15px] font-medium text-soft transition-colors hover:bg-paper hover:text-ink">
          <MessageCircle size={18} aria-hidden /> {p.commentaires.length} commentaire{p.commentaires.length > 1 ? "s" : ""}
        </a>
      </div>
    </article>
  );
}

/** Modifier (auteur ou social.edit), épingler (social.pin), supprimer (auteur ou social.delete). */
function ManageActions({ p, me }: { p: PublicationDetail; me?: UserDetail }) {
  const router = useRouter();
  const pin = usePinPublication();
  const remove = useDeletePublication();
  const [editing, setEditing] = useState(false);
  const isAuthor = Boolean(me && p.auteur === me.id_utilisateur);
  const canEdit = p.statut !== "archivee" && (isAuthor || can(me, "social.edit"));
  const canPin = can(me, "social.pin");
  const canDelete = isAuthor || can(me, "social.delete");
  const error = pin.error ?? remove.error;
  if (!canEdit && !canPin && !canDelete) return null;

  const action =
    "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-soft transition-colors hover:bg-paper hover:text-ink disabled:opacity-50";
  return (
    <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
      {canEdit && (
        <button type="button" className={action} onClick={() => setEditing(true)}>
          <Pencil size={15} aria-hidden /> {tr("common.edit")}
        </button>
      )}
      {canPin && p.statut === "publiee" && (
        <button type="button" className={action} disabled={pin.isPending} onClick={() => pin.mutate({ id: p.id_publication, pinned: !p.est_epinglee })}>
          {p.est_epinglee ? <PinOff size={15} aria-hidden /> : <Pin size={15} aria-hidden />}
          {p.est_epinglee ? tr("news.view.unpin") : tr("news.view.pin")}
        </button>
      )}
      {canDelete && (
        <button
          type="button"
          className={`${action} hover:!bg-red-50 hover:!text-urgent`}
          disabled={remove.isPending}
          onClick={() => {
            if (!confirm(tr("news.view.deleteConfirm", { title: p.titre }))) return;
            remove.mutate(p.id_publication, { onSuccess: () => router.push("/actualites") });
          }}
        >
          {remove.isPending ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Trash2 size={15} aria-hidden />} {tr("common.delete")}
        </button>
      )}
      {error && <p role="alert" className="w-full text-right text-sm text-urgent">{getErrorMessage(error)}</p>}
      {editing && <PublishModal open onClose={() => setEditing(false)} publication={p} canPublish={can(me, "social.publish")} canPin={canPin} />}
    </div>
  );
}

/** Encadré « J'ai lu et compris » : l'état vient de la liste des lecteurs (le détail ne l'expose pas). */
function ConfirmRead({ id }: { id: string }) {
  const { data: me } = useMe();
  const { t } = useTranslation();
  const readers = usePublicationReaders(id);
  const confirm = useConfirmPublicationRead();
  const mine = readers.data?.find((r) => r.utilisateur === me?.id_utilisateur);

  if (mine?.confirmee) {
    return (
      <div className="mt-6 flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-900 ring-1 ring-emerald-200">
        <CheckCircle2 size={22} aria-hidden className="shrink-0 text-ok" />
        <p className="text-[15px]">
          {t("notices.news.confirmed", "Vous avez confirmé la lecture")}{mine.date_confirmation && <> {t("notices.news.onDate", { date: fmtDateTime(mine.date_confirmation) }, `le ${fmtDateTime(mine.date_confirmation)}`)}</>}.
        </p>
      </div>
    );
  }
  return (
    <div className="mt-6 flex flex-col gap-3 rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[15px] text-accent-dark">
        <strong>{t("notices.news.confirmRequiredTitle", "Confirmation demandée.")}</strong> {t("notices.news.confirmRequiredDesc", "Indiquez que vous avez pris connaissance de cette consigne.")}
      </p>
      {can(me, "social.read_confirm") && (
        <button type="button" className="btn shrink-0" disabled={confirm.isPending || readers.isPending} onClick={() => confirm.mutate(id)}>
          {confirm.isPending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <CheckCircle2 size={16} aria-hidden />}
          {t("notices.news.confirmButton", "J’ai lu et compris")}
        </button>
      )}
      {confirm.isError && <p role="alert" className="text-sm text-urgent">{getErrorMessage(confirm.error)}</p>}
    </div>
  );
}

function Comments({ p }: { p: PublicationDetail }) {
  const { data: me } = useMe();
  const comment = useCommentPublication();
  const removeComment = useDeletePublicationComment();
  const [text, setText] = useState("");
  const [replyParentId, setReplyParentId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const canComment = Boolean(me);

  return (
    <section id="commentaires" className="card scroll-mt-20 !p-5 sm:!p-6">
      <h2 className="section-title">{tr("news.card.comments")}</h2>
      {p.commentaires.length === 0 && <p className="mt-2 text-[15px] text-soft">{tr("news.view.noComments")}</p>}
      <ul className="mt-3 space-y-4">
        {p.commentaires.map((c) => (
          <li key={c.id_commentaire} className="flex gap-3">
            <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-paper text-xs font-bold text-ink ring-1 ring-line overflow-hidden">
              {c.auteur_photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.auteur_photo} alt="" className="size-full object-cover" />
              ) : (
                initials(c.auteur_nom)
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <p className="text-sm">
                  <span className="font-semibold text-ink">{c.auteur_nom}</span> <span className="text-soft">· {fmtDateTime(c.date_creation)}</span>
                </p>
                <div className="flex items-center gap-3">
                  {canComment && (
                    <button
                      type="button"
                      onClick={() => {
                        setReplyParentId(replyParentId === c.id_commentaire ? null : c.id_commentaire);
                        setReplyText("");
                      }}
                      className="text-xs text-soft hover:text-ink font-medium transition-colors"
                    >
                      {replyParentId === c.id_commentaire ? tr("common.cancel") : tr("news.view.reply")}
                    </button>
                  )}
                  <DeleteComment c={c} me={me} onDelete={() => removeComment.mutate({ id: c.id_commentaire, publication: p.id_publication })} />
                </div>
              </div>
              <p className="mt-0.5 whitespace-pre-line text-[15px] leading-relaxed text-ink">{c.contenu}</p>

              {/* Formulaire de réponse imbriquée */}
              {replyParentId === c.id_commentaire && (
                <form
                  className="mt-2.5 flex items-end gap-2 pl-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!replyText.trim()) return;
                    comment.mutate(
                      { id: p.id_publication, contenu: replyText.trim(), parent: c.id_commentaire },
                      {
                        onSuccess: () => {
                          setReplyText("");
                          setReplyParentId(null);
                        },
                      }
                    );
                  }}
                >
                  <textarea
                    rows={1}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    maxLength={2000}
                    placeholder={tr("news.view.replyTo", { name: c.auteur_nom })}
                    autoFocus
                    className="field flex-1 resize-none !text-sm"
                  />
                  <button
                    type="submit"
                    className="btn btn-primary !py-1.5 !px-3 !text-xs"
                    disabled={comment.isPending || !replyText.trim()}
                  >
                    {comment.isPending ? <Loader2 size={14} className="animate-spin" /> : tr("common.send")}
                  </button>
                </form>
              )}

              {c.reponses.map((r) => (
                <div key={r.id_commentaire} className="mt-3 border-l-2 border-line pl-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm">
                      <span className="font-semibold text-ink">{r.auteur_nom}</span> <span className="text-soft">· {fmtDateTime(r.date_creation)}</span>
                    </p>
                    <DeleteComment c={r} me={me} onDelete={() => removeComment.mutate({ id: r.id_commentaire, publication: p.id_publication })} />
                  </div>
                  <p className="mt-0.5 text-[15px] text-ink">{r.contenu}</p>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {canComment ? (
        <form
          className="mt-5 flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            comment.mutate({ id: p.id_publication, contenu: text.trim() }, { onSuccess: () => setText("") });
          }}
        >
          <textarea
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            placeholder={tr("news.view.commentPlaceholder")}
            aria-label={tr("documents.view.yourComment")}
            className="field flex-1 resize-none !text-[15px]"
          />
          <button type="submit" className="btn !px-3.5" disabled={comment.isPending || !text.trim()} aria-label={tr("documents.view.sendComment")}>
            {comment.isPending ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
          </button>
        </form>
      ) : (
        <p className="mt-4 text-xs text-soft">
          {tr("news.view.loginToComment")}
        </p>
      )}
      {comment.isError && <p role="alert" className="mt-2 text-sm text-urgent">{getErrorMessage(comment.error)}</p>}
      {removeComment.isError && <p role="alert" className="mt-2 text-sm text-urgent">{getErrorMessage(removeComment.error)}</p>}
    </section>
  );
}

/** Supprimer un commentaire : son auteur ou un modérateur (social.moderate). */
function DeleteComment({ c, me, onDelete }: { c: PublicationComment; me?: UserDetail; onDelete: () => void }) {
  if (!me || (c.auteur !== me.id_utilisateur && !can(me, "social.moderate"))) return null;
  return (
    <button
      type="button"
      onClick={() => confirm(tr("news.view.deleteCommentConfirm")) && onDelete()}
      className="inline-flex items-center gap-1 text-xs font-medium text-soft transition-colors hover:text-urgent"
    >
      <Trash2 size={13} aria-hidden /> {tr("common.delete")}
    </button>
  );
}

function Bar({ label, value, total, pct, color }: { label: string; value: number; total: number; pct: number; color: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-soft">{label}</span>
        <span className="font-semibold text-ink">
          {value} / {total}
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
    </div>
  );
}

/** Diffusion et suivi de lecture : rend visible l'écart entre « publié » et « réellement lu ». */
function ReadingPanel({ p }: { p: PublicationDetail }) {
  const s = p.statistiques_lecture;
  const readers = usePublicationReaders(p.id_publication);
  const targets = [...p.sites_noms, ...p.departements_noms, ...p.utilisateurs_cibles_noms];

  return (
    <section className="card !p-5">
      <h2 className="section-title flex items-center gap-2">
        <Users size={18} aria-hidden /> {tr("news.view.distribution")}
      </h2>
      {targets.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {targets.map((t) => (
            <span key={t} className="rounded-full bg-paper px-2.5 py-1 text-sm text-ink ring-1 ring-line">
              {t}
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-sm text-soft">{tr("news.view.noRecipients")}</p>
      )}

      {p.statut === "publiee" && (
        <div className="mt-5 space-y-3">
          <Bar label={tr("news.view.read")} value={s.total_lectures} total={s.total_cibles} pct={s.pourcentage_lecture} color="bg-ink" />
          {p.confirmation_lecture_requise && (
            <Bar label={tr("news.view.readConfirmed")} value={s.total_confirmees} total={s.total_cibles} pct={s.pourcentage_confirmation} color="bg-ok" />
          )}
          <ReaderAvatars readers={readers.data} />
        </div>
      )}
    </section>
  );
}

function ReaderAvatars({ readers }: { readers?: PublicationReader[] }) {
  if (!readers?.length) return null;
  const shown = readers.slice(0, 6);
  return (
    <div className="flex items-center gap-2 pt-1">
      <div className="flex -space-x-2">
        {shown.map((r) => (
          <span key={r.id_lecture} title={r.utilisateur_nom} className="relative grid size-8 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-accent-light ring-2 ring-white overflow-hidden">
            {r.utilisateur_photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.utilisateur_photo} alt="" className="size-full object-cover" />
            ) : (
              initials(r.utilisateur_nom)
            )}
          </span>
        ))}
      </div>
      <span className="text-sm text-soft">
        {tr("news.view.readBy", { name: readers[0].utilisateur_nom })}
        {readers.length > 1 && <> {tr(readers.length > 2 ? "news.view.andOthers" : "news.view.andOther", { count: readers.length - 1 })}</>}
      </span>
    </div>
  );
}

/** Historique des modifications : auteur, date et motif de chaque version (exigence de traçabilité). */
function Versions({ p }: { p: PublicationDetail }) {
  const versions = [...p.versions].sort((a, b) => b.numero_version - a.numero_version);
  return (
    <section className="card !p-5">
      <h2 className="section-title flex items-center gap-2">
        <History size={18} aria-hidden /> {tr("news.view.history")}
      </h2>
      {versions.length === 0 ? (
        <p className="mt-2 text-sm text-soft">{tr("news.view.original")}</p>
      ) : (
        <ol className="mt-3 space-y-4 border-l-2 border-line pl-4">
          {versions.map((v, i) => (
            <li key={v.id_version} className="relative">
              <span aria-hidden className={`absolute -left-[1.4rem] top-1 size-3 rounded-full ring-2 ring-white ${i === 0 ? "bg-accent" : "bg-stone-300"}`} />
              <p className="text-sm font-semibold text-ink">
                {tr("documents.view.version", { n: v.numero_version })}
                {i === 0 && <span className="ml-2 rounded-full bg-paper px-2 py-0.5 text-xs font-semibold text-soft">{tr("news.view.latest")}</span>}
              </p>
              <p className="text-sm text-soft">
                {fmtDateTime(v.date_modification)}
                {v.modifie_par_nom && <> · {v.modifie_par_nom}</>}
              </p>
              {v.commentaire_modification && <p className="mt-0.5 text-sm text-ink">{v.commentaire_modification}</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
