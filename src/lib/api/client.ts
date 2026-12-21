import axios, { type AxiosError, type AxiosInstance } from "axios";
import { tr } from "@/lib/i18n-core";
import type { Paginated } from "./types";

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

const FIELD_KEYS = [
  "email", "password", "password_confirm", "old_password", "new_password", "confirm_password", "nom", "prenom",
  "fonction", "numero_de_telephone", "roles", "designation", "description", "codes",
];
// Libellés des champs dans la langue courante (lus au moment où l'erreur est construite).
const FIELD_LABELS: Record<string, string> = Object.defineProperties(
  {},
  Object.fromEntries(FIELD_KEYS.map((k) => [k, { get: () => tr(`labels.fields.${k}`), enumerable: true }])),
);

// Formats d'erreur DRF : { detail: "…" } | { champ: ["…"] } | { non_field_errors: ["…"] } | ["…"]
function parseDrf(data: unknown): { message: string | null; fields?: Record<string, string[]> } {
  if (typeof data === "string") return { message: data.startsWith("<") ? null : data };
  if (Array.isArray(data)) return { message: data.map(String).join(" · ") || null };
  if (!data || typeof data !== "object") return { message: null };
  const d = data as Record<string, unknown>;
  if (typeof d.detail === "string") return { message: d.detail };
  const fields: Record<string, string[]> = {};
  const parts: string[] = [];
  for (const [key, value] of Object.entries(d)) {
    const msgs = Array.isArray(value) ? value.map(String) : typeof value === "string" ? [value] : [];
    if (!msgs.length) continue;
    fields[key] = msgs;
    const prefix = key === "non_field_errors" ? "" : `${FIELD_LABELS[key] ?? key} : `;
    parts.push(...msgs.map((m) => prefix + m));
  }
  return { message: parts.join(" · ") || null, fields };
}

function make(baseURL: string): AxiosInstance {
  const instance = axios.create({ baseURL, timeout: 120_000 });
  instance.interceptors.response.use(
    (res) => res,
    (error: AxiosError) => {
      const status = error.response?.status;
      const isLogin = error.config?.baseURL === "/api/auth" && error.config?.url === "/login";
      if (status === 401 && !isLogin && typeof window !== "undefined" && window.location.pathname !== "/login") {
        // Redirection volontairement « dure » : le rechargement complet vide tout état resté en mémoire.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/login"); // session expirée ou révoquée
      }
      if (!error.response) return Promise.reject(new ApiError(tr("labels.errors.network")));
      const { message, fields } = parseDrf(error.response.data);
      const fallback = status && status >= 500 ? tr("labels.errors.server") : tr("labels.errors.requestFailed");
      return Promise.reject(new ApiError(message ?? fallback, status, fields));
    },
  );
  return instance;
}

/** Données : passe par le proxy Next (/api/proxy/…) qui ajoute le jeton depuis le cookie httpOnly. */
export const api = make("/api/proxy");
/** Connexion / déconnexion : routes Next (/api/auth/…) qui posent et effacent les cookies. */
export const bff = make("/api/auth");

export const getErrorMessage = (e: unknown) => (e instanceof Error ? e.message : tr("labels.errors.unexpected"));

/** PAGE_SIZE de REST_FRAMEWORK côté Django (non modifiable par le client). */
export const PAGE_SIZE = 20;

/**
 * Récupère TOUTES les pages d'une liste DRF (l'API pagine par 20). À utiliser dès qu'une liste sert à compter, filtrer,
 * trier ou alimenter un tableau de bord : lire seulement la 1re page tronque silencieusement les résultats.
 * Accepte aussi un endpoint non paginé (tableau brut).
 */
export async function fetchAll<T>(url: string, params: Record<string, unknown> = {}, maxPages = 500): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const { data } = await api.get<Paginated<T> | T[]>(url, { params: { ...params, page } });
    if (Array.isArray(data)) return data;
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}
