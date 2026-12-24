import { NextResponse } from "next/server";
import { createLinkCode } from "@/lib/account-links";
import { requireUserApi } from "@/lib/admin-api";

export const dynamic = "force-dynamic";

/** Signed-in users: creates a one-time Minecraft link code valid for 10 minutes. */
export async function POST() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const created = await createLinkCode(auth.session.id);
    return NextResponse.json(
      {
        code: created.code,
        expiresAt: created.expiresAt,
        ttlSeconds: created.ttlSeconds,
        persisted: created.persisted,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[account/link-code] Could not create link code:", error);
    return NextResponse.json(
      { error: "Could not create a link code right now. Try again in a moment." },
      { status: 500 },
    );
  }
}
