import { tr } from "@/lib/i18n-core";
import { api } from "./client";
import type { Paginated } from "./types";

/** « joueur » : contenus publiés de mes sites. « gestion » : tous les statuts (espace d'administration). */
export type GamifScope = "joueur" | "gestion";

export type StatutContenu = "brouillon" | "en_attente" | "valide" | "rejete";

export const STATUT_LABELS: Record<StatutContenu, string> = {
  get brouillon() { return tr("labels.contentStatus.brouillon"); },
  get en_attente() { return tr("labels.contentStatus.en_attente"); },
  get valide() { return tr("labels.contentStatus.valide"); },
  get rejete() { return tr("labels.contentStatus.rejete"); },
};

/** Champs communs à tous les contenus gamifiés (ContenuGamificationBase). */
export interface ApiContenuBase {
  id_contenu: string;
  titre: string;
  description: string;
  site_cible: string | null;
  site_cible_nom: string | null;
  statut: StatutContenu;
  cree_par: string | null;
  auteur_nom: string | null;
  date_creation: string;
}

// ============================================================
// 1. BADGES
// ============================================================
export interface ApiBadge {
  id_badge: string;
  nom: string;
  description: string;
  icone: string;
  couleur: string;
  points_xp: number;
  est_actif: boolean;
}

// ============================================================
// 2. PROFIL GAMIFICATION & LEADERBOARD
// ============================================================
export interface ApiProfilGamification {
  id_profil: string;
  utilisateur: string;
  nom_complet: string;
  email: string;
  points_xp: number;
  niveau: number;
  badges: ApiBadge[];
  date_derniere_activite?: string;
}

export interface ApiLeaderboardUser {
  rang: number;
  id_utilisateur: string;
  nom: string;
  xp: number;
  niveau: number;
}

// ============================================================
// 3. QUIZ "LE SAVIEZ-VOUS ?"
// ============================================================
export interface ApiQuizOption {
  id_option: string;
  texte: string;
  ordre: number;
  /** Présents uniquement en vue de gestion. */
  est_correcte?: boolean;
  points?: number;
}

export interface ApiQuizQuestion {
  id_question: string;
  texte: string;
  ordre: number;
  points_max: number;
  nombre_options?: number;
  /** Vue joueur : la question attend plusieurs réponses. */
  choix_multiple?: boolean;
  options: ApiQuizOption[];
  explication?: string;
}

export interface ApiQuiz extends ApiContenuBase {
  duree_minutes: number;
  est_hebdomadaire: boolean;
  nombre_tentatives_autorisees: number;
  mes_tentatives: number;
  nombre_questions: number;
  score_max_possible: number;
  questions: ApiQuizQuestion[];
  /** Vue de gestion uniquement. */
  nombre_tentatives?: number;
}

export interface QuizOptionInput {
  texte: string;
  est_correcte: boolean;
  points: number;
  ordre: number;
}

export interface QuizQuestionInput {
  texte: string;
  explication: string;
  points_max: number;
  ordre: number;
  options: QuizOptionInput[];
}

export interface QuizInput {
  titre: string;
  description: string;
  duree_minutes: number;
  est_hebdomadaire: boolean;
  nombre_tentatives_autorisees: number;
  site_cible: string | null;
  statut: StatutContenu;
  questions?: QuizQuestionInput[];
}

export interface ApiQuizReponseDetail {
  id_reponse: string;
  question: string;
  question_texte: string;
  explication?: string;
  options_selectionnees: { id: string; texte: string }[];
  bonnes_reponses: { id: string; texte: string; points: number }[];
  points_obtenus: number;
  est_correcte: boolean;
  date_reponse: string;
}

export interface ApiQuizAttempt {
  id_attempt: string;
  quiz: string;
  quiz_titre: string;
  utilisateur: string;
  utilisateur_nom: string;
  score: number;
  score_max: number;
  pourcentage: number;
  est_complete: boolean;
  date_debut: string;
  date_fin: string | null;
  reponses?: ApiQuizReponseDetail[];
}

export interface ApiQuizSubmission {
  reponses: {
    question_id: string;
    option_ids: string[];
  }[];
}

