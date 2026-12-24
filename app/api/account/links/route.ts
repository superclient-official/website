import { NextResponse, type NextRequest } from "next/server";
import { listLinks, unlinkMinecraft } from "@/lib/account-links";
import { requireUserApi } from "@/lib/admin-api";

export const dynamic = "force-dynamic";

/** Signed-in users: lists their linked Minecraft accounts. */
export async function GET() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  const listed = await listLinks(auth.session.id);
  return NextResponse.json(
    { links: listed.links, storage: listed.storage, error: listed.error },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Signed-in users: unlinks one of their own Minecraft accounts (`?id=`). */
export async function DELETE(request: NextRequest) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  const id = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  if (!id) {
    return NextResponse.json({ error: "Missing link id." }, { status: 400 });
  }

  try {
    const result = await unlinkMinecraft(auth.session.id, id);
    if (!result.removed) {
      return NextResponse.json({ error: "Linked account not found." }, { status: 404 });
    }
    return NextResponse.json(
      { ok: true, removed: true, persisted: result.persisted },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[account/links] Could not unlink Minecraft account:", error);
    return NextResponse.json(
      { error: "Could not unlink that Minecraft account right now. Try again." },
      { status: 500 },
    );
  }
}
