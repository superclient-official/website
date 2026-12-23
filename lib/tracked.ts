import { isDiscordWebhookUrl, type TrackedServer } from "./config-schema";

export type JoinNotification = {
  playerName: string;
  playerUuid: string;
  serverHost: string;
  serverPort: number | null;
  note?: string;
  timestamp?: number | string;
};

export function formatServerAddress(host: string, port: number | null): string {
  return port ? `${host}:${port}` : host;
}

/** Builds the Discord webhook body for a player joining a tracked server. */
export function buildJoinWebhookPayload(notification: JoinNotification) {
  const player = notification.playerName.trim().slice(0, 64) || "Unknown player";
  const uuid = notification.playerUuid.trim().slice(0, 64);
  const server = formatServerAddress(notification.serverHost, notification.serverPort);
  const note = notification.note?.trim().slice(0, 120) ?? "";
  const timestamp = new Date(notification.timestamp ?? Date.now()).toISOString();

  const fields: Array<{ name: string; value: string; inline: boolean }> = [
    { name: "Player", value: player, inline: true },
    { name: "Server", value: server, inline: true },
  ];
  if (uuid) fields.push({ name: "UUID", value: uuid, inline: false });
  if (note) fields.push({ name: "Note", value: note, inline: false });

  return {
    username: "SuperClient",
    allowed_mentions: { parse: [] as string[] },
    embeds: [
      {
        title: "Tracked server joined",
        color: 0x4fc3f7,
        fields,
        timestamp,
        footer: { text: "SuperClient tracked servers" },
      },
    ],
  };
}

/** Posts a payload to a Discord webhook. Returns false instead of throwing on failure. */
export async function postDiscordWebhook(
  webhookUrl: string,
  payload: unknown,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  if (!isDiscordWebhookUrl(webhookUrl)) return false;
  try {
    const response = await fetchImpl(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export type JoinDecision = {
  tracked: boolean;
  action: TrackedServer["action"];
  notified?: boolean;
  message: string;
};

export function decisionForTrackedServer(server: TrackedServer | null): JoinDecision {
  if (!server) {
    return {
      tracked: false,
      action: "none",
      message: "This server isn't tracked — you can connect.",
    };
  }
  if (server.action === "cancel") {
    return {
      tracked: true,
      action: "cancel",
      message: "Connection cancelled: this server is tracked by SuperClient.",
    };
  }
  return { tracked: true, action: server.action, message: "" };
}
