import { NextResponse, type NextRequest } from "next/server";
import { API_URL, apiHeaders, applyTokens } from "@/lib/server/bff";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { email?: string; password?: string } | null;
  if (!body?.email || !body?.password) return NextResponse.json({ detail: "Renseignez votre e-mail et votre mot de passe." }, { status: 400 });

  let upstream: Response;
  try {
    upstream = await fetch(`${API_URL}/api/accounts/auth/login/`, {
      method: "POST", headers: apiHeaders({ "content-type": "application/json" }),
      body: JSON.stringify({ email: body.email, password: body.password }), cache: "no-store",
    });
  } catch {
    return NextResponse.json({ detail: "Le serveur d’authentification est injoignable." }, { status: 502 });
  }
  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) return NextResponse.json(data, { status: upstream.status });

  const res = NextResponse.json({ user: data.user }); // les jetons restent dans les cookies, jamais dans la réponse
  applyTokens(res, { access: data.access, refresh: data.refresh });
  return res;
}
