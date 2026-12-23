import type { TrackedServer, TrackedServerAction } from "./config-schema";

/** Connections are kept for one week, then removed automatically. */
export const CONNECTION_RETENTION_DAYS = 7;
export const CONNECTION_RETENTION_MS = CONNECTION_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export type TrackedConnection = {
  id: string;
  /** Tracked server id at the time of the join, when the rule still exists. */
  serverId: string | null;
  host: string;
  port: number | null;
  action: TrackedServerAction;
  playerName: string;
  playerUuid: string;
  /** ISO timestamp of the join. */
  joinedAt: string;
  /** ISO timestamp one week after the join. */
  expiresAt: string;
  /** For webhook rules: whether the Discord webhook post succeeded. Null otherwise. */
  notified: boolean | null;
};

export type ConnectionRecordInput = {
  server: TrackedServer;
  host: string;
  port: number | null;
  playerName: string;
  playerUuid: string;
  notified: boolean | null;
  now?: number;
};

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `conn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function buildConnectionRecord(input: ConnectionRecordInput): TrackedConnection {
  const now = input.now ?? Date.now();
  const playerName = input.playerName.trim().slice(0, 64) || "Unknown player";
  const playerUuid = input.playerUuid.trim().slice(0, 64);
  return {
    id: newId(),
    serverId: input.server.id,
    host: input.host,
    port: input.port,
    action: input.server.action,
    playerName,
    playerUuid,
    joinedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + CONNECTION_RETENTION_MS).toISOString(),
    notified: input.server.action === "webhook" ? input.notified : null,
  };
}

export function isConnectionActive(connection: Pick<TrackedConnection, "expiresAt">, nowMs: number = Date.now()): boolean {
  const expires = Date.parse(connection.expiresAt);
  return Number.isFinite(expires) && expires > nowMs;
}

export type ConnectionSummary = {
  /** Server id for current tracked servers, or `unlisted:<host>:<port|*>` for removed rules. */
  key: string;
  serverId: string | null;
  host: string;
  port: number | null;
  action: TrackedServerAction | null;
  total: number;
  lastJoinedAt: string | null;
  unlisted: boolean;
};

/** Group key for a connection: the current server id, or an unlisted key when the rule was removed. */
export function connectionGroupKey(
  connection: Pick<TrackedConnection, "serverId" | "host" | "port">,
  servers: readonly TrackedServer[],
): string {
  if (connection.serverId && servers.some((server) => server.id === connection.serverId)) {
    return connection.serverId;
  }
  return `unlisted:${connection.host}:${connection.port ?? "*"}`;
}

/**
 * Summarises active connections per tracked server (plus groups for rules that
 * have since been removed). Every tracked server appears even with zero joins.
 */
export function summarizeConnections(
  servers: readonly TrackedServer[],
  connections: readonly TrackedConnection[],
  nowMs: number = Date.now(),
): ConnectionSummary[] {
  const summaries = new Map<string, ConnectionSummary>();
  for (const server of servers) {
    summaries.set(server.id, {
      key: server.id,
      serverId: server.id,
      host: server.host,
      port: server.port,
      action: server.action,
      total: 0,
      lastJoinedAt: null,
      unlisted: false,
    });
  }

  for (const connection of connections) {
    if (!isConnectionActive(connection, nowMs)) continue;
    const key = connectionGroupKey(connection, servers);
    let summary = summaries.get(key);
    if (!summary) {
      summary = {
        key,
        serverId: connection.serverId,
        host: connection.host,
        port: connection.port,
        action: connection.action,
        total: 0,
        lastJoinedAt: null,
        unlisted: true,
      };
      summaries.set(key, summary);
    }
    summary.total += 1;
    if (!summary.lastJoinedAt || Date.parse(connection.joinedAt) > Date.parse(summary.lastJoinedAt)) {
      summary.lastJoinedAt = connection.joinedAt;
    }
  }

  return [...summaries.values()];
}
