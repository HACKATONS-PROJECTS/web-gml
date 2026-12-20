import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, API_URL, TENANT_API_KEY } from "@/lib/server/bff";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ACCESS_COOKIE)?.value;

  // Convert HTTP API_URL into ws:// or wss:// URL
  let wsBase = process.env.NEXT_PUBLIC_WS_URL;
  if (!wsBase) {
    if (API_URL.startsWith("https://")) {
      wsBase = API_URL.replace("https://", "wss://");
    } else {
      wsBase = API_URL.replace("http://", "ws://");
    }
  }

  return NextResponse.json({
    token: token || null,
    // Le navigateur ne peut pas poser d'en-tête sur un WebSocket : la clé tenant passe en query (?api_key=).
    // Elle n'est remise qu'à un utilisateur connecté.
    apiKey: token ? TENANT_API_KEY || null : null,
    wsBase,
  });
}
