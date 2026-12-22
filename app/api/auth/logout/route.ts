import { NextResponse, type NextRequest } from "next/server";
import { clearCookie, getAppOrigin } from "@/lib/auth";
import {
  OAUTH_NEXT_COOKIE,
  OAUTH_STATE_COOKIE,
  safeNextPath,
  SESSION_COOKIE,
} from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const origin = getAppOrigin(request);
  const next = safeNextPath(request.nextUrl.searchParams.get("next"), "/");
  const response = NextResponse.redirect(new URL(next, origin), 303);

  clearCookie(response, SESSION_COOKIE, request, "/");
  clearCookie(response, OAUTH_STATE_COOKIE, request, "/api/auth");
  clearCookie(response, OAUTH_NEXT_COOKIE, request, "/api/auth");
  response.headers.set("Cache-Control", "no-store");
  return response;
}
