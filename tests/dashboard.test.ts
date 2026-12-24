import assert from "node:assert/strict";
import test from "node:test";
import {
  buildMinecraftLink,
  connectionsForMinecraftAccounts,
  formatMinecraftUuid,
  generateLinkCode,
  LINK_CODE_ALPHABET,
  MAX_LINKED_ACCOUNTS_PER_DISCORD,
  normalizeLinkCode,
  normalizeMinecraftName,
  normalizeMinecraftUuid,
  type MinecraftLink,
} from "../lib/account-links-schema";
import {
  claimLinkCode,
  createLinkCode,
  LINK_CODES_COLLECTION,
  listLinks,
  unlinkMinecraft,
} from "../lib/account-links";
import { buildDashboardHistory, canViewServerHistory } from "../lib/dashboard-schema";
import { DEFAULT_SITE_CONFIG, type TrackedServer } from "../lib/config-schema";
import { buildConnectionRecord, type TrackedConnection } from "../lib/connections-schema";

const NOW = Date.parse("2026-12-23T12:00:00.000Z");
const DISCORD_A = "111111111111111111";
const DISCORD_B = "222222222222222222";
const UUID_1 = "11111111-1111-1111-1111-111111111111";
const UUID_2 = "22222222-2222-2222-2222-222222222222";

test("normalizes Minecraft UUIDs and usernames", () => {
  assert.equal(normalizeMinecraftUuid(UUID_1.toUpperCase()), UUID_1.replace(/-/g, ""));
  assert.equal(normalizeMinecraftUuid("not-a-uuid"), "");
  assert.equal(formatMinecraftUuid(UUID_1.replace(/-/g, "").toUpperCase()), UUID_1);
  assert.equal(normalizeMinecraftName("  Matu\u0000  "), "Matu");
  assert.equal(normalizeMinecraftName("   "), "");
  assert.equal(normalizeMinecraftName("x".repeat(40)).length, 32);
});

test("generates and normalizes one-time link codes", () => {
  const code = generateLinkCode();
  assert.match(code, /^SC-[A-Z2-9]{8}$/);
  assert.ok([...code.slice(3)].every((char) => LINK_CODE_ALPHABET.includes(char)));
  assert.equal(normalizeLinkCode(code.toLowerCase()), code);
  assert.equal(normalizeLinkCode(code.replace("-", " ").replace("SC", "sc")), code);
  assert.equal(normalizeLinkCode(` ${code.slice(3)} `), code);
  assert.equal(normalizeLinkCode("SC-00000000"), null);
  assert.equal(normalizeLinkCode("SC-SHORT"), null);
  assert.equal(normalizeLinkCode(""), null);
});

test("builds Minecraft links from client-reported fields", () => {
  const built = buildMinecraftLink({
    discordId: DISCORD_A,
    playerName: "  Matu ",
    playerUuid: UUID_1,
    now: NOW,
  });
  assert.equal(built.ok, true);
  if (!built.ok) return;
  assert.equal(built.link.discordId, DISCORD_A);
  assert.equal(built.link.minecraftName, "Matu");
  assert.equal(built.link.minecraftUuid, UUID_1.replace(/-/g, ""));
  assert.equal(built.link.linkedAt, new Date(NOW).toISOString());

  assert.equal(buildMinecraftLink({ discordId: "nope", playerName: "Matu", playerUuid: UUID_1 }).ok, false);
  assert.equal(buildMinecraftLink({ discordId: DISCORD_A, playerName: "", playerUuid: UUID_1 }).ok, false);
  assert.equal(buildMinecraftLink({ discordId: DISCORD_A, playerName: "Matu", playerUuid: "" }).ok, false);
});

