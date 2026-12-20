import { NextResponse, type NextRequest } from "next/server";

// Garde de navigation : sans cookie de session, on renvoie vers /login avant même d'afficher la page.
// (La vraie autorisation est vérifiée par l'API Django à chaque requête.)
export function proxy(req: NextRequest) {
  if (req.cookies.has("dk_access") || req.cookies.has("dk_refresh")) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!login|api|_next|.*\\..*).*)"] };