// ============================================================
// 4. CHALLENGE "MEILLEUR PLAN DU MOIS"
// ============================================================
export interface ApiChallengeSubmission {
  id_submission: string;
  challenge: string;
  participant: string;
  participant_nom: string;
  description: string;
  fichier_media: string | null;
  nb_votes: number;
  a_vote: boolean;
  date_submission: string;
}

export interface ApiChallenge extends ApiContenuBase {
  regles: string;
  date_debut: string;
  date_fin: string | null;
  recompense_badge: string | null;
  recompense_badge_nom: string | null;
  est_termine: boolean;
  soumissions: ApiChallengeSubmission[];
  a_participe: boolean;
}

export type ChallengeInput = Pick<ApiChallenge, "titre" | "description" | "regles" | "date_debut" | "date_fin" | "recompense_badge" | "site_cible" | "statut">;

// ============================================================
// 5. SONDAGES INTERNES
// ============================================================
export interface ApiOptionSondage {
  id_option: string;
  texte: string;
  ordre: number;
  nb_votes: number;
  pourcentage: number;
}

export interface ApiSondage extends ApiContenuBase {
  est_anonyme: boolean;
  allow_multiple: boolean;
  date_debut: string;
  date_fin: string | null;
  total_votes: number;
  est_termine: boolean;
  options: ApiOptionSondage[];
  a_vote: boolean;
}

export type SondageInput = Pick<ApiSondage, "titre" | "description" | "est_anonyme" | "allow_multiple" | "date_debut" | "date_fin" | "site_cible" | "statut"> & {
  options?: { texte: string; ordre: number }[];
};

// ============================================================
// 6. MUR DES VICTOIRES
// ============================================================
export interface ApiMurVictoire extends ApiContenuBase {
  mission_liee: string | null;
  mission_reference: string | null;
  client_nom: string;
  temoignage: string;
  fichier_media: string | null;
  nb_likes: number;
  a_like: boolean;
}

// ============================================================
// 7. JEU "QUI EST-CE ?"
// ============================================================
export interface ApiJeuAnnuaire extends ApiContenuBase {
  indice_1: string;
  indice_2: string;
  indice_3: string;
  /** Vue joueur : révélée seulement après participation. */
  reponse_correcte: string | null;
  reponse_correcte_nom: string | null;
  ma_participation: { est_correct: boolean; reponse_proposee_nom: string | null } | null;
}

export type JeuAnnuaireInput = Pick<ApiJeuAnnuaire, "titre" | "description" | "indice_1" | "indice_2" | "indice_3" | "site_cible" | "statut"> & {
  reponse_correcte: string;
};

// ============================================================
// 8. PROPOSITIONS DE CONTENU
// ============================================================
export type TypePropositionContenu = "article" | "video" | "idee_animation" | "quiz" | "sondage";

export const TYPE_PROPOSITION_LABELS: Record<TypePropositionContenu, string> = {
  get article() { return tr("labels.proposalTypes.article"); },
  get video() { return tr("labels.proposalTypes.video"); },
  get idee_animation() { return tr("labels.proposalTypes.idee_animation"); },
  get quiz() { return tr("labels.proposalTypes.quiz"); },
  get sondage() { return tr("labels.proposalTypes.sondage"); },
};

export interface ApiPropositionContenu extends ApiContenuBase {
  type_contenu: TypePropositionContenu;
  type_contenu_display: string;
  departement_proposant: string | null;
  departement_nom: string | null;
  commentaire_moderation: string;
}

export type PropositionInput = Pick<ApiPropositionContenu, "titre" | "description" | "type_contenu" | "site_cible">;

