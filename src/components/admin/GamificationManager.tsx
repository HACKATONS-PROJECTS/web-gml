"use client";
import { tr } from "@/lib/i18n-core";
import React, { useState } from "react";
import {
  Award,
  Flame,
  Plus,
  Trash2,
  Edit2,
  XCircle,
  Users,
  HelpCircle,
  BarChart3,
  Check,
  Star,
  Lightbulb,
  Eye,
  EyeOff,
  X,
} from "lucide-react";
import Modal from "@/components/admin/Modal";
import ConfirmModal from "@/components/admin/ConfirmModal";
import {
  BADGE_ICONS,
  InlineMessage,
  StatutTag,
  TabBar,
  formatDate,
  fromLocalInput,
  getBadgeIcon,
  labelCls,
  toLocalInput,
  type TabItem,
} from "@/components/animation/shared";
import {
  useMe,
  useBadges,
  useCreateBadge,
  useUpdateBadge,
  useDeleteBadge,
  useQuizList,
  useCreateQuiz,
  useUpdateQuiz,
  useDeleteQuiz,
  useChallenges,
  useCreateChallenge,
  useUpdateChallenge,
  useDeleteChallenge,
  useSondages,
  useCreateSondage,
  useUpdateSondage,
  useDeleteSondage,
  useJeuxAnnuaire,
  useCreateJeuAnnuaire,
  useUpdateJeuAnnuaire,
  useDeleteJeuAnnuaire,
  useVictoires,
  useModerateVictoire,
  useDeleteVictoire,
  usePropositions,
  useModerateProposition,
  useDeleteProposition,
  useSites,
  useDirectory,
} from "@/lib/queries";
import { can } from "@/lib/permissions";
import { getErrorMessage } from "@/lib/api/client";
import {
  STATUT_LABELS,
  type ApiBadge,
  type ApiChallenge,
  type ApiContenuBase,
  type ApiJeuAnnuaire,
  type ApiPropositionContenu,
  type ApiQuiz,
  type ApiSondage,
  type StatutContenu,
} from "@/lib/api/gamification";

type AdminTab = "quiz" | "challenges" | "sondages" | "jeux" | "victoires" | "propositions" | "badges";

type SiteOption = { id_site: string; nom: string };

/** Ce qui est ouvert : un formulaire (création si item absent) ou une confirmation de suppression. */
type Editor =
  | { kind: "quiz"; item?: ApiQuiz }
  | { kind: "challenge"; item?: ApiChallenge }
  | { kind: "sondage"; item?: ApiSondage }
  | { kind: "jeu"; item?: ApiJeuAnnuaire }
  | { kind: "badge"; item?: ApiBadge }
  | { kind: "rejet"; item: ApiPropositionContenu }
  | null;

type PendingDelete = { label: string; run: () => Promise<unknown> } | null;

const EDITABLE_STATUTS: StatutContenu[] = ["brouillon", "valide"];

