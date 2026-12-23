import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { ConfigValidationError } from "@/lib/config-schema";
import { loadSiteConfig, saveSiteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getSession();
  if (!session) {
    return { session: null, response: NextResponse.json({ error: "Not signed in." }, { status: 401 }) };
  }
  if (!session.isAdmin) {
    return { session: null, response: NextResponse.json({ error: "Admin access required." }, { status: 403 }) };
  }
  return { session, response: null };
}

export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const loaded = await loadSiteConfig();
  return NextResponse.json(loaded, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const result = await saveSiteConfig(body, auth.session!.username);
    return NextResponse.json({ ok: true, ...result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ConfigValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[admin/config] Failed to save config:", error);
    return NextResponse.json(
      { error: "Could not save to MongoDB. Check MONGODB_URI and try again." },
      { status: 503 },
    );
  }
}