// ============================================================
// API CLIENT IMPLEMENTATION
// ============================================================
/** Récupère toutes les pages d'une liste DRF (ou la liste brute si l'endpoint n'est pas paginé). */
async function listAll<T>(url: string, scope: GamifScope = "joueur"): Promise<T[]> {
  const out: T[] = [];
  const params: Record<string, string | number> = scope === "gestion" ? { scope } : {};
  for (let page = 1; page <= 500; page++) {
    const { data } = await api.get<Paginated<T> | T[]>(url, { params: { ...params, page } });
    if (Array.isArray(data)) return data;
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}

const withScope = (scope: GamifScope) => (scope === "gestion" ? { params: { scope } } : undefined);

export const gamificationApi = {
  // Badges
  getBadges: (scope: GamifScope = "joueur") => listAll<ApiBadge>("/gamification/badges/", scope),

  createBadge: async (payload: Partial<ApiBadge>): Promise<ApiBadge> => {
    const { data } = await api.post<ApiBadge>("/gamification/badges/", payload);
    return data;
  },

  updateBadge: async (id: string, payload: Partial<ApiBadge>): Promise<ApiBadge> => {
    const { data } = await api.patch<ApiBadge>(`/gamification/badges/${id}/`, payload);
    return data;
  },

  deleteBadge: async (id: string): Promise<void> => {
    await api.delete(`/gamification/badges/${id}/`);
  },

  // Profil & Leaderboard
  getMyProfil: async (): Promise<ApiProfilGamification | null> => {
    try {
      const { data } = await api.get<ApiProfilGamification>("/gamification/profil/me/");
      return data;
    } catch {
      return null;
    }
  },

  getLeaderboard: async (): Promise<ApiLeaderboardUser[]> => {
    const { data } = await api.get<ApiLeaderboardUser[]>("/gamification/profil/leaderboard/");
    return Array.isArray(data) ? data : [];
  },

  // Quiz
  getQuiz: (scope: GamifScope = "joueur") => listAll<ApiQuiz>("/gamification/quiz/", scope),

  getQuizDetail: async (id: string, scope: GamifScope = "joueur"): Promise<ApiQuiz> => {
    const { data } = await api.get<ApiQuiz>(`/gamification/quiz/${id}/`, withScope(scope));
    return data;
  },

  submitQuiz: async (id: string, payload: ApiQuizSubmission): Promise<ApiQuizAttempt> => {
    const { data } = await api.post<ApiQuizAttempt>(`/gamification/quiz/${id}/submit/`, payload);
    return data;
  },

  getMyQuizAttempts: async (): Promise<ApiQuizAttempt[]> => {
    const { data } = await api.get<ApiQuizAttempt[]>("/gamification/quiz/my-attempts/");
    return Array.isArray(data) ? data : [];
  },

  createQuiz: async (payload: QuizInput): Promise<ApiQuiz> => {
    const { data } = await api.post<ApiQuiz>("/gamification/quiz/", payload);
    return data;
  },

  updateQuiz: async (id: string, payload: Partial<QuizInput>): Promise<ApiQuiz> => {
    const { data } = await api.patch<ApiQuiz>(`/gamification/quiz/${id}/`, payload);
    return data;
  },

  deleteQuiz: async (id: string): Promise<void> => {
    await api.delete(`/gamification/quiz/${id}/`);
  },

  // Challenges
  getChallenges: (scope: GamifScope = "joueur") => listAll<ApiChallenge>("/gamification/challenges/", scope),

  submitChallengeEntry: async (id: string, formData: FormData): Promise<ApiChallengeSubmission> => {
    const { data } = await api.post<ApiChallengeSubmission>(
      `/gamification/challenges/${id}/submit-entry/`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return data;
  },

  voteChallengeSubmission: async (id: string, submission_id: string): Promise<{ detail: string; nb_votes: number }> => {
    const { data } = await api.post<{ detail: string; nb_votes: number }>(
      `/gamification/challenges/${id}/vote-submission/`,
      { submission_id }
    );
    return data;
  },

  createChallenge: async (payload: ChallengeInput): Promise<ApiChallenge> => {
    const { data } = await api.post<ApiChallenge>("/gamification/challenges/", payload);
    return data;
  },

  updateChallenge: async (id: string, payload: Partial<ChallengeInput>): Promise<ApiChallenge> => {
    const { data } = await api.patch<ApiChallenge>(`/gamification/challenges/${id}/`, payload);
    return data;
  },

  deleteChallenge: async (id: string): Promise<void> => {
    await api.delete(`/gamification/challenges/${id}/`);
  },

  // Sondages
  getSondages: (scope: GamifScope = "joueur") => listAll<ApiSondage>("/gamification/sondages/", scope),

  voteSondage: async (id: string, options: string[]): Promise<ApiSondage> => {
    const { data } = await api.post<ApiSondage>(`/gamification/sondages/${id}/vote/`, { options });
    return data;
  },

  createSondage: async (payload: SondageInput): Promise<ApiSondage> => {
    const { data } = await api.post<ApiSondage>("/gamification/sondages/", payload);
    return data;
  },

  updateSondage: async (id: string, payload: Partial<SondageInput>): Promise<ApiSondage> => {
    const { data } = await api.patch<ApiSondage>(`/gamification/sondages/${id}/`, payload);
    return data;
  },

  deleteSondage: async (id: string): Promise<void> => {
    await api.delete(`/gamification/sondages/${id}/`);
  },

  // Mur des Victoires
  getVictoires: (scope: GamifScope = "joueur") => listAll<ApiMurVictoire>("/gamification/victoires/", scope),

  likeVictoire: async (id: string): Promise<{ liked: boolean; nb_likes: number }> => {
    const { data } = await api.post<{ liked: boolean; nb_likes: number }>(`/gamification/victoires/${id}/like/`);
    return data;
  },

  createVictoire: async (payload: FormData | Partial<ApiMurVictoire>): Promise<ApiMurVictoire> => {
    const headers = payload instanceof FormData ? { "Content-Type": "multipart/form-data" } : undefined;
    const { data } = await api.post<ApiMurVictoire>("/gamification/victoires/", payload, { headers });
    return data;
  },

  moderateVictoire: async (id: string, statut: "valide" | "rejete"): Promise<ApiMurVictoire> => {
    const { data } = await api.post<ApiMurVictoire>(`/gamification/victoires/${id}/moderate/`, { statut });
    return data;
  },

  deleteVictoire: async (id: string): Promise<void> => {
    await api.delete(`/gamification/victoires/${id}/`);
  },

  // Jeu "Qui est-ce ?"
  getJeuxAnnuaire: (scope: GamifScope = "joueur") => listAll<ApiJeuAnnuaire>("/gamification/jeux-annuaire/", scope),

  participateJeuAnnuaire: async (
    id: string,
    reponse_proposee: string
  ): Promise<{ detail: string; est_correct: boolean; xp_gagnes: number }> => {
    const { data } = await api.post<{ detail: string; est_correct: boolean; xp_gagnes: number }>(
      `/gamification/jeux-annuaire/${id}/participate/`,
      { reponse_proposee }
    );
    return data;
  },

  createJeuAnnuaire: async (payload: JeuAnnuaireInput): Promise<ApiJeuAnnuaire> => {
    const { data } = await api.post<ApiJeuAnnuaire>("/gamification/jeux-annuaire/", payload);
    return data;
  },

  updateJeuAnnuaire: async (id: string, payload: Partial<JeuAnnuaireInput>): Promise<ApiJeuAnnuaire> => {
    const { data } = await api.patch<ApiJeuAnnuaire>(`/gamification/jeux-annuaire/${id}/`, payload);
    return data;
  },

  deleteJeuAnnuaire: async (id: string): Promise<void> => {
    await api.delete(`/gamification/jeux-annuaire/${id}/`);
  },

  // Propositions de contenu
  getPropositions: (scope: GamifScope = "gestion") => listAll<ApiPropositionContenu>("/gamification/propositions/", scope),

  createProposition: async (payload: PropositionInput): Promise<ApiPropositionContenu> => {
    const { data } = await api.post<ApiPropositionContenu>("/gamification/propositions/", payload);
    return data;
  },

  moderateProposition: async (id: string, statut: "valide" | "rejete", commentaire?: string): Promise<ApiPropositionContenu> => {
    const { data } = await api.post<ApiPropositionContenu>(`/gamification/propositions/${id}/moderate/`, { statut, commentaire });
    return data;
  },

  deleteProposition: async (id: string): Promise<void> => {
    await api.delete(`/gamification/propositions/${id}/`);
  },
};