test("scopes connections to a player's linked accounts", () => {
  const links: MinecraftLink[] = [
    { id: "l1", discordId: DISCORD_A, minecraftName: "Matu", minecraftUuid: UUID_1.replace(/-/g, ""), linkedAt: "" },
  ];
  const connections = [
    { playerName: "Matu", playerUuid: UUID_1 },
    { playerName: "Other", playerUuid: UUID_2 },
    { playerName: "Dashed", playerUuid: UUID_1.toUpperCase() },
  ];
  assert.deepEqual(
    connectionsForMinecraftAccounts(connections, links).map((entry) => entry.playerName),
    ["Matu", "Dashed"],
  );
  assert.deepEqual(connectionsForMinecraftAccounts(connections, []), []);
});

function servers(): TrackedServer[] {
  return [
    { id: "srv_1", host: "one.example.com", port: 25565, action: "webhook", webhookUrl: "https://discord.com/api/webhooks/1/token", note: "", viewers: [DISCORD_B] },
    { id: "srv_2", host: "two.example.com", port: null, action: "none", webhookUrl: "", note: "shared", viewers: [] },
  ];
}

function join(server: TrackedServer, overrides: Partial<TrackedConnection> & { playerUuid: string }): TrackedConnection {
  return {
    ...buildConnectionRecord({
      server,
      host: server.host,
      port: server.port ?? 25565,
      playerName: "Player",
      playerUuid: overrides.playerUuid,
      notified: false,
      now: NOW,
    }),
    ...overrides,
  };
}

test("builds dashboard history with own joins and viewer-scoped shared servers", () => {
  const [one, two] = servers();
  const connections = [
    join(one, { id: "c1", playerName: "Matu", playerUuid: UUID_1, joinedAt: new Date(NOW - 1000).toISOString() }),
    join(one, { id: "c2", playerName: "Other", playerUuid: UUID_2, joinedAt: new Date(NOW - 5000).toISOString() }),
    join(two, { id: "c3", playerName: "Matu", playerUuid: UUID_1, joinedAt: new Date(NOW - 2000).toISOString() }),
    // Expired join: must never show up.
    join(one, { id: "c4", playerName: "Old", playerUuid: UUID_2, expiresAt: new Date(NOW - 1).toISOString() }),
  ];
  const links: MinecraftLink[] = [
    { id: "l1", discordId: DISCORD_A, minecraftName: "Matu", minecraftUuid: UUID_1.replace(/-/g, ""), linkedAt: "" },
  ];
  const config = { ...DEFAULT_SITE_CONFIG, trackedServers: [one, two] };

  // A regular user without viewer grants only sees their own joins.
  const plain = buildDashboardHistory({
    session: { id: DISCORD_A, isAdmin: false },
    config,
    links,
    connections,
    nowMs: NOW,
  });
  assert.deepEqual(plain.ownConnections.map((entry) => entry.id), ["c1", "c3"]);
  assert.equal(plain.sharedServers.length, 0);

  // A viewer for srv_1 sees that server's full history, not srv_2.
  const viewer = buildDashboardHistory({
    session: { id: DISCORD_B, isAdmin: false },
    config,
    links: [],
    connections,
    nowMs: NOW,
  });
  assert.equal(viewer.sharedServers.length, 1);
  assert.equal(viewer.sharedServers[0].server.id, "srv_1");
  assert.deepEqual(viewer.sharedServers[0].connections.map((entry) => entry.id), ["c1", "c2"]);
  assert.equal(viewer.ownConnections.length, 0);

  // Admins can view every tracked server.
  const admin = buildDashboardHistory({
    session: { id: DISCORD_A, isAdmin: true },
    config,
    links: [],
    connections,
    nowMs: NOW,
  });
  assert.deepEqual(admin.sharedServers.map((entry) => entry.server.id), ["srv_1", "srv_2"]);

  assert.equal(canViewServerHistory({ id: DISCORD_B, isAdmin: false }, one), true);
  assert.equal(canViewServerHistory({ id: DISCORD_A, isAdmin: false }, one), false);
  assert.equal(canViewServerHistory({ id: DISCORD_A, isAdmin: true }, one), true);
});

