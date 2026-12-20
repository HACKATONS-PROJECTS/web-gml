"use client";
import { tr } from "@/lib/i18n-core";
import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  Trophy,
  CheckCircle2,
  Flame,
  Users,
  Clock,
  Star,
  Send,
  Check,
  Heart,
  HelpCircle,
  BarChart3,
  Plus,
  ThumbsUp,
  Lightbulb,
  MapPin,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/admin/Modal";
import { InlineMessage, TabBar, formatDate, getBadgeIcon, labelCls, type TabItem } from "@/components/animation/shared";
import { getErrorMessage } from "@/lib/api/client";
import {
  useBadges,
  useMyProfilGamif,
  useLeaderboard,
  useQuizList,
  useSubmitQuiz,
  useChallenges,
  useSubmitChallengeEntry,
  useVoteChallengeSubmission,
  useSondages,
  useVoteSondage,
  useVictoires,
  useLikeVictoire,
  useCreateVictoire,
  useCreateProposition,
  useJeuxAnnuaire,
  useParticipateJeuAnnuaire,
  useDirectory,
  useMe,
} from "@/lib/queries";
import { useTranslation } from "@/lib/i18n";
import { canAny } from "@/lib/permissions";
import {
  TYPE_PROPOSITION_LABELS,
  type ApiBadge,
  type ApiQuiz,
  type ApiQuizAttempt,
  type ApiChallenge,
  type ApiJeuAnnuaire,
  type TypePropositionContenu,
} from "@/lib/api/gamification";

type PlayerTab = "quiz" | "challenges" | "sondages" | "victoires" | "jeux" | "badges" | "leaderboard";

