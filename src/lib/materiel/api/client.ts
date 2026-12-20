import axios, { type AxiosError, type AxiosInstance } from "axios";
import type { Paginated } from "./types";
import { tr } from "@/lib/i18n-core";

/** Erreur normalisée de toute requête API. `fields` = erreurs DRF par champ (pour <Field error>). */
export class ApiError extends Error {
  status?: number;
  fields?: Record<string, string[]>;
  constructor(message: string, status?: number, fields?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

// Libellés FR des champs les plus courants, pour préfixer les messages DRF « champ : message ».
const FIELD_LABELS: Record<string, string> = {
  email: "E-mail",
  get password() { return tr("materiel.mot_de_passe", "Mot de passe"); },
  nom: "Nom",
  get reference() { return tr("materiel.reference", "Référence"); },
  get description() { return tr("materiel.description", "Description"); },
  get categorie() { return tr("materiel.categorie", "Catégorie"); },
  site: "Site",
  get etat() { return tr("materiel.etat", "État"); },
  marque: "Marque",
  get modele() { return tr("materiel.modele", "Modèle"); },
  get numero_serie() { return tr("materiel.n_de_serie", "N° de série"); },
  photo: "Photo",
  get valeur_achat() { return tr("materiel.valeur_d_achat", "Valeur d’achat"); },
  get date_acquisition() { return tr("materiel.date_d_acquisition", "Date d’acquisition"); },
  get prochaine_maintenance() { return tr("materiel.prochaine_maintenance", "Prochaine maintenance"); },
  get equipement() { return tr("materiel.equipement", "Équipement"); },
  mission: "Mission",
  get date_debut() { return tr("materiel.date_de_debut", "Date de début"); },
  get date_fin() { return tr("materiel.date_de_fin", "Date de fin"); },
  motif: "Motif",
  get site_origine() { return tr("materiel.site_d_origine", "Site d’origine"); },
  get site_destination() { return tr("materiel.site_de_destination", "Site de destination"); },
  type_maintenance: "Type",
  description_panne: "Description",
  get cout() { return tr("materiel.cout", "Coût"); },
  prestataire: "Prestataire",
  type_checklist: "Type",
  get etat_general() { return tr("materiel.etat_general", "État général"); },
  get type_site() { return tr("materiel.type_de_site", "Type de site"); },
  adresse: "Adresse",
  get est_siege() { return tr("materiel.est_le_siege", "Est le siège"); },
  get horaires_ouverture() { return tr("materiel.horaires_d_ouverture_2", "Horaires d’ouverture"); },
  get localisation() { return tr("materiel.localisation_gps", "Localisation GPS"); },
  longitude: "Longitude",
  latitude: "Latitude",
  get titre() { return tr("materiel.intitule_titre", "Intitulé / Titre"); },
  get type_prestation() { return tr("materiel.type_de_prestation", "Type de prestation"); },
  statut: "Statut",
  client: "Client",
  projet: "Projet",
  get departement() { return tr("materiel.departement", "Département"); },
  responsable: "Responsable",
  get date_depart() { return tr("materiel.heure_de_depart", "Heure de départ"); },
  get date_installation() { return tr("materiel.heure_d_installation", "Heure d'installation"); },
  get consignes() { return tr("materiel.consignes_techniques", "Consignes techniques"); },
  get livrables_attendus() { return tr("materiel.livrables_attendus", "Livrables attendus"); },
  get materiel_reserve() { return tr("materiel.materiel_reserve", "Matériel réservé"); },
  get compte_rendu() { return tr("materiel.compte_rendu", "Compte rendu"); },
  incidents: "Incidents",
  get role() { return tr("materiel.role", "Rôle"); },
};

/** Formats d'erreur DRF : { detail } | { champ: ["…"] } | { non_field_errors: ["…"] } | ["…"] */
export function parseDrf(data: unknown): { message: string | null; fields?: Record<string, string[]> } {
  if (typeof data === "string") return { message: data.startsWith("<") ? null : data };
  if (Array.isArray(data)) return { message: data.map(String).join(" · ") || null };
  if (!data || typeof data !== "object") return { message: null };
  const d = data as Record<string, unknown>;
  if (typeof d.detail === "string") return { message: d.detail };
  const fields: Record<string, string[]> = {};
  const parts: string[] = [];
  const add = (key: string, value: unknown) => {
    // Serializer imbriqué (ex. localisation: { latitude: ["…"] }) : on remonte les erreurs au niveau des sous-champs.
    if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const [sub, v] of Object.entries(value as Record<string, unknown>)) add(sub === "non_field_errors" ? key : sub, v);
      return;
    }
    const msgs = Array.isArray(value) ? value.map(String) : typeof value === "string" ? [value] : [];
    if (!msgs.length) return;
    fields[key] = [...(fields[key] ?? []), ...msgs];
    const prefix = key === "non_field_errors" ? "" : `${FIELD_LABELS[key] ?? key} : `;
    parts.push(...msgs.map((m) => prefix + m));
  };
  for (const [key, value] of Object.entries(d)) add(key, value);
  return { message: parts.join(" · ") || null, fields };
}

