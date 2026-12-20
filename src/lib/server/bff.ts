// Code serveur uniquement (routes /api/auth/* et /api/proxy/*, proxy.ts).
// Les jetons JWT vivent dans des cookies httpOnly : le JavaScript du navigateur ne les voit jamais.
import type { NextResponse } from "next/server";

console.log("process.env.API_URL", process.env.API_URL);
console.log("process.env.NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL);

// URL de l'API Django, lue à l'exécution côté serveur (le navigateur n'appelle jamais l'API directement).
export const API_URL = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "").replace(/\/api$/, "");

// Clé du tenant (plateforme cliente) exigée par Django dans l'en-tête X-API-Key.
// Variable serveur uniquement (pas de préfixe NEXT_PUBLIC_) : elle n'est jamais embarquée dans le bundle navigateur.
export const TENANT_API_KEY = (process.env.TENANT_API_KEY ?? "").trim();
if (!TENANT_API_KEY) console.warn("[bff] TENANT_API_KEY est vide : l'API Django refusera les requêtes (401).");

/** En-têtes communs à tout appel vers l'API Django (clé tenant + en-têtes fournis). */
export function apiHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return TENANT_API_KEY ? { ...extra, "x-api-key": TENANT_API_KEY } : { ...extra };
}

export const ACCESS_COOKIE = "dk_access";
export const REFRESH_COOKIE = "dk_refresh";

// Durées alignées sur SIMPLE_JWT (config/settings.py) : access 8 h, refresh 7 j.
const ACCESS_MAX_AGE = 8 * 3600;
const REFRESH_MAX_AGE = 7 * 24 * 3600;

export type Tokens = { access: string; refresh: string };

const base = { httpOnly: true, sameSite: "lax" as const, secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : process.env.NODE_ENV === "production", path: "/" };

export function applyTokens(res: NextResponse, t: Tokens) {
  res.cookies.set(ACCESS_COOKIE, t.access, { ...base, maxAge: ACCESS_MAX_AGE });
  res.cookies.set(REFRESH_COOKIE, t.refresh, { ...base, maxAge: REFRESH_MAX_AGE });
}

export function clearTokens(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE, "", { ...base, maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, "", { ...base, maxAge: 0 });
}

// Le refresh est à usage unique (rotation + liste noire côté Django). Si plusieurs requêtes expirent en même temps,
// elles partagent un seul appel de rafraîchissement ; le résultat est gardé 10 s pour les retardataires.
const inflight = new Map<string, Promise<Tokens | null>>();

async function doRefresh(refresh: string): Promise<Tokens | null> {
  try {
    const r = await fetch(`${API_URL}/api/accounts/auth/refresh/`, {
      method: "POST", headers: apiHeaders({ "content-type": "application/json" }), body: JSON.stringify({ refresh }), cache: "no-store",
    });
    if (!r.ok) return null;
    const d = (await r.json()) as { access?: string; refresh?: string };
    return d.access ? { access: d.access, refresh: d.refresh ?? refresh } : null;
  } catch { return null; }
}

export function refreshTokens(refresh: string): Promise<Tokens | null> {
  let p = inflight.get(refresh);
  if (!p) {
    p = doRefresh(refresh).finally(() => setTimeout(() => inflight.delete(refresh), 10_000));
    inflight.set(refresh, p);
  }
  return p;
}