/** Espace joueur : l'API ne renvoie ici que les contenus publiés de mes sites (brouillons et contenus en attente restent dans l'administration). */
export default function AnimationPage() {
  const [activeTab, setActiveTab] = useState<PlayerTab>("quiz");
  const { t } = useTranslation();
  const { data: me } = useMe();
  const { data: profil, isLoading: loadingProfil } = useMyProfilGamif();
  const { data: badges = [], isLoading: loadingBadges } = useBadges();
  const { data: leaderboard = [] } = useLeaderboard();
  const { data: quizList = [], isLoading: loadingQuiz } = useQuizList();
  const { data: challenges = [], isLoading: loadingChallenges } = useChallenges();
  const { data: sondages = [], isLoading: loadingSondages } = useSondages();
  const { data: victoires = [], isLoading: loadingVictoires } = useVictoires();
  const { data: jeux = [], isLoading: loadingJeux } = useJeuxAnnuaire();

  const voteChallengeMut = useVoteChallengeSubmission();
  const voteSondageMut = useVoteSondage();
  const likeVictoireMut = useLikeVictoire();
  const participateJeuMut = useParticipateJeuAnnuaire();

  const canAdmin = canAny(me, ["gamification.manage", "gamification.moderate"]);

  const myXp = profil?.points_xp ?? 0;
  const myNiveau = profil?.niveau ?? 1;
  const myBadgeIds = new Set((profil?.badges ?? []).map((b) => b.id_badge));
  const isBadgeUnlocked = (badge: ApiBadge) => myBadgeIds.has(badge.id_badge) || badge.points_xp <= myXp;
  const unlockedCount = badges.filter(isBadgeUnlocked).length;

  // Modals
  const [activeQuiz, setActiveQuiz] = useState<ApiQuiz | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<ApiChallenge | null>(null);
  const [victoireOpen, setVictoireOpen] = useState(false);
  const [propositionOpen, setPropositionOpen] = useState(false);

  // Messages en ligne (remplacent les alert())
  const [flash, setFlash] = useState("");
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});
  const setCardError = (id: string, msg: string) => setCardErrors((prev) => ({ ...prev, [id]: msg }));
  const runOnCard = async (id: string, action: () => Promise<unknown>) => {
    setCardError(id, "");
    try {
      await action();
    } catch (err) {
      setCardError(id, getErrorMessage(err));
    }
  };

  // Sondages
  const [selectedOptionsBySondage, setSelectedOptionsBySondage] = useState<Record<string, string[]>>({});
  const handleToggleSondageOption = (sondageId: string, optionId: string, allowMultiple: boolean) => {
    setSelectedOptionsBySondage((prev) => {
      const current = prev[sondageId] || [];
      if (!allowMultiple) return { ...prev, [sondageId]: [optionId] };
      return { ...prev, [sondageId]: current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId] };
    });
  };
  const handleVoteSondage = (sondageId: string) => {
    const options = selectedOptionsBySondage[sondageId] || [];
    if (options.length === 0) return setCardError(sondageId, tr("animation.page.errOption"));
    runOnCard(sondageId, () => voteSondageMut.mutateAsync({ id: sondageId, options }));
  };

  // Jeu « Qui est-ce ? »
  const [jeuAnswers, setJeuAnswers] = useState<Record<string, string>>({});
  const [jeuXp, setJeuXp] = useState<Record<string, number>>({});
  const handleParticipateJeu = (jeuId: string) => {
    const selectedUserId = jeuAnswers[jeuId];
    if (!selectedUserId) return setCardError(jeuId, tr("animation.page.errPerson"));
    runOnCard(jeuId, async () => {
      const res = await participateJeuMut.mutateAsync({ id: jeuId, reponse_proposee: selectedUserId });
      setJeuXp((prev) => ({ ...prev, [jeuId]: res.xp_gagnes }));
    });
  };

  const tabs: TabItem<PlayerTab>[] = [
    { id: "quiz", label: "Quiz", icon: <HelpCircle size={16} />, count: quizList.length },
    { id: "challenges", label: tr("animation.page.tabChallenges"), icon: <Flame size={16} />, count: challenges.length },
    { id: "sondages", label: tr("animation.page.tabPolls"), icon: <BarChart3 size={16} />, count: sondages.length },
    { id: "victoires", label: tr("animation.page.tabWins"), icon: <Star size={16} />, count: victoires.length },
    { id: "jeux", label: tr("animation.page.tabGuess"), icon: <Users size={16} />, count: jeux.length },
    { id: "badges", label: "Badges", icon: <Award size={16} />, count: badges.length },
    { id: "leaderboard", label: tr("animation.page.tabLeaderboard"), icon: <Trophy size={16} /> },
  ];

  const emptyCard = (text: string) => <div className="card py-12 text-center text-sm text-soft">{text}</div>;

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        kicker={t("animation.kicker", "Vie d'équipe")}
        title={t("animation.title", "Animation & Gamification")}
        description={t("animation.description", "Quiz, challenges, sondages et succès collectifs Dokoti.")}
      >
        <button onClick={() => setPropositionOpen(true)} className="btn-ghost !w-auto text-xs">
          <Lightbulb size={14} /> {tr("animation.page.propose")}
        </button>
        {canAdmin && (
          <Link href="/admin/animation" className="btn-ghost !w-auto text-xs">
            {t("nav.administration", "Administration")}
          </Link>
        )}
      </PageHeader>

      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {flash && <InlineMessage tone="success">{flash}</InlineMessage>}

        {/* Indicateurs du collaborateur */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="card !p-4">
            <p className="text-xs uppercase tracking-wider text-soft">{tr("animation.page.myPoints")}</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">{loadingProfil ? "…" : `${myXp} XP`}</p>
            <p className="mt-1 text-xs text-soft">{tr("animation.page.level", { n: myNiveau })}</p>
          </div>
          <div className="card !p-4">
            <p className="text-xs uppercase tracking-wider text-soft">{tr("animation.page.nextLevel")}</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">{loadingProfil ? "…" : `${Math.max(0, myNiveau * 100 - myXp)} XP`}</p>
            <p className="mt-1 text-xs text-soft">{tr("animation.page.beforeLevel", { n: myNiveau + 1 })}</p>
          </div>
          <div className="card !p-4">
            <p className="text-xs uppercase tracking-wider text-soft">{tr("animation.page.badgesUnlocked")}</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">{loadingBadges ? "…" : `${unlockedCount} / ${badges.length}`}</p>
            <p className="mt-1 text-xs text-soft">{tr("animation.page.internalAwards")}</p>
          </div>
          <div className="card !p-4">
            <p className="text-xs uppercase tracking-wider text-soft">{tr("animation.page.openActivities")}</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">{quizList.length + challenges.length + sondages.length + jeux.length}</p>
            <p className="mt-1 text-xs text-soft">{tr("animation.page.openActivitiesHint")}</p>
          </div>
        </div>

        <TabBar tabs={tabs} active={activeTab} onChange={setActiveTab} />

        {/* QUIZ */}
        {activeTab === "quiz" &&
          (loadingQuiz ? (
            emptyCard(tr("animation.page.loadingQuiz"))
          ) : quizList.length === 0 ? (
            emptyCard(tr("animation.page.noQuiz"))
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {quizList.map((quiz) => {
                const restantes = quiz.nombre_tentatives_autorisees - quiz.mes_tentatives;
                return (
                  <div key={quiz.id_contenu} className="card !p-5 flex flex-col justify-between">
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="tag bg-amber-50 text-amber-800">+{quiz.score_max_possible * 10} XP max</span>
                        <span className="flex items-center gap-1 text-xs text-soft"><Clock size={13} /> {quiz.duree_minutes} min</span>
                      </div>
                      <h3 className="mb-1 font-display text-base font-semibold text-ink">{quiz.titre}</h3>
                      {quiz.description && <p className="line-clamp-3 text-sm leading-relaxed text-soft">{quiz.description}</p>}
                      <p className="mt-3 text-xs text-soft">
                        {quiz.nombre_questions} question{quiz.nombre_questions > 1 ? "s" : ""}
                        {quiz.site_cible_nom && <> · <MapPin size={12} className="inline" /> {quiz.site_cible_nom}</>}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-3">
                      <span className="text-xs text-soft">
                        {restantes > 0 ? tr(restantes > 1 ? "animation.page.attemptsMany" : "animation.page.attemptsOne", { count: restantes }) : tr("animation.page.alreadyPlayed")}
                      </span>
                      <button onClick={() => setActiveQuiz(quiz)} disabled={restantes <= 0} className="btn text-xs">
                        <HelpCircle size={14} /> {restantes > 0 ? tr("animation.page.participate") : tr("animation.page.done")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

        {/* CHALLENGES */}
        {activeTab === "challenges" &&
          (loadingChallenges ? (
            emptyCard(tr("animation.page.loadingChallenges"))
          ) : challenges.length === 0 ? (
            emptyCard(tr("animation.page.noChallenges"))
          ) : (
            <div className="space-y-6">
              {challenges.map((chal) => (
                <div key={chal.id_contenu} className="card !p-6 space-y-5">
                  <div className="flex flex-col gap-4 border-b border-line pb-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-soft">
                        {chal.est_termine ? <span className="tag bg-stone-100 text-stone-700">{tr("animation.page.closed")}</span> : <span className="tag bg-purple-50 text-purple-800">{tr("labels.missionStatus.en_cours")}</span>}
                        {chal.date_fin && <span className="flex items-center gap-1"><Clock size={13} /> {tr("animation.page.endsOn", { date: formatDate(chal.date_fin) })}</span>}
                        {chal.recompense_badge_nom && <span className="flex items-center gap-1"><Award size={13} /> {tr("animation.page.badgeReward", { name: chal.recompense_badge_nom })}</span>}
                        {chal.site_cible_nom && <span className="flex items-center gap-1"><MapPin size={13} /> {chal.site_cible_nom}</span>}
                      </div>
                      <h3 className="font-display text-lg font-bold text-ink">{chal.titre}</h3>
                      {chal.description && <p className="mt-1 text-sm text-soft">{chal.description}</p>}
                      {chal.regles && (
                        <p className="mt-2 rounded border border-line bg-paper/70 p-2 text-xs text-ink">
                          <strong>{tr("animation.page.rules")}</strong> {chal.regles}
                        </p>
                      )}
                    </div>
                    {!chal.est_termine && (
                      <button onClick={() => setActiveChallenge(chal)} disabled={chal.a_participe} className="btn shrink-0 text-xs">
                        {chal.a_participe ? <><Check size={14} /> {tr("animation.page.entrySent")}</> : <><Plus size={14} /> {tr("animation.page.participate")}</>}
                      </button>
                    )}
                  </div>

                  <InlineMessage>{cardErrors[chal.id_contenu]}</InlineMessage>

                  <div>
                    <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-soft">
                      {tr("animation.page.entries", { count: chal.soumissions?.length || 0 })}
                    </h4>
                    {!chal.soumissions?.length ? (
                      <p className="py-2 text-xs italic text-soft">{tr("animation.page.noEntries")}</p>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                        {chal.soumissions.map((sub) => (
                          <div key={sub.id_submission} className="flex flex-col justify-between rounded border border-line bg-surface/50 p-4">
                            <div>
                              <div className="mb-2 flex items-center justify-between">
                                <span className="text-xs font-semibold text-ink">{sub.participant_nom}</span>
                                <span className="text-xs text-soft">{formatDate(sub.date_submission)}</span>
                              </div>
                              <p className="line-clamp-3 text-xs leading-relaxed text-soft">{sub.description}</p>
                              {sub.fichier_media && (
                                <a href={sub.fichier_media} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-accent-dark hover:underline">
                                  {tr("animation.page.seeMedia")}
                                </a>
                              )}
                            </div>
                            <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                              <span className="flex items-center gap-1 text-xs font-bold text-ink">
                                <Flame size={14} className="text-amber-500" /> {tr("animation.page.votes", { count: sub.nb_votes })}
                              </span>
                              <button
                                onClick={() => runOnCard(chal.id_contenu, () => voteChallengeMut.mutateAsync({ id: chal.id_contenu, submissionId: sub.id_submission }))}
                                disabled={sub.a_vote || chal.est_termine}
                                className={sub.a_vote ? "btn-ghost !w-auto !min-h-8 !px-2.5 text-xs" : "btn !min-h-8 !px-2.5 text-xs"}
                              >
                                <ThumbsUp size={12} /> {sub.a_vote ? tr("animation.page.voted") : tr("animation.page.vote")}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))}

        {/* SONDAGES */}
        {activeTab === "sondages" &&
          (loadingSondages ? (
            emptyCard(tr("animation.page.loadingPolls"))
          ) : sondages.length === 0 ? (
            emptyCard(tr("animation.page.noPolls"))
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {sondages.map((sond) => {
                const currentSelected = selectedOptionsBySondage[sond.id_contenu] || [];
                const resultats = sond.a_vote || sond.est_termine;
                return (
                  <div key={sond.id_contenu} className="card !p-5 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="tag bg-sky-50 text-sky-800">{sond.allow_multiple ? tr("animation.page.multiChoice") : tr("animation.page.singleChoice")}</span>
                          {sond.est_anonyme && <span className="tag bg-stone-100 text-stone-700">{tr("labels.anonymous")}</span>}
                          {sond.est_termine && <span className="tag bg-stone-100 text-stone-700">{tr("animation.page.closed")}</span>}
                        </div>
                        <span className="text-xs text-soft">{sond.total_votes} vote{sond.total_votes > 1 ? "s" : ""}</span>
                      </div>
                      <h3 className="mb-1 font-display text-base font-semibold text-ink">{sond.titre}</h3>
                      {sond.description && <p className="mb-2 text-xs text-soft">{sond.description}</p>}
                      {sond.date_fin && !sond.est_termine && <p className="text-xs text-soft">{tr("animation.page.closesOn", { date: formatDate(sond.date_fin) })}</p>}

                      <div className="mt-3 space-y-2">
                        {sond.options.map((opt) => {
                          const isSelected = currentSelected.includes(opt.id_option);
                          return (
                            <label
                              key={opt.id_option}
                              className={`block rounded border p-2.5 transition-all ${
                                resultats ? "border-line bg-paper/40" : isSelected ? "cursor-pointer border-sky-500 bg-sky-50/50 ring-1 ring-sky-400" : "cursor-pointer border-line hover:bg-paper/60"
                              }`}
                            >
                              <div className="mb-1 flex items-center justify-between text-xs">
                                <span className="flex items-center gap-2 font-medium text-ink">
                                  {!resultats && (
                                    <input
                                      type={sond.allow_multiple ? "checkbox" : "radio"}
                                      name={`sondage_${sond.id_contenu}`}
                                      checked={isSelected}
                                      onChange={() => handleToggleSondageOption(sond.id_contenu, opt.id_option, sond.allow_multiple)}
                                    />
                                  )}
                                  {opt.texte}
                                </span>
                                {resultats && <span className="font-bold text-soft">{opt.pourcentage}%</span>}
                              </div>
                              {resultats && (
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                                  <div className="h-full rounded-full bg-sky-600 transition-all duration-500" style={{ width: `${opt.pourcentage}%` }} />
                                </div>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <InlineMessage>{cardErrors[sond.id_contenu]}</InlineMessage>
                    <div className="flex items-center justify-between border-t border-line pt-3">
                      <span className="text-xs text-soft">
                        {sond.a_vote ? tr("animation.page.youVoted") : sond.est_termine ? tr("animation.page.pollClosed") : tr("animation.page.selectAnswer")}
                      </span>
                      {!resultats && (
                        <button onClick={() => handleVoteSondage(sond.id_contenu)} disabled={voteSondageMut.isPending} className="btn text-xs">
                          {tr("animation.page.vote")}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

        {/* MUR DES VICTOIRES */}
        {activeTab === "victoires" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-soft">{tr("animation.page.winsIntro")}</p>
              <button onClick={() => setVictoireOpen(true)} className="btn shrink-0 text-xs">
                <Plus size={14} /> {tr("animation.page.shareWin")}
              </button>
            </div>

            {loadingVictoires ? (
              emptyCard(tr("animation.page.loadingWins"))
            ) : victoires.length === 0 ? (
              emptyCard(tr("animation.page.noWins"))
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {victoires.map((vic) => (
                  <div key={vic.id_contenu} className="card !p-5 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="tag bg-emerald-50 text-emerald-700">{vic.client_nom || tr("animation.page.dokotiClient")}</span>
                        {vic.mission_reference && <span className="font-mono text-xs text-soft">{tr("animation.page.missionRef", { ref: vic.mission_reference })}</span>}
                      </div>
                      <h4 className="mt-2 font-display text-base font-semibold text-ink">{vic.titre}</h4>
                      {vic.temoignage && (
                        <blockquote className="mt-2 rounded-r border-l-2 border-amber-400 bg-amber-50/30 py-1 pl-3 text-xs italic text-ink">
                          « {vic.temoignage} »
                        </blockquote>
                      )}
                      {vic.description && <p className="mt-2 text-xs text-soft">{vic.description}</p>}
                    </div>
                    <InlineMessage>{cardErrors[vic.id_contenu]}</InlineMessage>
                    <div className="flex items-center justify-between border-t border-line pt-3">
                      <span className="text-xs text-soft">{tr("animation.page.sharedBy", { name: vic.auteur_nom || tr("animation.page.dokotiTeam") })}</span>
                      <button
                        onClick={() => runOnCard(vic.id_contenu, () => likeVictoireMut.mutateAsync(vic.id_contenu))}
                        aria-pressed={vic.a_like}
                        className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                          vic.a_like ? "bg-rose-50 font-bold text-rose-600" : "bg-paper text-soft hover:text-ink"
                        }`}
                      >
                        <Heart size={14} className={vic.a_like ? "fill-rose-500 text-rose-500" : ""} />
                        <span>{vic.nb_likes}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* QUI EST-CE ? */}
        {activeTab === "jeux" &&
          (loadingJeux ? (
            emptyCard(tr("animation.page.loadingGames"))
          ) : jeux.length === 0 ? (
            emptyCard(tr("animation.page.noGames"))
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {jeux.map((j) => (
                <JeuCard
                  key={j.id_contenu}
                  jeu={j}
                  meId={me?.id_utilisateur}
                  answer={jeuAnswers[j.id_contenu] || ""}
                  onAnswer={(v) => setJeuAnswers((prev) => ({ ...prev, [j.id_contenu]: v }))}
                  onSubmit={() => handleParticipateJeu(j.id_contenu)}
                  pending={participateJeuMut.isPending}
                  xp={jeuXp[j.id_contenu]}
                  error={cardErrors[j.id_contenu]}
                />
              ))}
            </div>
          ))}

        {/* BADGES */}
        {activeTab === "badges" &&
          (loadingBadges ? (
            emptyCard(tr("animation.page.loadingBadges"))
          ) : badges.length === 0 ? (
            emptyCard(tr("animation.page.noBadges"))
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
              {badges.map((badge) => {
                const unlocked = isBadgeUnlocked(badge);
                return (
                  <div key={badge.id_badge} className={`card !p-4 flex flex-col items-center text-center ${unlocked ? "ring-1 ring-emerald-200/60" : "border-dashed opacity-60"}`}>
                    <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: `${badge.couleur}20`, color: badge.couleur }}>
                      {getBadgeIcon(badge.icone, 28)}
                    </div>
                    <h4 className="font-display text-sm font-semibold text-ink">{badge.nom}</h4>
                    <p className="mt-1 line-clamp-2 text-xs leading-snug text-soft">{badge.description}</p>
                    <div className="mt-3 flex w-full items-center justify-between border-t border-line pt-2 text-xs">
                      <span className="text-soft">{tr("animation.page.threshold")}</span>
                      <span className="font-medium text-ink">{badge.points_xp} XP</span>
                    </div>
                    <span className={`mt-2 flex w-full items-center justify-center gap-1 rounded py-1 text-xs font-semibold ${unlocked ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-soft"}`}>
                      {unlocked ? <><Check size={13} /> {tr("animation.page.earned")}</> : tr("animation.page.locked")}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}

        {/* CLASSEMENT */}
        {activeTab === "leaderboard" && (
          <div className="card overflow-hidden !p-0">
            <div className="flex items-center justify-between border-b border-line p-4">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-ink"><Trophy size={16} /> {tr("animation.page.tabLeaderboard")}</h3>
              <span className="text-xs text-soft">{tr("animation.page.updatedByActivity")}</span>
            </div>
            {leaderboard.length === 0 ? (
              <p className="p-6 text-center text-sm text-soft">{tr("animation.page.noPoints")}</p>
            ) : (
              <div className="divide-y divide-line">
                {leaderboard.map((user, idx) => {
                  const isCurrent = me && user.id_utilisateur === me.id_utilisateur;
                  return (
                    <div key={user.id_utilisateur || idx} className={`flex items-center justify-between p-3.5 ${isCurrent ? "bg-amber-50/40" : "hover:bg-paper/30"}`}>
                      <div className="flex items-center gap-3">
                        <span className={`w-7 text-center font-display text-sm font-bold ${idx < 3 ? "text-accent-dark" : "text-soft"}`}>#{user.rang}</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-ink">
                          {user.nom?.split(" ").map((n) => n[0]).join("")}
                        </div>
                        <p className="flex items-center gap-2 text-sm font-medium text-ink">
                          {user.nom}
                          {isCurrent && <span className="tag bg-amber-100 text-amber-800">{tr("labels.you")}</span>}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-sm font-bold text-ink">{user.xp} XP</p>
                        <p className="text-xs text-soft">{tr("animation.page.level", { n: user.niveau })}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODALS */}
      <Modal open={!!activeQuiz} onClose={() => setActiveQuiz(null)} title={activeQuiz?.titre ?? "Quiz"} subtitle={activeQuiz?.est_hebdomadaire ? tr("animation.page.weeklyQuiz") : tr("animation.page.themeQuiz")} icon={<HelpCircle size={18} />}>
        {activeQuiz && <QuizPlayer quiz={activeQuiz} onClose={() => setActiveQuiz(null)} />}
      </Modal>

      <Modal open={!!activeChallenge} onClose={() => setActiveChallenge(null)} title={activeChallenge ? tr("animation.page.participateIn", { title: activeChallenge.titre }) : tr("animation.page.participate")} icon={<Flame size={18} />} size="sm">
        {activeChallenge && <ChallengeEntryForm challenge={activeChallenge} onClose={() => setActiveChallenge(null)} />}
      </Modal>

      <Modal open={victoireOpen} onClose={() => setVictoireOpen(false)} title={tr("animation.page.shareWin")} subtitle={tr("animation.page.afterModeration")} icon={<Star size={18} />} size="sm">
        {victoireOpen && (
          <VictoireForm
            onClose={() => setVictoireOpen(false)}
            onDone={() => {
              setVictoireOpen(false);
              setFlash(tr("animation.page.winSent"));
            }}
          />
        )}
      </Modal>

      <Modal open={propositionOpen} onClose={() => setPropositionOpen(false)} title={tr("animation.page.propose")} subtitle={tr("animation.page.proposeHint")} icon={<Lightbulb size={18} />} size="sm">
        {propositionOpen && (
          <PropositionForm
            onClose={() => setPropositionOpen(false)}
            onDone={() => {
              setPropositionOpen(false);
              setFlash(tr("animation.page.proposalSent"));
            }}
          />
        )}
      </Modal>
    </div>
  );
}

// ============================================================
// QUIZ : répondre puis afficher la correction
// ============================================================
function QuizPlayer({ quiz, onClose }: { quiz: ApiQuiz; onClose: () => void }) {
  const submitMut = useSubmitQuiz();
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<ApiQuizAttempt | null>(null);
  const [error, setError] = useState("");
  const questions = quiz.questions || [];

  const toggle = (questionId: string, optionId: string, multiple: boolean) =>
    setSelections((prev) => {
      const current = prev[questionId] || [];
      if (!multiple) return { ...prev, [questionId]: [optionId] };
      return { ...prev, [questionId]: current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId] };
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = questions.findIndex((q) => !selections[q.id_question]?.length);
    if (missing >= 0) return setError(tr("animation.page.answerQuestion", { n: missing + 1 }));
    setError("");
    try {
      const res = await submitMut.mutateAsync({
        id: quiz.id_contenu,
        reponses: questions.map((q) => ({ question_id: q.id_question, option_ids: selections[q.id_question] || [] })),
      });
      setResult(res);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (result) {
    return (
      <div className="space-y-5">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 size={32} />
          </div>
          <h3 className="font-display text-lg font-bold text-ink">{tr("animation.page.quizDone")}</h3>
          <p className="text-sm text-soft">
            {tr("animation.page.score")} <strong className="text-ink">{result.score} / {result.score_max}</strong> ({result.pourcentage}%)
          </p>
          <p className="inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-bold text-amber-800">+{result.score * 10} XP</p>
        </div>
        {result.reponses && (
          <div className="space-y-3 border-t border-line pt-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-soft">{tr("animation.page.corrections")}</h4>
            {result.reponses.map((rep) => (
              <div key={rep.id_reponse} className={`space-y-1.5 rounded border p-3 text-xs ${rep.est_correcte ? "border-emerald-200 bg-emerald-50/50" : "border-rose-200 bg-rose-50/50"}`}>
                <p className="font-semibold text-ink">{rep.est_correcte ? "✅" : "❌"} {rep.question_texte}</p>
                <p className="text-soft">
                  {tr("animation.page.yourAnswer")} <span className="font-medium text-ink">{rep.options_selectionnees?.map((o) => o.texte).join(", ") || tr("animation.page.none")}</span>
                </p>
                {!rep.est_correcte && <p className="font-medium text-emerald-700">{tr("animation.page.correctAnswer")} {rep.bonnes_reponses.map((o) => o.texte).join(", ")}</p>}
                {rep.explication && <p className="text-soft">{rep.explication}</p>}
              </div>
            ))}
          </div>
        )}
        <div className="flex justify-end border-t border-line pt-4">
          <button onClick={onClose} className="btn-ghost !w-auto text-xs">{tr("common.close")}</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {questions.map((q, idx) => (
        <fieldset key={q.id_question} className="space-y-2 rounded border border-line bg-paper/50 p-3.5">
          <legend className="sr-only">{tr("animation.page.question", { n: idx + 1 })}</legend>
          <p className="text-sm font-semibold text-ink">
            {idx + 1}. {q.texte}
          </p>
          {q.choix_multiple && <p className="text-xs text-soft">{tr("animation.page.multipleAnswers")}</p>}
          <div className="space-y-1.5">
            {q.options?.map((opt) => {
              const checked = (selections[q.id_question] || []).includes(opt.id_option);
              return (
                <label
                  key={opt.id_option}
                  className={`flex cursor-pointer items-center gap-2 rounded border p-2 text-sm transition-colors ${
                    checked ? "border-sky-300 bg-sky-50/70 font-medium text-ink" : "border-transparent text-ink hover:bg-paper"
                  }`}
                >
                  <input
                    type={q.choix_multiple ? "checkbox" : "radio"}
                    name={`q_${q.id_question}`}
                    checked={checked}
                    onChange={() => toggle(q.id_question, opt.id_option, !!q.choix_multiple)}
                  />
                  <span>{opt.texte}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      <InlineMessage>{error}</InlineMessage>
      <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
        <button type="button" onClick={onClose} className="btn-ghost !w-auto text-xs">{tr("common.cancel")}</button>
        <button type="submit" disabled={submitMut.isPending} className="btn text-xs">
          <Send size={14} /> {submitMut.isPending ? tr("animation.page.scoring") : tr("animation.page.submitAnswers")}
        </button>
      </div>
    </form>
  );
}

// ============================================================
// CHALLENGE : envoyer sa participation
// ============================================================
function ChallengeEntryForm({ challenge, onClose }: { challenge: ApiChallenge; onClose: () => void }) {
  const submitMut = useSubmitChallengeEntry();
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("description", description);
    if (file) fd.append("fichier_media", file);
    try {
      await submitMut.mutateAsync({ id: challenge.id_contenu, formData: fd });
      setDone(true);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (done) {
    return (
      <div className="space-y-4 py-4 text-center">
        <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
        <p className="font-display text-base font-bold text-ink">{tr("animation.page.entrySaved")}</p>
        <p className="text-xs text-soft">{tr("animation.page.entryOpen")}</p>
        <button onClick={onClose} className="btn-ghost !w-auto text-xs">{tr("common.close")}</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className={labelCls} htmlFor="chal-entry-desc">{tr("animation.page.entryDesc")} *</label>
        <textarea id="chal-entry-desc" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="field" placeholder={tr("animation.page.entryDescPlaceholder")} />
      </div>
      <div>
        <label className={labelCls} htmlFor="chal-entry-file">{tr("animation.page.mediaFile")}</label>
        <input id="chal-entry-file" type="file" accept="image/*,video/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="field py-1.5" />
      </div>
      <InlineMessage>{error}</InlineMessage>
      <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
        <button type="button" onClick={onClose} className="btn-ghost !w-auto text-xs">{tr("common.cancel")}</button>
        <button type="submit" disabled={submitMut.isPending} className="btn text-xs">
          <Send size={14} /> {submitMut.isPending ? tr("animation.page.sending") : tr("common.send")}
        </button>
      </div>
    </form>
  );
}

// ============================================================
// MUR DES VICTOIRES : proposer un succès (modéré)
// ============================================================
function VictoireForm({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const createMut = useCreateVictoire();
  const [form, setForm] = useState({ titre: "", client_nom: "", temoignage: "", description: "" });
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titre.trim()) return setError(tr("animation.page.errTitle"));
    try {
      await createMut.mutateAsync({ ...form, titre: form.titre.trim() });
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className={labelCls} htmlFor="vic-titre">{tr("tasks.fieldTitle")} *</label>
        <input id="vic-titre" required value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} className="field" placeholder={tr("animation.page.winTitlePlaceholder")} />
      </div>
      <div>
        <label className={labelCls} htmlFor="vic-client">{tr("missions.panel.client")}</label>
        <input id="vic-client" value={form.client_nom} onChange={(e) => setForm({ ...form, client_nom: e.target.value })} className="field" />
      </div>
      <div>
        <label className={labelCls} htmlFor="vic-temoignage">{tr("animation.page.testimonial")}</label>
        <textarea id="vic-temoignage" rows={2} value={form.temoignage} onChange={(e) => setForm({ ...form, temoignage: e.target.value })} className="field" />
      </div>
      <div>
        <label className={labelCls} htmlFor="vic-desc">{tr("animation.page.context")}</label>
        <textarea id="vic-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field" placeholder={tr("animation.page.contextPlaceholder")} />
      </div>
      <InlineMessage>{error}</InlineMessage>
      <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
        <button type="button" onClick={onClose} className="btn-ghost !w-auto text-xs">{tr("common.cancel")}</button>
        <button type="submit" disabled={createMut.isPending} className="btn text-xs">
          <Send size={14} /> {createMut.isPending ? tr("animation.page.sending") : tr("animation.page.submit")}
        </button>
      </div>
    </form>
  );
}

// ============================================================
// PROPOSITION DE CONTENU (département de l'auteur ajouté par l'API)
// ============================================================
function PropositionForm({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const createMut = useCreateProposition();
  const [form, setForm] = useState<{ titre: string; description: string; type_contenu: TypePropositionContenu }>({
    titre: "",
    description: "",
    type_contenu: "idee_animation",
  });
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titre.trim()) return setError(tr("animation.page.errTitle"));
    try {
      await createMut.mutateAsync({ ...form, titre: form.titre.trim(), site_cible: null });
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className={labelCls} htmlFor="prop-type">{tr("animation.page.contentType")}</label>
        <select id="prop-type" value={form.type_contenu} onChange={(e) => setForm({ ...form, type_contenu: e.target.value as TypePropositionContenu })} className="field">
          {(Object.keys(TYPE_PROPOSITION_LABELS) as TypePropositionContenu[]).map((t) => (
            <option key={t} value={t}>{TYPE_PROPOSITION_LABELS[t]}</option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelCls} htmlFor="prop-titre">{tr("tasks.fieldTitle")} *</label>
        <input id="prop-titre" required value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} className="field" />
      </div>
      <div>
        <label className={labelCls} htmlFor="prop-desc">{tr("tasks.fieldDescription")}</label>
        <textarea id="prop-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field" />
      </div>
      <InlineMessage>{error}</InlineMessage>
      <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
        <button type="button" onClick={onClose} className="btn-ghost !w-auto text-xs">{tr("common.cancel")}</button>
        <button type="submit" disabled={createMut.isPending} className="btn text-xs">
          <Send size={14} /> {createMut.isPending ? tr("animation.page.sending") : tr("common.send")}
        </button>
      </div>
    </form>
  );
}

// ============================================================
// QUI EST-CE ? : une carte de jeu
// ============================================================
function JeuCard({
  jeu,
  meId,
  answer,
  onAnswer,
  onSubmit,
  pending,
  xp,
  error,
}: {
  jeu: ApiJeuAnnuaire;
  meId?: string;
  answer: string;
  onAnswer: (v: string) => void;
  onSubmit: () => void;
  pending: boolean;
  xp?: number;
  error?: string;
}) {
  const { data: users = [] } = useDirectory();
  const participation = jeu.ma_participation;

  return (
    <div className="card !p-5 space-y-4">
      <div>
        <span className="tag mb-2 bg-amber-50 text-amber-800">{tr("animation.page.xpReward")}</span>
        <h3 className="mb-1 font-display text-base font-semibold text-ink">{jeu.titre}</h3>
        {jeu.description && <p className="mb-3 text-xs text-soft">{jeu.description}</p>}
        <ol className="list-inside list-decimal space-y-1.5 rounded border border-line bg-paper/60 p-3 text-xs text-ink">
          <li>{jeu.indice_1}</li>
          {jeu.indice_2 && <li>{jeu.indice_2}</li>}
          {jeu.indice_3 && <li>{jeu.indice_3}</li>}
        </ol>
      </div>

      {participation ? (
        <InlineMessage tone={participation.est_correct ? "success" : "info"}>
          {participation.est_correct
            ? `${tr("animation.page.correctAnswer")} ${jeu.reponse_correcte_nom}${xp ? ` · +${xp} XP` : ""}.`
            : tr("animation.page.wrongGuess", { guess: participation.reponse_proposee_nom ?? "—", answer: jeu.reponse_correcte_nom })}
        </InlineMessage>
      ) : (
        <div className="space-y-2 border-t border-line pt-3">
          <label className="text-xs font-medium text-soft" htmlFor={`jeu-${jeu.id_contenu}`}>{tr("animation.page.whoMatches")}</label>
          <div className="flex items-center gap-2">
            <select id={`jeu-${jeu.id_contenu}`} value={answer} onChange={(e) => onAnswer(e.target.value)} className="field flex-1">
              <option value="">{tr("missions.team.choose")}</option>
              {users
                .filter((u) => u.id_utilisateur !== meId)
                .map((u) => (
                  <option key={u.id_utilisateur} value={u.id_utilisateur}>{u.prenom} {u.nom}</option>
                ))}
            </select>
            <button onClick={onSubmit} disabled={pending} className="btn shrink-0 text-xs">{tr("tasks.validate")}</button>
          </div>
          <InlineMessage>{error}</InlineMessage>
        </div>
      )}
    </div>
  );
}
