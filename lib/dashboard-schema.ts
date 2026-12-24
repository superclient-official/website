import type { SiteConfig, TrackedServer } from "./config-schema";
import type { TrackedConnection } from "./connections-schema";
import { connectionsForMinecraftAccounts, type MinecraftLink } from "./account-links-schema";

export type SharedServerHistory = {
  server: TrackedServer;
  /** Active joins on this tracked server, newest first. */
  connections: TrackedConnection[];
};

export type DashboardHistory = {
  /** Joins by the user's own linked Minecraft accounts. */
  ownConnections: TrackedConnection[];
  /** Tracked servers whose history the user may view (explicit viewers, plus admins). */
  sharedServers: SharedServerHistory[];
};

export function canViewServerHistory(
  session: { id: string; isAdmin: boolean },
  server: Pick<TrackedServer, "viewers">,
): boolean {
  return session.isAdmin || server.viewers.includes(session.id);
}

/**
 * Builds the per-user server history shown on the dashboard:
 * - own joins: connections whose player UUID matches one of their linked Minecraft accounts;
 * - shared history: every tracked server where their Discord ID is listed as a viewer
 *   (admins can view them all).
 */
export function buildDashboardHistory(input: {
  session: { id: string; isAdmin: boolean };
  config: Pick<SiteConfig, "trackedServers">;
  links: readonly MinecraftLink[];
  connections: readonly TrackedConnection[];
  nowMs?: number;
}): DashboardHistory {
  const nowMs = input.nowMs ?? Date.now();
  const active = input.connections.filter((connection) => {
    const expires = Date.parse(connection.expiresAt);
    return Number.isFinite(expires) && expires > nowMs;
  });

  const ownConnections = connectionsForMinecraftAccounts(active, input.links);
  const sharedServers: SharedServerHistory[] = [];
  for (const server of input.config.trackedServers) {
    if (!canViewServerHistory(input.session, server)) continue;
    const connections = active
      .filter((connection) => connection.serverId === server.id)
      .sort((a, b) => Date.parse(b.joinedAt) - Date.parse(a.joinedAt));
    sharedServers.push({ server, connections });
  }

  return { ownConnections, sharedServers };
}
