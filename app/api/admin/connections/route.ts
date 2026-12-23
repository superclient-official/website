import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { CONNECTION_RETENTION_DAYS } from "@/lib/connections-schema";
import { listConnections } from "@/lib/connections";

export const dynamic = "force-dynamic";

/** Admin-only: active tracked-server joins from the last seven days, newest first. */
export async function GET() {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  const listed = await listConnections();
  return NextResponse.json(
    {
      connections: listed.connections,
      storage: listed.storage,
      error: listed.error,
      retentionDays: CONNECTION_RETENTION_DAYS,
      now: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
