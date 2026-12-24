import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getAppOrigin, getAuthState, getDiscordRedirectUri, setOAuthCookie } from "@/lib/auth";
import { buildAuthorizeUrl } from "@/lib/discord";
import { OAUTH_NEXT_COOKIE, OAUTH_STATE_COOKIE, safeNextPath } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const origin = getAppOrigin(request);
  const { config } = getAuthState();

  if (!config) {
    const target = new URL("/login", origin);
    target.searchParams.set("error", "config");
    return NextResponse.redirect(target);
  }

  const state = randomBytes(32).toString("base64url");
  const next = safeNextPath(request.nextUrl.searchParams.get("next"), "/dashboard");
  const authorizeUrl = buildAuthorizeUrl({
    clientId: config.clientId,
    redirectUri: getDiscordRedirectUri(request),
    state,
  });

  const response = NextResponse.redirect(authorizeUrl);
  setOAuthCookie(response, OAUTH_STATE_COOKIE, state, request);
  setOAuthCookie(response, OAUTH_NEXT_COOKIE, next, request);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