export default function GamificationManager() {
  const { data: me } = useMe();
  const canManage = can(me, "gamification.manage");
  const canModerate = can(me, "gamification.moderate");

  const [activeTab, setActiveTab] = useState<AdminTab>(canManage ? "quiz" : "victoires");
  const [editor, setEditor] = useState<Editor>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const [listError, setListError] = useState("");

  // Vue de gestion : tous les statuts (brouillons, en attente, rejetés).
  const { data: badges = [], isLoading: loadingBadges } = useBadges("gestion");
  const { data: quizList = [], isLoading: loadingQuiz } = useQuizList("gestion");
  const { data: challenges = [], isLoading: loadingChallenges } = useChallenges("gestion");
  const { data: sondages = [], isLoading: loadingSondages } = useSondages("gestion");
  const { data: jeux = [], isLoading: loadingJeux } = useJeuxAnnuaire("gestion");
  const { data: victoires = [], isLoading: loadingVictoires } = useVictoires("gestion");
  const { data: propositions = [], isLoading: loadingPropositions } = usePropositions(canModerate);
  const { data: sites = [] } = useSites();

  const updateQuizMut = useUpdateQuiz();
  const deleteQuizMut = useDeleteQuiz();
  const updateChallengeMut = useUpdateChallenge();
  const deleteChallengeMut = useDeleteChallenge();
  const updateSondageMut = useUpdateSondage();
  const deleteSondageMut = useDeleteSondage();
  const updateJeuMut = useUpdateJeuAnnuaire();
  const deleteJeuMut = useDeleteJeuAnnuaire();
  const deleteBadgeMut = useDeleteBadge();
  const moderateVictoireMut = useModerateVictoire();
  const deleteVictoireMut = useDeleteVictoire();
  const moderatePropositionMut = useModerateProposition();
  const deletePropositionMut = useDeleteProposition();

  const run = async (action: () => Promise<unknown>) => {
    setListError("");
    try {
      await action();
    } catch (err) {
      setListError(getErrorMessage(err));
    }
  };

  const enAttente = (items: ApiContenuBase[]) => items.filter((i) => i.statut === "en_attente").length;

  const tabs: TabItem<AdminTab>[] = [
    ...(canManage
      ? ([
          { id: "quiz", label: tr("admin.gamif.quiz"), icon: <HelpCircle size={16} />, count: quizList.length },
          { id: "challenges", label: tr("admin.gamif.challenges"), icon: <Flame size={16} />, count: challenges.length },
          { id: "sondages", label: tr("admin.gamif.sondages"), icon: <BarChart3 size={16} />, count: sondages.length },
          { id: "jeux", label: tr("admin.gamif.quiEst"), icon: <Users size={16} />, count: jeux.length },
        ] as TabItem<AdminTab>[])
      : []),
    ...(canModerate
      ? ([
          { id: "victoires", label: tr("admin.gamif.victoiresModerer"), icon: <Star size={16} />, count: enAttente(victoires) },
          { id: "propositions", label: tr("admin.gamif.propositions"), icon: <Lightbulb size={16} />, count: enAttente(propositions) },
        ] as TabItem<AdminTab>[])
      : []),
    ...(canManage ? ([{ id: "badges", label: tr("admin.gamif.badges"), icon: <Award size={16} />, count: badges.length }] as TabItem<AdminTab>[]) : []),
  ];

  /** Bouton « Publier / Repasser en brouillon » commun aux contenus créés par l'administration. */
  const publishToggle = (item: ApiContenuBase, update: (statut: StatutContenu) => Promise<unknown>) => {
    const publie = item.statut === "valide";
    return (
      <button
        onClick={() => run(() => update(publie ? "brouillon" : "valide"))}
        className={publie ? "btn-ghost !w-auto !min-h-8 !px-2.5 text-xs" : "btn !min-h-8 !px-2.5 text-xs"}
        title={publie ? tr("admin.gamif.retirerEspaceJoueur") : tr("admin.gamif.rendreVisibleDansEspace")}
      >
        {publie ? <EyeOff size={13} /> : <Eye size={13} />} {publie ? tr("admin.gamif.depublier") : tr("admin.gamif.publier")}
      </button>
    );
  };

  const iconBtn = "rounded p-1.5 text-soft hover:bg-paper hover:text-ink";
  const deleteBtn = "rounded p-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-800";

  return (
    <div className="space-y-6">
      <TabBar tabs={tabs} active={activeTab} onChange={(t) => { setActiveTab(t); setListError(""); }} />

      <InlineMessage>{listError}</InlineMessage>

      {/* QUIZ */}
      {activeTab === "quiz" && (
        <Section
          title="Quiz & questionnaires"
          action={<button onClick={() => setEditor({ kind: "quiz" })} className="btn text-xs"><Plus size={14} /> {tr("admin.gamif.creerQuiz")}</button>}
          loading={loadingQuiz}
          empty={quizList.length === 0 && tr("admin.gamif.aucunQuizCree")}
        >
          {quizList.map((quiz) => (
            <ContenuRow
              key={quiz.id_contenu}
              item={quiz}
              tags={<span className="tag bg-amber-50 text-amber-800">{quiz.est_hebdomadaire ? tr("admin.gamif.hebdomadaire") : tr("admin.gamif.thematique")}</span>}
              meta={tr("admin.gamif.quizMeta", { questions: quiz.nombre_questions, s: quiz.nombre_questions > 1 ? "s" : "", minutes: quiz.duree_minutes, score: quiz.score_max_possible, attempts: quiz.nombre_tentatives ?? 0 })}
            >
              {publishToggle(quiz, (statut) => updateQuizMut.mutateAsync({ id: quiz.id_contenu, statut }))}
              <button onClick={() => setEditor({ kind: "quiz", item: quiz })} className={iconBtn} title={tr("admin.gamif.modifier")}><Edit2 size={15} /></button>
              <button
                onClick={() => setPendingDelete({ label: tr("admin.gamif.quiz2", { titre: quiz.titre }), run: () => deleteQuizMut.mutateAsync(quiz.id_contenu) })}
                className={deleteBtn}
                title={tr("admin.gamif.supprimer")}
              >
                <Trash2 size={15} />
              </button>
            </ContenuRow>
          ))}
        </Section>
      )}

      {/* CHALLENGES */}
      {activeTab === "challenges" && (
        <Section
          title={tr("admin.gamif.challengesMois")}
          action={<button onClick={() => setEditor({ kind: "challenge" })} className="btn text-xs"><Plus size={14} /> {tr("admin.gamif.creerChallenge")}</button>}
          loading={loadingChallenges}
          empty={challenges.length === 0 && tr("admin.gamif.aucunChallenge")}
        >
          {challenges.map((chal) => (
            <ContenuRow
              key={chal.id_contenu}
              item={chal}
              tags={chal.est_termine ? <span className="tag bg-stone-100 text-stone-700">{tr("admin.gamif.cloture")}</span> : null}
              meta={`${chal.date_fin ? tr("admin.gamif.fromTo", { from: formatDate(chal.date_debut), to: formatDate(chal.date_fin) }) : tr("admin.gamif.fromOnly", { from: formatDate(chal.date_debut) })} · ${tr("admin.gamif.entries", { count: chal.soumissions?.length || 0 })}${chal.recompense_badge_nom ? ` · ${tr("admin.gamif.badgeNamed", { name: chal.recompense_badge_nom })}` : ""}`}
            >
              {publishToggle(chal, (statut) => updateChallengeMut.mutateAsync({ id: chal.id_contenu, statut }))}
              <button onClick={() => setEditor({ kind: "challenge", item: chal })} className={iconBtn} title={tr("admin.gamif.modifier")}><Edit2 size={15} /></button>
              <button
                onClick={() => setPendingDelete({ label: tr("admin.gamif.challenge", { titre: chal.titre }), run: () => deleteChallengeMut.mutateAsync(chal.id_contenu) })}
                className={deleteBtn}
                title={tr("admin.gamif.supprimer")}
              >
                <Trash2 size={15} />
              </button>
            </ContenuRow>
          ))}
        </Section>
      )}

      {/* SONDAGES */}
      {activeTab === "sondages" && (
        <Section
          title={tr("admin.gamif.sondagesInternes")}
          action={<button onClick={() => setEditor({ kind: "sondage" })} className="btn text-xs"><Plus size={14} /> {tr("admin.gamif.nouveauSondage")}</button>}
          loading={loadingSondages}
          empty={sondages.length === 0 && tr("admin.gamif.aucunSondage")}
        >
          {sondages.map((sond) => (
            <ContenuRow
              key={sond.id_contenu}
              item={sond}
              tags={
                <>
                  <span className="tag bg-sky-50 text-sky-800">{sond.allow_multiple ? tr("admin.gamif.choixMultiples") : tr("admin.gamif.choixUnique")}</span>
                  {sond.est_anonyme && <span className="tag bg-stone-100 text-stone-700">{tr("admin.gamif.anonyme")}</span>}
                  {sond.est_termine && <span className="tag bg-stone-100 text-stone-700">{tr("admin.gamif.cloture")}</span>}
                </>
              }
              meta={`${sond.options?.length || 0} options · ${sond.total_votes} vote(s)${sond.date_fin ? ` · clôture le ${formatDate(sond.date_fin)}` : ""}`}
            >
              {publishToggle(sond, (statut) => updateSondageMut.mutateAsync({ id: sond.id_contenu, statut }))}
              <button onClick={() => setEditor({ kind: "sondage", item: sond })} className={iconBtn} title={tr("admin.gamif.modifier")}><Edit2 size={15} /></button>
              <button
                onClick={() => setPendingDelete({ label: tr("admin.gamif.sondage", { titre: sond.titre }), run: () => deleteSondageMut.mutateAsync(sond.id_contenu) })}
                className={deleteBtn}
                title={tr("admin.gamif.supprimer")}
              >
                <Trash2 size={15} />
              </button>
            </ContenuRow>
          ))}
        </Section>
      )}

      {/* JEU QUI EST-CE ? */}
      {activeTab === "jeux" && (
        <Section
          title={tr("admin.gamif.jeuQuiEst")}
          action={<button onClick={() => setEditor({ kind: "jeu" })} className="btn text-xs"><Plus size={14} /> {tr("admin.gamif.nouveauJeu")}</button>}
          loading={loadingJeux}
          empty={jeux.length === 0 && tr("admin.gamif.aucunJeu")}
        >
          {jeux.map((jeu) => (
            <ContenuRow key={jeu.id_contenu} item={jeu} meta={tr("admin.gamif.gameMeta", { answer: jeu.reponse_correcte_nom || "—", clue: jeu.indice_1 })}>
              {publishToggle(jeu, (statut) => updateJeuMut.mutateAsync({ id: jeu.id_contenu, statut }))}
              <button onClick={() => setEditor({ kind: "jeu", item: jeu })} className={iconBtn} title={tr("admin.gamif.modifier")}><Edit2 size={15} /></button>
              <button
                onClick={() => setPendingDelete({ label: tr("admin.gamif.jeu", { titre: jeu.titre }), run: () => deleteJeuMut.mutateAsync(jeu.id_contenu) })}
                className={deleteBtn}
                title={tr("admin.gamif.supprimer")}
              >
                <Trash2 size={15} />
              </button>
            </ContenuRow>
          ))}
        </Section>
      )}

      {/* MODÉRATION DES VICTOIRES */}
      {activeTab === "victoires" && (
        <Section title={tr("admin.gamif.temoignagesClientsReussites")} loading={loadingVictoires} empty={victoires.length === 0 && tr("admin.gamif.aucuneVictoirePartagee")}>
          {victoires.map((vic) => (
            <ContenuRow
              key={vic.id_contenu}
              item={vic}
              tags={<span className="text-xs font-semibold text-ink">{vic.client_nom || tr("admin.gamif.clientDokoti")}</span>}
              meta={vic.temoignage ? `« ${vic.temoignage} »` : vic.description}
            >
              {vic.statut !== "valide" && (
                <button onClick={() => run(() => moderateVictoireMut.mutateAsync({ id: vic.id_contenu, statut: "valide" }))} className="btn !min-h-8 !px-2.5 text-xs">
                  <Check size={13} /> {tr("admin.gamif.valider")}
                </button>
              )}
              {vic.statut !== "rejete" && (
                <button
                  onClick={() => run(() => moderateVictoireMut.mutateAsync({ id: vic.id_contenu, statut: "rejete" }))}
                  className="btn-ghost !w-auto !min-h-8 !px-2.5 text-xs !text-rose-700"
                >
                  <XCircle size={13} /> {tr("admin.gamif.rejeter")}
                </button>
              )}
              <button
                onClick={() => setPendingDelete({ label: tr("admin.gamif.victoire", { titre: vic.titre }), run: () => deleteVictoireMut.mutateAsync(vic.id_contenu) })}
                className={deleteBtn}
                title={tr("admin.gamif.supprimer")}
              >
                <Trash2 size={15} />
              </button>
            </ContenuRow>
          ))}
        </Section>
      )}

      {/* PROPOSITIONS DE CONTENU */}
      {activeTab === "propositions" && (
        <Section
          title={tr("admin.gamif.propositionsDepartements")}
          loading={loadingPropositions}
          empty={propositions.length === 0 && tr("admin.gamif.aucunePropositionRecue")}
        >
          {propositions.map((prop) => (
            <ContenuRow
              key={prop.id_contenu}
              item={prop}
              tags={<span className="tag bg-amber-50 text-amber-800">{prop.type_contenu_display}</span>}
              meta={[prop.departement_nom && tr("admin.gamif.departement", { departement_nom: prop.departement_nom }), prop.description, prop.commentaire_moderation && `Commentaire : ${prop.commentaire_moderation}`]
                .filter(Boolean)
                .join(" · ")}
            >
              {prop.statut !== "valide" && (
                <button onClick={() => run(() => moderatePropositionMut.mutateAsync({ id: prop.id_contenu, statut: "valide" }))} className="btn !min-h-8 !px-2.5 text-xs">
                  <Check size={13} /> {tr("admin.gamif.valider")}
                </button>
              )}
              {prop.statut !== "rejete" && (
                <button onClick={() => setEditor({ kind: "rejet", item: prop })} className="btn-ghost !w-auto !min-h-8 !px-2.5 text-xs !text-rose-700">
                  <XCircle size={13} /> {tr("admin.gamif.rejeter")}
                </button>
              )}
              <button
                onClick={() => setPendingDelete({ label: tr("admin.gamif.proposition", { titre: prop.titre }), run: () => deletePropositionMut.mutateAsync(prop.id_contenu) })}
                className={deleteBtn}
                title={tr("admin.gamif.supprimer")}
              >
                <Trash2 size={15} />
              </button>
            </ContenuRow>
          ))}
        </Section>
      )}

      {/* BADGES */}
      {activeTab === "badges" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-ink">{tr("admin.gamif.badgesHonorifiques")}</h3>
            <button onClick={() => setEditor({ kind: "badge" })} className="btn text-xs"><Plus size={14} /> {tr("admin.gamif.creerBadge")}</button>
          </div>
          {loadingBadges ? (
            <div className="card py-8 text-center text-sm text-soft">{tr("admin.gamif.chargement")}</div>
          ) : badges.length === 0 ? (
            <div className="card py-8 text-center text-sm text-soft">{tr("admin.gamif.aucunBadge")}</div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
              {badges.map((badge) => (
                <div key={badge.id_badge} className={`card !p-4 flex flex-col justify-between ${badge.est_actif ? "" : "opacity-60"}`}>
                  <div className="flex flex-col items-center text-center">
                    <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full" style={{ backgroundColor: `${badge.couleur}20`, color: badge.couleur }}>
                      {getBadgeIcon(badge.icone, 24)}
                    </div>
                    <h4 className="text-sm font-semibold text-ink">{badge.nom}</h4>
                    <p className="mt-1 line-clamp-2 text-xs text-soft">{badge.description}</p>
                    <span className="tag mt-2 bg-amber-50 text-amber-800">{badge.points_xp} {tr("admin.gamif.xpRequis")}</span>
                    {!badge.est_actif && <span className="mt-1 text-xs text-soft">{tr("admin.gamif.inactif")}</span>}
                  </div>
                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-line pt-3">
                    <button onClick={() => setEditor({ kind: "badge", item: badge })} className={iconBtn} title={tr("admin.gamif.modifier")}><Edit2 size={14} /></button>
                    <button
                      onClick={() => setPendingDelete({ label: tr("admin.gamif.badge", { nom: badge.nom }), run: () => deleteBadgeMut.mutateAsync(badge.id_badge) })}
                      className={deleteBtn}
                      title={tr("admin.gamif.supprimer")}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODALS */}
      <Modal
        open={editor?.kind === "quiz"}
        onClose={() => setEditor(null)}
        title={editor?.kind === "quiz" && editor.item ? tr("admin.gamif.modifierQuiz") : tr("admin.gamif.nouveauQuiz")}
        subtitle={tr("admin.gamif.questionsReponsesPossiblesBonnes")}
        icon={<HelpCircle size={18} />}
        size="lg"
      >
        {editor?.kind === "quiz" && <QuizForm quiz={editor.item} sites={sites} onDone={() => setEditor(null)} />}
      </Modal>

      <Modal
        open={editor?.kind === "challenge"}
        onClose={() => setEditor(null)}
        title={editor?.kind === "challenge" && editor.item ? tr("admin.gamif.modifierChallenge") : tr("admin.gamif.nouveauChallenge")}
        icon={<Flame size={18} />}
      >
        {editor?.kind === "challenge" && <ChallengeForm challenge={editor.item} sites={sites} badges={badges} onDone={() => setEditor(null)} />}
      </Modal>

      <Modal
        open={editor?.kind === "sondage"}
        onClose={() => setEditor(null)}
        title={editor?.kind === "sondage" && editor.item ? tr("admin.gamif.modifierSondage") : tr("admin.gamif.nouveauSondage")}
        icon={<BarChart3 size={18} />}
      >
        {editor?.kind === "sondage" && <SondageForm sondage={editor.item} sites={sites} onDone={() => setEditor(null)} />}
      </Modal>

      <Modal
        open={editor?.kind === "jeu"}
        onClose={() => setEditor(null)}
        title={editor?.kind === "jeu" && editor.item ? tr("admin.gamif.modifierJeu") : tr("admin.gamif.nouveauQuiEst")}
        icon={<Users size={18} />}
      >
        {editor?.kind === "jeu" && <JeuForm jeu={editor.item} sites={sites} onDone={() => setEditor(null)} />}
      </Modal>

      <Modal
        open={editor?.kind === "badge"}
        onClose={() => setEditor(null)}
        title={editor?.kind === "badge" && editor.item ? tr("admin.gamif.modifierBadge") : tr("admin.gamif.nouveauBadge")}
        icon={<Award size={18} />}
        size="sm"
      >
        {editor?.kind === "badge" && <BadgeForm badge={editor.item} onDone={() => setEditor(null)} />}
      </Modal>

      <Modal open={editor?.kind === "rejet"} onClose={() => setEditor(null)} title={tr("admin.gamif.rejeterProposition")} icon={<XCircle size={18} />} size="sm">
        {editor?.kind === "rejet" && <RejetForm proposition={editor.item} onDone={() => setEditor(null)} />}
      </Modal>

      <ConfirmModal
        open={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete?.run()}
        title={tr("admin.gamif.confirmerSuppression")}
        message={<>{tr("admin.gamif.supprimerDefinitivement")} {pendingDelete?.label} {tr("admin.gamif.actionEstIrreversible")}</>}
        confirmLabel={tr("admin.gamif.supprimer")}
      />
    </div>
  );
}

// ============================================================
// BRIQUES DE LISTE
// ============================================================
function Section({
  title,
  action,
  loading,
  empty,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  loading: boolean;
  empty: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {action}
      </div>
      {loading ? (
        <div className="card py-8 text-center text-sm text-soft">{tr("admin.gamif.chargement")}</div>
      ) : empty ? (
        <div className="card py-8 text-center text-sm text-soft">{empty}</div>
      ) : (
        <div className="card !p-0 divide-y divide-line overflow-hidden">{children}</div>
      )}
    </div>
  );
}

function ContenuRow({
  item,
  tags,
  meta,
  children,
}: {
  item: ApiContenuBase;
  tags?: React.ReactNode;
  meta?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 p-4 hover:bg-paper/30 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatutTag statut={item.statut} />
          {tags}
        </div>
        <h4 className="text-sm font-semibold text-ink">{item.titre}</h4>
        {meta && <p className="line-clamp-2 text-xs text-soft">{meta}</p>}
        <p className="text-xs text-soft">
          {item.site_cible_nom ? tr("admin.gamif.site", { site_cible_nom: item.site_cible_nom }) : tr("admin.gamif.tousSites")}
          {item.auteur_nom && tr("admin.gamif.par", { auteur_nom: item.auteur_nom })} · {formatDate(item.date_creation)}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

// ============================================================
// CHAMPS DE FORMULAIRE COMMUNS
// ============================================================
function FormActions({ pending, submitLabel, onCancel }: { pending: boolean; submitLabel: string; onCancel: () => void }) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
      <button type="button" onClick={onCancel} className="btn-ghost !w-auto text-xs">{tr("admin.gamif.annuler")}</button>
      <button type="submit" disabled={pending} className="btn text-xs">{pending ? tr("admin.gamif.enregistrement") : submitLabel}</button>
    </div>
  );
}

function SiteStatutFields({
  sites,
  siteCible,
  statut,
  onSite,
  onStatut,
}: {
  sites: SiteOption[];
  siteCible: string;
  statut: StatutContenu;
  onSite: (v: string) => void;
  onStatut: (v: StatutContenu) => void;
}) {
  const statuts = EDITABLE_STATUTS.includes(statut) ? EDITABLE_STATUTS : [statut, ...EDITABLE_STATUTS];
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <label className={labelCls} htmlFor="gamif-site">{tr("admin.gamif.siteCible")}</label>
        <select id="gamif-site" value={siteCible} onChange={(e) => onSite(e.target.value)} className="field">
          <option value="">{tr("admin.gamif.tousSites")}</option>
          {sites.map((s) => (
            <option key={s.id_site} value={s.id_site}>{s.nom}</option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelCls} htmlFor="gamif-statut">{tr("admin.gamif.statut")}</label>
        <select id="gamif-statut" value={statut} onChange={(e) => onStatut(e.target.value as StatutContenu)} className="field">
          {statuts.map((s) => (
            <option key={s} value={s}>{STATUT_LABELS[s]}{s === "valide" ? tr("admin.gamif.visibleJoueurs") : ""}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

// ============================================================
// FORMULAIRE QUIZ : N questions × N réponses, une ou plusieurs bonnes réponses
// ============================================================
type OptionDraft = { texte: string; est_correcte: boolean };
type QuestionDraft = { texte: string; explication: string; options: OptionDraft[] };

const newOption = (correct = false): OptionDraft => ({ texte: "", est_correcte: correct });
const newQuestion = (): QuestionDraft => ({ texte: "", explication: "", options: [newOption(true), newOption()] });

function QuizForm({ quiz, sites, onDone }: { quiz?: ApiQuiz; sites: SiteOption[]; onDone: () => void }) {
  const createMut = useCreateQuiz();
  const updateMut = useUpdateQuiz();
  const verrouille = (quiz?.nombre_tentatives ?? 0) > 0;

  const [form, setForm] = useState({
    titre: quiz?.titre ?? "",
    description: quiz?.description ?? "",
    duree_minutes: quiz?.duree_minutes ?? 5,
    est_hebdomadaire: quiz?.est_hebdomadaire ?? true,
    nombre_tentatives_autorisees: quiz?.nombre_tentatives_autorisees ?? 1,
    site_cible: quiz?.site_cible ?? "",
    statut: quiz?.statut ?? ("brouillon" as StatutContenu),
  });
  const [questions, setQuestions] = useState<QuestionDraft[]>(
    quiz?.questions?.length
      ? quiz.questions.map((q) => ({
          texte: q.texte,
          explication: q.explication ?? "",
          options: q.options.map((o) => ({ texte: o.texte, est_correcte: !!o.est_correcte })),
        }))
      : [newQuestion()]
  );
  const [error, setError] = useState("");

  const updateQuestion = (qIdx: number, patch: Partial<QuestionDraft>) =>
    setQuestions((prev) => prev.map((q, i) => (i === qIdx ? { ...q, ...patch } : q)));
  const updateOption = (qIdx: number, oIdx: number, patch: Partial<OptionDraft>) =>
    setQuestions((prev) =>
      prev.map((q, i) => (i === qIdx ? { ...q, options: q.options.map((o, j) => (j === oIdx ? { ...o, ...patch } : o)) } : q))
    );

  const validate = (): string => {
    if (!form.titre.trim()) return tr("admin.gamif.titreEstObligatoire");
    if (verrouille) return "";
    if (questions.length === 0) return tr("admin.gamif.ajoutezMoinsQuestion");
    for (const [i, q] of questions.entries()) {
      if (!q.texte.trim()) return tr("admin.gamif.questionNPasEnonce", { p0: i + 1 });
      if (q.options.length < 2) return tr("admin.gamif.questionDoitProposerMoins", { p0: i + 1 });
      if (q.options.some((o) => !o.texte.trim())) return tr("admin.gamif.reponseQuestionEstVide", { p0: i + 1 });
      if (!q.options.some((o) => o.est_correcte)) return tr("admin.gamif.cochezMoinsBonneReponse", { p0: i + 1 });
    }
    return "";
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = validate();
    if (msg) return setError(msg);
    setError("");

    const payload = {
      ...form,
      titre: form.titre.trim(),
      site_cible: form.site_cible || null,
      ...(verrouille
        ? {}
        : {
            questions: questions.map((q, i) => ({
              texte: q.texte.trim(),
              explication: q.explication.trim(),
              ordre: i + 1,
              points_max: q.options.filter((o) => o.est_correcte).length,
              options: q.options.map((o, j) => ({ texte: o.texte.trim(), est_correcte: o.est_correcte, points: o.est_correcte ? 1 : 0, ordre: j + 1 })),
            })),
          }),
    };
    try {
      if (quiz) await updateMut.mutateAsync({ id: quiz.id_contenu, ...payload });
      else await createMut.mutateAsync(payload);
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className={labelCls} htmlFor="quiz-titre">{tr("admin.gamif.titre")}</label>
        <input id="quiz-titre" required value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} className="field" placeholder={tr("admin.gamif.exStandardsSecuriteTournage")} />
      </div>
      <div>
        <label className={labelCls} htmlFor="quiz-desc">{tr("admin.gamif.description")}</label>
        <textarea id="quiz-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className={labelCls} htmlFor="quiz-duree">{tr("admin.gamif.dureeMinutes")}</label>
          <input id="quiz-duree" type="number" min={1} value={form.duree_minutes} onChange={(e) => setForm({ ...form, duree_minutes: Number(e.target.value) })} className="field" />
        </div>
        <div>
          <label className={labelCls} htmlFor="quiz-tentatives">{tr("admin.gamif.tentativesAutorisees")}</label>
          <input id="quiz-tentatives" type="number" min={1} value={form.nombre_tentatives_autorisees} onChange={(e) => setForm({ ...form, nombre_tentatives_autorisees: Number(e.target.value) })} className="field" />
        </div>
        <label className="flex items-center gap-2 pt-6 text-sm text-ink">
          <input type="checkbox" checked={form.est_hebdomadaire} onChange={(e) => setForm({ ...form, est_hebdomadaire: e.target.checked })} />
          {tr("admin.gamif.quizSemaine")}
        </label>
      </div>
      <SiteStatutFields
        sites={sites}
        siteCible={form.site_cible}
        statut={form.statut}
        onSite={(v) => setForm({ ...form, site_cible: v })}
        onStatut={(v) => setForm({ ...form, statut: v })}
      />

      <div className="space-y-3 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-semibold text-ink">{tr("admin.gamif.questions")}{questions.length})</p>
          {!verrouille && (
            <button type="button" onClick={() => setQuestions((prev) => [...prev, newQuestion()])} className="btn-ghost !w-auto !min-h-8 text-xs">
              <Plus size={14} /> {tr("admin.gamif.ajouterQuestion")}
            </button>
          )}
        </div>
        {verrouille && (
          <InlineMessage tone="info">{tr("admin.gamif.collaborateursOntDejaRepondu")}</InlineMessage>
        )}

        {questions.map((q, qIdx) => (
          <fieldset key={qIdx} disabled={verrouille} className="space-y-2 rounded border border-line bg-paper/50 p-3">
            <div className="flex items-center justify-between gap-2">
              <legend className="text-xs font-semibold uppercase tracking-wider text-soft">{tr("admin.gamif.question")} {qIdx + 1}</legend>
              {!verrouille && questions.length > 1 && (
                <button
                  type="button"
                  onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                  className="flex items-center gap-1 rounded px-1.5 py-1 text-xs text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 size={13} /> {tr("admin.gamif.retirer")}
                </button>
              )}
            </div>
            <input
              required
              value={q.texte}
              onChange={(e) => updateQuestion(qIdx, { texte: e.target.value })}
              placeholder={tr("admin.gamif.enonceQuestion")}
              aria-label={tr("admin.gamif.enonceQuestion2", { p0: qIdx + 1 })}
              className="field font-medium"
            />
            <input
              value={q.explication}
              onChange={(e) => updateQuestion(qIdx, { explication: e.target.value })}
              placeholder={tr("admin.gamif.explicationAfficheeApresReponse")}
              aria-label={tr("admin.gamif.explicationQuestion", { p0: qIdx + 1 })}
              className="field"
            />
            <p className="text-xs text-soft">{tr("admin.gamif.cochezOuBonnesReponses")}</p>
            <div className="space-y-1.5">
              {q.options.map((opt, oIdx) => (
                <div key={oIdx} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={opt.est_correcte}
                    onChange={(e) => updateOption(qIdx, oIdx, { est_correcte: e.target.checked })}
                    aria-label={tr("admin.gamif.reponseCorrecte", { p0: oIdx + 1 })}
                    className="size-4 shrink-0"
                  />
                  <input
                    required
                    value={opt.texte}
                    onChange={(e) => updateOption(qIdx, oIdx, { texte: e.target.value })}
                    placeholder={`${tr("admin.gamif.answerN", { n: oIdx + 1 })}${opt.est_correcte ? ` ${tr("admin.gamif.correctSuffix")}` : ""}`}
                    aria-label={tr("admin.gamif.texteReponse", { p0: oIdx + 1 })}
                    className={`field flex-1 ${opt.est_correcte ? "!border-emerald-400" : ""}`}
                  />
                  {!verrouille && q.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => updateQuestion(qIdx, { options: q.options.filter((_, j) => j !== oIdx) })}
                      className="rounded p-1.5 text-soft hover:bg-rose-50 hover:text-rose-600"
                      title={tr("admin.gamif.retirerReponse")}
                      aria-label={tr("admin.gamif.retirerReponse2", { p0: oIdx + 1 })}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {!verrouille && (
              <button
                type="button"
                onClick={() => updateQuestion(qIdx, { options: [...q.options, newOption()] })}
                className="flex items-center gap-1 text-xs font-semibold text-accent-dark hover:underline"
              >
                <Plus size={13} /> {tr("admin.gamif.ajouterReponse")}
              </button>
            )}
          </fieldset>
        ))}
      </div>

      <InlineMessage>{error}</InlineMessage>
      <FormActions pending={createMut.isPending || updateMut.isPending} submitLabel={quiz ? tr("admin.gamif.enregistrer") : tr("admin.gamif.creerQuiz2")} onCancel={onDone} />
    </form>
  );
}

// ============================================================
// FORMULAIRE CHALLENGE
// ============================================================
function ChallengeForm({ challenge, sites, badges, onDone }: { challenge?: ApiChallenge; sites: SiteOption[]; badges: ApiBadge[]; onDone: () => void }) {
  const createMut = useCreateChallenge();
  const updateMut = useUpdateChallenge();
  const [form, setForm] = useState({
    titre: challenge?.titre ?? "",
    description: challenge?.description ?? "",
    regles: challenge?.regles ?? "",
    date_debut: toLocalInput(challenge?.date_debut ?? new Date().toISOString()),
    date_fin: toLocalInput(challenge?.date_fin),
    recompense_badge: challenge?.recompense_badge ?? "",
    site_cible: challenge?.site_cible ?? "",
    statut: challenge?.statut ?? ("brouillon" as StatutContenu),
  });
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titre.trim()) return setError(tr("admin.gamif.titreEstObligatoire"));
    if (form.date_fin && form.date_debut && form.date_fin <= form.date_debut) return setError(tr("admin.gamif.dateFinDoitSuivre"));
    setError("");
    const payload = {
      ...form,
      titre: form.titre.trim(),
      date_debut: fromLocalInput(form.date_debut) ?? new Date().toISOString(),
      date_fin: fromLocalInput(form.date_fin),
      recompense_badge: form.recompense_badge || null,
      site_cible: form.site_cible || null,
    };
    try {
      if (challenge) await updateMut.mutateAsync({ id: challenge.id_contenu, ...payload });
      else await createMut.mutateAsync(payload);
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className={labelCls} htmlFor="chal-titre">{tr("admin.gamif.titre")}</label>
        <input id="chal-titre" required value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} className="field" placeholder={tr("admin.gamif.exMeilleurPlanSequence")} />
      </div>
      <div>
        <label className={labelCls} htmlFor="chal-desc">{tr("admin.gamif.description")}</label>
        <textarea id="chal-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field" />
      </div>
      <div>
        <label className={labelCls} htmlFor="chal-regles">{tr("admin.gamif.regles")}</label>
        <textarea id="chal-regles" rows={2} value={form.regles} onChange={(e) => setForm({ ...form, regles: e.target.value })} className="field" placeholder={tr("admin.gamif.plan30SecondesMax")} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="chal-debut">{tr("admin.gamif.debut")}</label>
          <input id="chal-debut" type="datetime-local" value={form.date_debut} onChange={(e) => setForm({ ...form, date_debut: e.target.value })} className="field" />
        </div>
        <div>
          <label className={labelCls} htmlFor="chal-fin">{tr("admin.gamif.fin")}</label>
          <input id="chal-fin" type="datetime-local" value={form.date_fin} onChange={(e) => setForm({ ...form, date_fin: e.target.value })} className="field" />
        </div>
      </div>
      <div>
        <label className={labelCls} htmlFor="chal-badge">{tr("admin.gamif.badgeRecompense")}</label>
        <select id="chal-badge" value={form.recompense_badge} onChange={(e) => setForm({ ...form, recompense_badge: e.target.value })} className="field">
          <option value="">{tr("admin.gamif.aucun")}</option>
          {badges.map((b) => (
            <option key={b.id_badge} value={b.id_badge}>{b.nom}</option>
          ))}
        </select>
      </div>
      <SiteStatutFields
        sites={sites}
        siteCible={form.site_cible}
        statut={form.statut}
        onSite={(v) => setForm({ ...form, site_cible: v })}
        onStatut={(v) => setForm({ ...form, statut: v })}
      />
      <InlineMessage>{error}</InlineMessage>
      <FormActions pending={createMut.isPending || updateMut.isPending} submitLabel={challenge ? tr("admin.gamif.enregistrer") : tr("admin.gamif.creerChallenge2")} onCancel={onDone} />
    </form>
  );
}

// ============================================================
// FORMULAIRE SONDAGE : options en nombre libre
// ============================================================
function SondageForm({ sondage, sites, onDone }: { sondage?: ApiSondage; sites: SiteOption[]; onDone: () => void }) {
  const createMut = useCreateSondage();
  const updateMut = useUpdateSondage();
  const verrouille = (sondage?.total_votes ?? 0) > 0;
  const [form, setForm] = useState({
    titre: sondage?.titre ?? "",
    description: sondage?.description ?? "",
    allow_multiple: sondage?.allow_multiple ?? false,
    est_anonyme: sondage?.est_anonyme ?? false,
    date_debut: toLocalInput(sondage?.date_debut ?? new Date().toISOString()),
    date_fin: toLocalInput(sondage?.date_fin),
    site_cible: sondage?.site_cible ?? "",
    statut: sondage?.statut ?? ("brouillon" as StatutContenu),
  });
  const [options, setOptions] = useState<string[]>(sondage?.options?.length ? sondage.options.map((o) => o.texte) : ["", ""]);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titre.trim()) return setError(tr("admin.gamif.questionSondageEstObligatoire"));
    if (!verrouille && (options.length < 2 || options.some((o) => !o.trim()))) return setError(tr("admin.gamif.renseignezMoins2Options"));
    if (form.date_fin && form.date_debut && form.date_fin <= form.date_debut) return setError(tr("admin.gamif.dateClotureDoitSuivre"));
    setError("");
    const payload = {
      ...form,
      titre: form.titre.trim(),
      date_debut: fromLocalInput(form.date_debut) ?? new Date().toISOString(),
      date_fin: fromLocalInput(form.date_fin),
      site_cible: form.site_cible || null,
      ...(verrouille ? {} : { options: options.map((texte, i) => ({ texte: texte.trim(), ordre: i + 1 })) }),
    };
    try {
      if (sondage) await updateMut.mutateAsync({ id: sondage.id_contenu, ...payload });
      else await createMut.mutateAsync(payload);
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className={labelCls} htmlFor="sond-titre">{tr("admin.gamif.question2")}</label>
        <input id="sond-titre" required value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} className="field" placeholder={tr("admin.gamif.exQuelEquipementTester")} />
      </div>
      <div>
        <label className={labelCls} htmlFor="sond-desc">{tr("admin.gamif.description")}</label>
        <textarea id="sond-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field" />
      </div>

      <div className="space-y-1.5 rounded border border-line bg-paper/50 p-3">
        <p className="text-[13px] font-semibold text-ink">{tr("admin.gamif.options")}{options.length})</p>
        {verrouille && <InlineMessage tone="info">{tr("admin.gamif.votesOntDejaEte")}</InlineMessage>}
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              required
              disabled={verrouille}
              value={opt}
              onChange={(e) => setOptions((prev) => prev.map((o, j) => (j === i ? e.target.value : o)))}
              placeholder={tr("admin.gamif.option", { p0: i + 1 })}
              aria-label={tr("admin.gamif.option", { p0: i + 1 })}
              className="field flex-1"
            />
            {!verrouille && options.length > 2 && (
              <button
                type="button"
                onClick={() => setOptions((prev) => prev.filter((_, j) => j !== i))}
                className="rounded p-1.5 text-soft hover:bg-rose-50 hover:text-rose-600"
                aria-label={tr("admin.gamif.retirerOption", { p0: i + 1 })}
              >
                <X size={14} />
              </button>
            )}
          </div>
        ))}
        {!verrouille && (
          <button type="button" onClick={() => setOptions((prev) => [...prev, ""])} className="flex items-center gap-1 text-xs font-semibold text-accent-dark hover:underline">
            <Plus size={13} /> {tr("admin.gamif.ajouterOption")}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={form.allow_multiple} onChange={(e) => setForm({ ...form, allow_multiple: e.target.checked })} />
          {tr("admin.gamif.choixMultiples")}
        </label>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={form.est_anonyme} onChange={(e) => setForm({ ...form, est_anonyme: e.target.checked })} />
          {tr("admin.gamif.votesAnonymes")}
        </label>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="sond-debut">{tr("admin.gamif.ouverture")}</label>
          <input id="sond-debut" type="datetime-local" value={form.date_debut} onChange={(e) => setForm({ ...form, date_debut: e.target.value })} className="field" />
        </div>
        <div>
          <label className={labelCls} htmlFor="sond-fin">{tr("admin.gamif.cloture2")}</label>
          <input id="sond-fin" type="datetime-local" value={form.date_fin} onChange={(e) => setForm({ ...form, date_fin: e.target.value })} className="field" />
        </div>
      </div>
      <SiteStatutFields
        sites={sites}
        siteCible={form.site_cible}
        statut={form.statut}
        onSite={(v) => setForm({ ...form, site_cible: v })}
        onStatut={(v) => setForm({ ...form, statut: v })}
      />
      <InlineMessage>{error}</InlineMessage>
      <FormActions pending={createMut.isPending || updateMut.isPending} submitLabel={sondage ? tr("admin.gamif.enregistrer") : tr("admin.gamif.creerSondage")} onCancel={onDone} />
    </form>
  );
}

// ============================================================
// FORMULAIRE « QUI EST-CE ? »
// ============================================================
function JeuForm({ jeu, sites, onDone }: { jeu?: ApiJeuAnnuaire; sites: SiteOption[]; onDone: () => void }) {
  const createMut = useCreateJeuAnnuaire();
  const updateMut = useUpdateJeuAnnuaire();
  const { data: users = [] } = useDirectory();
  const [form, setForm] = useState({
    titre: jeu?.titre ?? "",
    description: jeu?.description ?? "",
    indice_1: jeu?.indice_1 ?? "",
    indice_2: jeu?.indice_2 ?? "",
    indice_3: jeu?.indice_3 ?? "",
    reponse_correcte: jeu?.reponse_correcte ?? "",
    site_cible: jeu?.site_cible ?? "",
    statut: jeu?.statut ?? ("brouillon" as StatutContenu),
  });
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titre.trim() || !form.indice_1.trim()) return setError(tr("admin.gamif.titrePremierIndiceSont"));
    if (!form.reponse_correcte) return setError(tr("admin.gamif.choisissezCollaborateurDeviner"));
    setError("");
    const payload = { ...form, titre: form.titre.trim(), site_cible: form.site_cible || null };
    try {
      if (jeu) await updateMut.mutateAsync({ id: jeu.id_contenu, ...payload });
      else await createMut.mutateAsync(payload);
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className={labelCls} htmlFor="jeu-titre">{tr("admin.gamif.titre")}</label>
        <input id="jeu-titre" required value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} className="field" placeholder={tr("admin.gamif.exQuiSeCache")} />
      </div>
      <div>
        <label className={labelCls} htmlFor="jeu-desc">{tr("admin.gamif.description")}</label>
        <textarea id="jeu-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field" />
      </div>
      {(["indice_1", "indice_2", "indice_3"] as const).map((key, i) => (
        <div key={key}>
          <label className={labelCls} htmlFor={`jeu-${key}`}>{tr("admin.gamif.indice")} {i + 1}{i === 0 ? " *" : ""}</label>
          <input id={`jeu-${key}`} required={i === 0} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="field" />
        </div>
      ))}
      <div>
        <label className={labelCls} htmlFor="jeu-reponse">{tr("admin.gamif.collaborateurDeviner")}</label>
        <select id="jeu-reponse" required value={form.reponse_correcte} onChange={(e) => setForm({ ...form, reponse_correcte: e.target.value })} className="field">
          <option value="">{tr("admin.gamif.choisirCollaborateur")}</option>
          {users.map((u) => (
            <option key={u.id_utilisateur} value={u.id_utilisateur}>{u.prenom} {u.nom}{u.fonction ? ` · ${u.fonction}` : ""}</option>
          ))}
        </select>
      </div>
      <SiteStatutFields
        sites={sites}
        siteCible={form.site_cible}
        statut={form.statut}
        onSite={(v) => setForm({ ...form, site_cible: v })}
        onStatut={(v) => setForm({ ...form, statut: v })}
      />
      <InlineMessage>{error}</InlineMessage>
      <FormActions pending={createMut.isPending || updateMut.isPending} submitLabel={jeu ? tr("admin.gamif.enregistrer") : tr("admin.gamif.creerJeu")} onCancel={onDone} />
    </form>
  );
}

// ============================================================
// FORMULAIRE BADGE
// ============================================================
function BadgeForm({ badge, onDone }: { badge?: ApiBadge; onDone: () => void }) {
  const createMut = useCreateBadge();
  const updateMut = useUpdateBadge();
  const [form, setForm] = useState({
    nom: badge?.nom ?? "",
    description: badge?.description ?? "",
    icone: badge?.icone || "Award",
    couleur: badge?.couleur || "#f59e0b",
    points_xp: badge?.points_xp ?? 10,
    est_actif: badge?.est_actif ?? true,
  });
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nom.trim()) return setError(tr("admin.gamif.nomEstObligatoire"));
    if (!/^#[0-9a-fA-F]{6}$/.test(form.couleur)) return setError(tr("admin.gamif.couleurDoitEtreFormat"));
    setError("");
    try {
      if (badge) await updateMut.mutateAsync({ id: badge.id_badge, ...form });
      else await createMut.mutateAsync(form);
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className={labelCls} htmlFor="badge-nom">{tr("admin.gamif.nom")}</label>
        <input id="badge-nom" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} className="field" placeholder={tr("admin.gamif.exExpertTerrain")} />
      </div>
      <div>
        <label className={labelCls} htmlFor="badge-desc">{tr("admin.gamif.criteresObtention")}</label>
        <textarea id="badge-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls} htmlFor="badge-xp">{tr("admin.gamif.seuilXp")}</label>
          <input id="badge-xp" type="number" min={0} value={form.points_xp} onChange={(e) => setForm({ ...form, points_xp: Number(e.target.value) })} className="field" />
        </div>
        <div>
          <label className={labelCls} htmlFor="badge-icone">{tr("admin.gamif.icone")}</label>
          <select id="badge-icone" value={form.icone} onChange={(e) => setForm({ ...form, icone: e.target.value })} className="field">
            {BADGE_ICONS.map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className={labelCls} htmlFor="badge-couleur">{tr("admin.gamif.couleur")}</label>
        <div className="flex items-center gap-2">
          <input type="color" value={form.couleur} onChange={(e) => setForm({ ...form, couleur: e.target.value })} className="h-9 w-9 cursor-pointer rounded border p-0" aria-label={tr("admin.gamif.choisirCouleur")} />
          <input id="badge-couleur" value={form.couleur} onChange={(e) => setForm({ ...form, couleur: e.target.value })} className="field flex-1 font-mono" />
          <span className="grid size-9 place-items-center rounded-full" style={{ backgroundColor: `${form.couleur}20`, color: form.couleur }}>
            {getBadgeIcon(form.icone, 18)}
          </span>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={form.est_actif} onChange={(e) => setForm({ ...form, est_actif: e.target.checked })} />
        {tr("admin.gamif.badgeActifVisibleCollaborateurs")}
      </label>
      <InlineMessage>{error}</InlineMessage>
      <FormActions pending={createMut.isPending || updateMut.isPending} submitLabel={badge ? tr("admin.gamif.enregistrer") : tr("admin.gamif.creerBadge2")} onCancel={onDone} />
    </form>
  );
}

// ============================================================
// REJET D'UNE PROPOSITION (avec commentaire)
// ============================================================
function RejetForm({ proposition, onDone }: { proposition: ApiPropositionContenu; onDone: () => void }) {
  const moderateMut = useModerateProposition();
  const [commentaire, setCommentaire] = useState("");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await moderateMut.mutateAsync({ id: proposition.id_contenu, statut: "rejete", commentaire: commentaire.trim() });
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-sm text-ink">« {proposition.titre} »</p>
      <div>
        <label className={labelCls} htmlFor="rejet-commentaire">{tr("admin.gamif.commentaireAuteur")}</label>
        <textarea id="rejet-commentaire" rows={3} value={commentaire} onChange={(e) => setCommentaire(e.target.value)} className="field" placeholder={tr("admin.gamif.expliquezQuiManqueOu")} />
      </div>
      <InlineMessage>{error}</InlineMessage>
      <FormActions pending={moderateMut.isPending} submitLabel={tr("admin.gamif.rejeter")} onCancel={onDone} />
    </form>
  );
}