async function readBlobError(data: unknown): Promise<unknown> {
  // Téléchargements (responseType: "blob") : l'erreur JSON arrive sous forme de Blob.
  if (typeof Blob !== "undefined" && data instanceof Blob) {
    try {
      return JSON.parse(await data.text());
    } catch {
      return null;
    }
  }
  return data;
}

function make(baseURL: string): AxiosInstance {
  const instance = axios.create({ baseURL, timeout: 120_000 });
  instance.interceptors.response.use(
    (res) => res,
    async (error: AxiosError) => {
      const status = error.response?.status;
      const isLogin = error.config?.baseURL === "/api/auth" && error.config?.url === "/login";
      if (status === 401 && !isLogin && typeof window !== "undefined" && window.location.pathname !== "/login") {
        // Redirection « dure » : le rechargement complet vide tout état resté en mémoire (et les routes gardées par <Activity>).
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- rechargement complet voulu (vide le cache et l'état <Activity>)
        window.location.assign("/login");
      }
      if (!error.response) return Promise.reject(new ApiError(tr("materiel.connexion_impossible_verifiez_votre", "Connexion impossible. Vérifiez votre réseau.")));
      const { message, fields } = parseDrf(await readBlobError(error.response.data));
      const fallback =
        status === 403
          ? tr("materiel.vous_n_avez_pas_les_droits", "Vous n’avez pas les droits nécessaires pour cette action.")
          : status === 404
            ? tr("materiel.element_introuvable", "Élément introuvable.")
            : status && status >= 500
              ? tr("materiel.le_serveur_a_rencontre_une_erreur", "Le serveur a rencontré une erreur. Réessayez plus tard.")
              : tr("materiel.la_requete_a_echoue", "La requête a échoué.");
      return Promise.reject(new ApiError(message ?? fallback, status, fields));
    },
  );
  return instance;
}

/** Données : passe par le proxy Next (/api/proxy/…) qui ajoute jeton + clé tenant côté serveur. */
export const api = make("/api/proxy");
/** Connexion / déconnexion : routes Next (/api/auth/…) qui posent et effacent les cookies. */
export const bff = make("/api/auth");

export const getErrorMessage = (e: unknown) => (e instanceof Error ? e.message : tr("materiel.une_erreur_inattendue_est_survenue", "Une erreur inattendue est survenue."));

/** PAGE_SIZE de REST_FRAMEWORK côté Django (non modifiable par le client). */
export const PAGE_SIZE = 20;

/** Suit toutes les pages d'une liste DRF paginée (listes courtes : catégories, sites…). `maxPages` évite les boucles infinies. */
export async function fetchAll<T>(url: string, params: Record<string, unknown> = {}, maxPages = 50): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const { data } = await api.get<Paginated<T> | T[]>(url, { params: { ...params, page } });
    if (Array.isArray(data)) return data; // endpoint non paginé
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}

/** Retire les valeurs vides ("", null, undefined) d'un objet de filtres avant de l'envoyer en query string. */
export function cleanParams<T extends object>(p?: T): Partial<T> | undefined {
  if (!p) return undefined;
  return Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== null && v !== undefined)) as Partial<T>;
}