test("link codes are one-time, expire, and support many Minecraft accounts per Discord user", async () => {
  const first = await createLinkCode(DISCORD_A);
  assert.match(first.code, /^SC-[A-Z2-9]{8}$/);
  assert.ok(first.ttlSeconds > 0);

  const created = await createLinkCode(DISCORD_A);
  const claimed = await claimLinkCode({ code: created.code, playerName: "Matu", playerUuid: UUID_1 });
  assert.equal(claimed.ok, true);
  if (claimed.ok) {
    assert.equal(claimed.link.discordId, DISCORD_A);
    assert.equal(claimed.link.minecraftUuid, UUID_1.replace(/-/g, ""));
  }

  // The same code cannot be used twice.
  const replay = await claimLinkCode({ code: created.code, playerName: "Matu", playerUuid: UUID_1 });
  assert.equal(replay.ok, false);

  // A second Minecraft account can be linked to the same Discord account.
  const secondCode = await createLinkCode(DISCORD_A);
  const secondClaim = await claimLinkCode({ code: secondCode.code, playerName: "Alt", playerUuid: UUID_2 });
  assert.equal(secondClaim.ok, true);

  const listed = await listLinks(DISCORD_A);
  assert.deepEqual(
    listed.links.map((link) => link.minecraftName).sort(),
    ["Alt", "Matu"],
  );

  // Listing is scoped to the Discord user and unlinking is owner-only.
  assert.equal((await listLinks(DISCORD_B)).links.length, 0);
  const matu = listed.links.find((link) => link.minecraftName === "Matu")!;
  assert.equal((await unlinkMinecraft(DISCORD_B, matu.id)).removed, false);
  assert.equal((await unlinkMinecraft(DISCORD_A, matu.id)).removed, true);
  assert.deepEqual((await listLinks(DISCORD_A)).links.map((link) => link.minecraftName), ["Alt"]);
});

test("moving a Minecraft account to another Discord user transfers ownership", async () => {
  const codeA = await createLinkCode(DISCORD_A);
  const uuid = "33333333-3333-3333-3333-333333333333";
  const first = await claimLinkCode({ code: codeA.code, playerName: "Mover", playerUuid: uuid });
  assert.equal(first.ok, true);

  const codeB = await createLinkCode(DISCORD_B);
  const moved = await claimLinkCode({ code: codeB.code, playerName: "Mover", playerUuid: uuid });
  assert.equal(moved.ok, true);
  if (moved.ok) assert.match(moved.message, /Moved/i);

  assert.equal((await listLinks(DISCORD_A)).links.some((link) => link.minecraftName === "Mover"), false);
  assert.equal((await listLinks(DISCORD_B)).links.some((link) => link.minecraftName === "Mover"), true);
});

test("new link codes replace the previous code for the same Discord user", async () => {
  const oldCode = await createLinkCode(DISCORD_A);
  const freshCode = await createLinkCode(DISCORD_A);
  assert.notEqual(oldCode.code, freshCode.code);
  const stale = await claimLinkCode({ code: oldCode.code, playerName: "Matu", playerUuid: UUID_1 });
  assert.equal(stale.ok, false);
});

test("caps linked Minecraft accounts per Discord user", async () => {
  const discordId = "444444444444444444";
  for (let index = 0; index < MAX_LINKED_ACCOUNTS_PER_DISCORD; index += 1) {
    const uuid = `aaaaaaaa-aaaa-aaaa-aaaa-${String(index).padStart(12, "0")}`;
    const code = await createLinkCode(discordId);
    const result = await claimLinkCode({ code: code.code, playerName: `Alt${index}`, playerUuid: uuid });
    assert.equal(result.ok, true, `link ${index} should succeed`);
  }
  const extraCode = await createLinkCode(discordId);
  const extra = await claimLinkCode({
    code: extraCode.code,
    playerName: "TooMany",
    playerUuid: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
  });
  assert.equal(extra.ok, false);
  if (!extra.ok) assert.match(extra.message, /already has 10 linked Minecraft accounts/);
});

test("collection names stay explicit", () => {
  assert.equal(LINK_CODES_COLLECTION, "link_codes");
});
