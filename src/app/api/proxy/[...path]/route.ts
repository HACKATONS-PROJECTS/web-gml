import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, API_URL, REFRESH_COOKIE, apiHeaders, applyTokens, clearTokens, refreshTokens, type Tokens } from "@/lib/server/bff";

// Les routes d'authentification passent uniquement par /api/auth/* : jamais de jeton exposé au navigateur.
const BLOCKED = /^accounts\/auth(\/|$)/;

async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const joined = path.join("/");
  if (BLOCKED.test(joined)) return NextResponse.json({ detail: "Route introuvable." }, { status: 404 });

  // Protection CSRF en plus de SameSite=Lax : une requête qui modifie des données doit venir de notre propre site.
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (req.method !== "GET" && req.method !== "HEAD" && origin && new URL(origin).host !== host) {
    return NextResponse.json({ detail: "Origine non autorisée." }, { status: 403 });
  }

  const access = req.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();

  // Django exige le « / » final ; Next le retire des URL, on le remet ici.
  const target = `${API_URL}/api/${joined}/${req.nextUrl.search}`;
  const headers = apiHeaders({ accept: "application/json" });
  const ct = req.headers.get("content-type");
  if (ct) headers["content-type"] = ct;
  const call = (token?: string) =>
    fetch(target, { method: req.method, headers: token ? { ...headers, authorization: `Bearer ${token}` } : headers, body, cache: "no-store" });

  let upstream: Response;
  try {
    upstream = await call(access);
  } catch (err) {
    console.error("[Next.js Proxy Error]", req.method, target, err);
    return NextResponse.json({ detail: "Le serveur est injoignable ou la requête a expiré." }, { status: 502 });
  }

  // Access expiré ou absent : un seul rafraîchissement, puis on rejoue la requête.
  let fresh: Tokens | null = null;
  if (upstream.status === 401 && refresh) {
    fresh = await refreshTokens(refresh);
    if (fresh) upstream = await call(fresh.access).catch(() => upstream);
  }

  const out = new NextResponse(upstream.status === 204 ? null : await upstream.arrayBuffer(), { status: upstream.status });
  const type = upstream.headers.get("content-type");
  if (type) out.headers.set("content-type", type);
  if (fresh) applyTokens(out, fresh);
  else if (upstream.status === 401) clearTokens(out); // session perdue : le navigateur redirigera vers /login
  return out;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
