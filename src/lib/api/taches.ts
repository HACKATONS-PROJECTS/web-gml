// Circuit des tâches (API Django /api/projects/taches/…).
// Le chef de mission crée et affecte ; chaque personne affectée déclare sa part ;
// seule la validation du chef rend la tâche terminée.
import { api } from "./client";
import type { Paginated } from "./types";

export type TacheStatut = "a_faire" | "en_cours" | "a_valider" | "terminee";

export interface AffectationTache {
  id_affectation: string;
  utilisateur: string;
  utilisateur_nom: string;
  utilisateur_email: string;
  declare_terminee_le: string | null;
  commentaire: string;
  date_affectation: string;
}

export interface Tache {
  id_tache: string;
  titre: string;
  description: string;
  statut: TacheStatut;
  statut_label: string;
  mission: string | null;
  mission_reference: string | null;
  mission_titre: string | null;
  projet: string | null;
  projet_nom: string | null;
  echeance: string | null;
  affectations: AffectationTache[];
  nb_affectes: number;
  nb_declarees: number;
  chef: string | null;
  chef_nom: string | null;
  cree_par: string | null;
  cree_par_nom: string | null;
  validee_par: string | null;
  validee_par_nom: string | null;
  validee_le: string | null;
  motif_refus: string;
  refusee_le: string | null;
  ma_part: AffectationTache | null;
  peut_gerer: boolean;
  peut_valider: boolean;
  date_creation: string;
  date_mise_a_jour: string;
}

export interface TacheFilters {
  mission?: string;
  projet?: string;
  statut?: TacheStatut;
  mes_taches?: boolean;
  a_valider_par_moi?: boolean;
}

export interface TacheInput {
  titre: string;
  description?: string;
  mission?: string | null;
  projet?: string | null;
  echeance?: string | null;
  assignes?: string[];
}

async function list(f: TacheFilters) {
  const out: Tache[] = [];
  for (let page = 1; page <= 500; page++) {
    const { data } = await api.get<Paginated<Tache>>("/projects/taches", {
      params: {
        page,
        mission: f.mission || undefined,
        projet: f.projet || undefined,
        statut: f.statut || undefined,
        mes_taches: f.mes_taches ? 1 : undefined,
        a_valider_par_moi: f.a_valider_par_moi ? 1 : undefined,
      },
    });
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}

const post = async (id: string, action: string, body?: object) =>
  (await api.post<Tache>(`/projects/taches/${id}/${action}`, body ?? {})).data;

export const tachesApi = {
  list,
  create: async (v: TacheInput) => (await api.post<Tache>("/projects/taches", v)).data,
  update: async (id: string, v: Partial<TacheInput>) => (await api.patch<Tache>(`/projects/taches/${id}`, v)).data,
  remove: async (id: string) => { await api.delete(`/projects/taches/${id}`); },
  affecter: (id: string, utilisateurs: string[]) => post(id, "affecter", { utilisateurs }),
  retirer: (id: string, utilisateurs: string[]) => post(id, "retirer", { utilisateurs }),
  demarrer: (id: string) => post(id, "demarrer"),
  declarerTerminee: (id: string, commentaire?: string) => post(id, "declarer-terminee", { commentaire: commentaire ?? "" }),
  valider: (id: string) => post(id, "valider"),
  refuser: (id: string, motif: string) => post(id, "refuser", { motif }),
};
