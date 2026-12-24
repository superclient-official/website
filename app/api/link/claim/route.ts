import { NextResponse, type NextRequest } from "next/server";
import { claimLinkCode } from "@/lib/account-links";

export const dynamic = "force-dynamic";

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/**
 * Called by the SuperClient mod when a player runs `/superclient link <code>`
 * in Minecraft. The one-time code proves control of the Minecraft account and
 * links it to the Discord user who generated the code.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request body." }, { status: 400 });
  }

  const record = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const code = cleanText(record.code, 64);
  const playerName = cleanText(record.player, 64);
  const playerUuid = cleanText(record.uuid, 64);

  if (!code || !playerName || !playerUuid) {
    return NextResponse.json(
      { ok: false, message: "Link code, Minecraft username and UUID are required." },
      { status: 400 },
    );
  }

  try {
    const result = await claimLinkCode({ code, playerName, playerUuid });
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, message: result.message },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(
      {
        ok: true,
        message: result.message,
        link: {
          minecraftName: result.link.minecraftName,
          linkedAt: result.link.linkedAt,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[link/claim] Could not claim link code:", error);
    return NextResponse.json(
      { ok: false, message: "The SuperClient website could not save the link. Try again in a moment." },
      { status: 500 },
    );
  }
}
