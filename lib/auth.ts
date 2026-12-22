import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { readAuthState, resolveSessionSecret, type AuthConfigState } from "./auth-config";
import { SESSION_COOKIE, verifySessionToken, type Session } from "./session";

export function getAuthState(): AuthConfigState {
  return readAuthState();
}

/** Public origin used for redirects and the OAuth callback. Prefers APP_URL in production. */
export function getAppOrigin(request: NextRequest): string {
  const state = readAuthState();
  return state.appUrl ?? request.nextUrl.origin;
}

export function getDiscordRedirectUri(request: NextRequest): string {
  return new URL("/api/auth/callback/discord", getAppOrigin(request)).toString();
}

/** Reads and verifies the signed session cookie. Returns null for missing, expired or tampered cookies. */
export async function getSession(): Promise<Session | null> {
  const secret = resolveSessionSecret();
  if (!secret) return null;
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value, secret);
}

function isSecureRequest(request: NextRequest): boolean {
  return getAppOrigin(request).startsWith("https://");
}

export function setSessionCookie(response: NextResponse, token: string, request: NextRequest, maxAge: number): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export function setOAuthCookie(
  response: NextResponse,
  name: string,
  value: string,
  request: NextRequest,
): void {
  response.cookies.set(name, value, {
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 60 * 10,
  });
}

export function clearCookie(response: NextResponse, name: string, request: NextRequest, path = "/"): void {
  response.cookies.set(name, "", {
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: "lax",
    path,
    maxAge: 0,
  });
}
