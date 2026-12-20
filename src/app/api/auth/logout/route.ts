import { NextResponse, type NextRequest } from "next/server";
import { API_URL, REFRESH_COOKIE, apiHeaders, clearTokens } from "@/lib/server/bff";

export async function POST(req: NextRequest) {
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
  if (refresh) {
    // Met le refresh sur liste noire côté Django ; on se déconnecte quoi qu'il arrive.
    await fetch(`${API_URL}/api/accounts/auth/logout/`, {
      method: "POST", headers: apiHeaders({ "content-type": "application/json" }), body: JSON.stringify({ refresh }), cache: "no-store",
    }).catch(() => undefined);
  }
  const res = new NextResponse(null, { status: 204 });
  clearTokens(res);
  return res;
}
