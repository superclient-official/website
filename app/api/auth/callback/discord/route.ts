import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  clearCookie,
  getAppOrigin,
  getAuthState,
  getDiscordRedirectUri,
  setSessionCookie,
} from "@/lib/auth";
import {
  exchangeCode,
  fetchDiscordMember,
  fetchDiscordUser,
  hasAdminRole,
} from "@/lib/discord";
import {
  createSessionToken,
  OAUTH_NEXT_COOKIE,
  OAUTH_STATE_COOKIE,
  safeNextPath,
  SESSION_MAX_AGE,
} from "@/lib/session";

export const dynamic = "force-dynamic";

function statesMatch(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && left.length > 0 && timingSafeEqual(left, right);
}

function loginError(origin: string, code: string): NextResponse {
  const target = new URL("/login", origin);
  target.searchParams.set("error", code);
  return NextResponse.redirect(target);
}

export async function GET(request: NextRequest) {
  const origin = getAppOrigin(request);
  const { config } = getAuthState();

  if (!config) {
    console.error("[auth] Discord OAuth callback reached without complete auth configuration.");
    return loginError(origin, "config");
  }

  const params = request.nextUrl.searchParams;
  const discordError = params.get("error");

  if (discordError) {
    return loginError(origin, discordError === "access_denied" ? "cancelled" : "discord");
  }

  const code = params.get("code") ?? "";
  const state = params.get("state") ?? "";
  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value ?? "";

  if (!code || !statesMatch(state, expectedState)) {
    console.error("[auth] Rejected Discord callback with a missing code or invalid OAuth state.");
    return loginError(origin, "state");
  }

  const next = safeNextPath(request.cookies.get(OAUTH_NEXT_COOKIE)?.value, "/dashboard");

  try {
    const accessToken = await exchangeCode({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      code,
      redirectUri: getDiscordRedirectUri(request),
    });
    const user = await fetchDiscordUser(accessToken);
    const member = await fetchDiscordMember(accessToken, config.guildId);
    const roles = member?.roles ?? [];
    const isAdmin = hasAdminRole(roles, config.adminRoleIds);

    const token = createSessionToken(
      {
        id: user.id,
        username: user.username,
        globalName: typeof user.global_name === "string" && user.global_name.trim() ? user.global_name : null,
        avatar: typeof user.avatar === "string" && user.avatar ? user.avatar : null,
        inGuild: member !== null,
        isAdmin,
      },
      config.sessionSecret,
    );

    const response = NextResponse.redirect(new URL(next, origin));
    setSessionCookie(response, token, request, SESSION_MAX_AGE);
    clearCookie(response, OAUTH_STATE_COOKIE, request, "/api/auth");
    clearCookie(response, OAUTH_NEXT_COOKIE, request, "/api/auth");
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    console.error(
      "[auth] Discord sign-in failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return loginError(origin, "discord");
  }
}
