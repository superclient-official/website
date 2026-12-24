import assert from "node:assert/strict";
import test from "node:test";
import type { TrackedServer } from "../lib/config-schema";
import {
  buildConnectionRecord,
  CONNECTION_RETENTION_DAYS,
  CONNECTION_RETENTION_MS,
  connectionGroupKey,
  isConnectionActive,
  summarizeConnections,
  type TrackedConnection,
} from "../lib/connections-schema";

const NOW = Date.parse("2026-12-23T12:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

const tracked: TrackedServer = {
  id: "srv_1",
  host: "play.example.com",
  port: 25565,
  action: "webhook",
  webhookUrl: "https://discord.com/api/webhooks/1/token",
  note: "",
  viewers: [],
};

function connection(overrides: Partial<TrackedConnection>): TrackedConnection {
  return {
    id: "conn_1",
    serverId: "srv_1",
    host: "play.example.com",
    port: 25565,
    action: "webhook",
    playerName: "Matu",
    playerUuid: "uuid-1",
    joinedAt: new Date(NOW).toISOString(),
    expiresAt: new Date(NOW + CONNECTION_RETENTION_MS).toISOString(),
    notified: true,
    ...overrides,
  };
}

test("retention window is one week", () => {
  assert.equal(CONNECTION_RETENTION_DAYS, 7);
  assert.equal(CONNECTION_RETENTION_MS, 7 * DAY_MS);
});

test("builds a connection record that expires in seven days", () => {
  const record = buildConnectionRecord({
    server: tracked,
    host: "PLAY.example.com",
    port: 25565,
    playerName: "  Matu  ",
    playerUuid: " uuid-1 ",
    notified: true,
    now: NOW,
  });

  assert.ok(record.id);
  assert.equal(record.serverId, "srv_1");
  assert.equal(record.playerName, "Matu");
  assert.equal(record.playerUuid, "uuid-1");
  assert.equal(record.notified, true);
  assert.equal(record.joinedAt, "2026-12-23T12:00:00.000Z");
  assert.equal(record.expiresAt, new Date(NOW + 7 * DAY_MS).toISOString());
});

test("handles missing player details and non-webhook rules", () => {
  const silent = { ...tracked, action: "none" as const };
  const record = buildConnectionRecord({
    server: silent,
    host: tracked.host,
    port: tracked.port,
    playerName: "   ",
    playerUuid: "",
    notified: false,
    now: NOW,
  });
  assert.equal(record.playerName, "Unknown player");
  assert.equal(record.playerUuid, "");
  assert.equal(record.notified, null);
});

test("recognises active and expired connections", () => {
  const active = connection({ expiresAt: new Date(NOW + 1000).toISOString() });
  assert.equal(isConnectionActive(active, NOW), true);
  const expired = connection({ expiresAt: new Date(NOW - 1000).toISOString() });
  assert.equal(isConnectionActive(expired, NOW), false);
  assert.equal(isConnectionActive(active, NOW + 2000), false);
  assert.equal(isConnectionActive(connection({ expiresAt: "not-a-date" }), NOW), false);
});

test("groups connections by current server id or by removed-rule key", () => {
  assert.equal(connectionGroupKey(connection({}), [tracked]), "srv_1");
  assert.equal(connectionGroupKey(connection({}), []), "unlisted:play.example.com:25565");
  assert.equal(
    connectionGroupKey(connection({ serverId: null, port: null }), [tracked]),
    "unlisted:play.example.com:*",
  );
});

test("summarises active joins for every tracked server, including zero joins", () => {
  const idle: TrackedServer = { ...tracked, id: "srv_2", host: "idle.example.com", action: "none" };
  const connections: TrackedConnection[] = [
    connection({ id: "c1", joinedAt: new Date(NOW - 2 * DAY_MS).toISOString() }),
    connection({ id: "c2", joinedAt: new Date(NOW - DAY_MS).toISOString(), playerName: "Alex" }),
    // Expired: must not be counted.
    connection({
      id: "c3",
      joinedAt: new Date(NOW - 8 * DAY_MS).toISOString(),
      expiresAt: new Date(NOW - DAY_MS).toISOString(),
    }),
    // Rule was removed: grouped separately.
    connection({
      id: "c4",
      serverId: "gone",
      host: "old.example.com",
      port: null,
      action: "cancel",
      joinedAt: new Date(NOW - 3 * DAY_MS).toISOString(),
    }),
    connection({
      id: "c5",
      serverId: "gone",
      host: "old.example.com",
      port: null,
      action: "cancel",
      joinedAt: new Date(NOW - 4 * DAY_MS).toISOString(),
    }),
  ];

  const summaries = summarizeConnections([tracked, idle], connections, NOW);
  assert.equal(summaries.length, 3);

  const active = summaries.find((summary) => summary.key === "srv_1");
  assert.ok(active);
  assert.equal(active.total, 2);
  assert.equal(active.lastJoinedAt, new Date(NOW - DAY_MS).toISOString());
  assert.equal(active.unlisted, false);

  const noJoins = summaries.find((summary) => summary.key === "srv_2");
  assert.ok(noJoins);
  assert.equal(noJoins.total, 0);
  assert.equal(noJoins.lastJoinedAt, null);

  const removed = summaries.find((summary) => summary.key === "unlisted:old.example.com:*");
  assert.ok(removed);
  assert.equal(removed.total, 2);
  assert.equal(removed.unlisted, true);
  assert.equal(removed.lastJoinedAt, new Date(NOW - 3 * DAY_MS).toISOString());
});
