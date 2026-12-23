import { NextResponse, type NextRequest } from "next/server";
import { findTrackedServer, parseServerAddress } from "@/lib/config-schema";
import { CONNECTION_RETENTION_DAYS } from "@/lib/connections-schema";
import { recordConnection } from "@/lib/connections";
import { getSiteConfig } from "@/lib/site-config";
import { buildJoinWebhookPayload, decisionForTrackedServer, postDiscordWebhook } from "@/lib/tracked";

export const dynamic = "force-dynamic";

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/**
 * Called by the Minecraft client when a player joins a server.
 * Returns the tracked-server decision and, for `webhook` rules, posts the
 * Discord notification server-side so the webhook URL stays secret.
 * Joins to allowed tracked servers are stored for one week so admins can
 * inspect tracked-server connections; cancelled rules are never joins.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const record = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const rawServer = typeof record.server === "string" ? record.server : "";

  let parsed: { host: string; port: number | null };
  try {
    parsed = parseServerAddress(rawServer);
  } catch {
    return NextResponse.json({ error: "Invalid server address." }, { status: 400 });
  }

  const config = await getSiteConfig();
  const tracked = findTrackedServer(config.trackedServers, parsed.host, parsed.port);
  const decision = decisionForTrackedServer(tracked);

  const playerName = cleanText(record.player, 64);
  const playerUuid = cleanText(record.uuid, 64);

  if (tracked?.action === "webhook") {
    const payload = buildJoinWebhookPayload({
      playerName,
      playerUuid,
      serverHost: parsed.host,
      serverPort: parsed.port,
      note: tracked.note,
    });
    decision.notified = await postDiscordWebhook(tracked.webhookUrl, payload);
  }

  let recorded = false;
  if (tracked && tracked.action !== "cancel") {
    try {
      const saved = await recordConnection({
        server: tracked,
        host: parsed.host,
        port: parsed.port,
        playerName,
        playerUuid,
        notified: decision.notified ?? null,
      });
      recorded = true;
      if (!saved.persisted) {
        console.warn("[client/join] Connection stored in memory only (MongoDB not configured).");
      }
    } catch (error) {
      console.error("[client/join] Could not store tracked-server connection:", error);
    }
  }

  return NextResponse.json(
    {
      ...decision,
      ...(tracked && tracked.action !== "cancel"
        ? { recorded, retentionDays: CONNECTION_RETENTION_DAYS }
        : {}),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
