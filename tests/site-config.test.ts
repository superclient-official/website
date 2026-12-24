import assert from "node:assert/strict";
import test from "node:test";
import {
  ConfigValidationError,
  configFromStored,
  DEFAULT_SITE_CONFIG,
  findTrackedServer,
  isDiscordWebhookUrl,
  normalizeHost,
  parseServerAddress,
  publicSiteConfig,
  validateSiteConfigInput,
  type SiteConfig,
} from "../lib/config-schema";
import {
  buildJoinWebhookPayload,
  decisionForTrackedServer,
  formatServerAddress,
  postDiscordWebhook,
} from "../lib/tracked";

const webhook = "https://discord.com/api/webhooks/123456789012345678/abcdefGHIJKLmnop-qrstuvwxyz";

test("parses server addresses with and without ports", () => {
  assert.deepEqual(parseServerAddress("Play.Example.com"), { host: "play.example.com", port: null });
  assert.deepEqual(parseServerAddress(" play.example.com:25565 "), { host: "play.example.com", port: 25565 });
  assert.deepEqual(parseServerAddress("https://play.example.com:25566/path"), {
    host: "play.example.com",
    port: 25566,
  });
  assert.deepEqual(parseServerAddress("play.example.com."), { host: "play.example.com", port: null });
  assert.equal(normalizeHost("  MC.Example.COM.  "), "mc.example.com");
});

test("rejects invalid addresses and ports", () => {
  assert.throws(() => parseServerAddress(""), ConfigValidationError);
  assert.throws(() => parseServerAddress("not a host"), ConfigValidationError);
  assert.throws(() => parseServerAddress("bad..host"), ConfigValidationError);
  assert.throws(() => parseServerAddress("play.example.com:99999"), ConfigValidationError);
  assert.throws(() => parseServerAddress("play.example.com:0"), ConfigValidationError);
});

test("recognises Discord webhook URLs only", () => {
  assert.equal(isDiscordWebhookUrl(webhook), true);
  assert.equal(isDiscordWebhookUrl("https://canary.discord.com/api/webhooks/1/token"), true);
  assert.equal(isDiscordWebhookUrl("http://discord.com/api/webhooks/1/token"), false);
  assert.equal(isDiscordWebhookUrl("https://evil.example.com/api/webhooks/1/token"), false);
  assert.equal(isDiscordWebhookUrl("https://discord.com/api/webhooks/notanid/token"), false);
  assert.equal(isDiscordWebhookUrl(""), false);
});

test("validates and normalizes a full config payload", () => {
  const config = validateSiteConfigInput({
    version: " 1.2.0-beta ",
    moduleCount: "42",
    categoryCount: 5,
    trackedServers: [
      { id: "a", host: "Play.Example.com", port: "", action: "cancel", note: "  no thanks  " },
      { id: "a", host: "mc.example.org:25565", action: "webhook", webhookUrl: ` ${webhook} ` },
      { id: "c", host: "quiet.example.net", port: 25565, action: "none", webhookUrl: "https://ignored.example" },
    ],
  });

  assert.equal(config.version, "1.2.0-beta");
  assert.equal(config.moduleCount, 42);
  assert.equal(config.categoryCount, 5);
  assert.equal(config.trackedServers.length, 3);

  const [cancel, notify, none] = config.trackedServers;
  assert.equal(cancel.host, "play.example.com");
  assert.equal(cancel.port, null);
  assert.equal(cancel.action, "cancel");
  assert.equal(cancel.webhookUrl, "");
  assert.equal(cancel.note, "no thanks");

  assert.equal(notify.host, "mc.example.org");
  assert.equal(notify.port, 25565);
  assert.equal(notify.action, "webhook");
  assert.equal(notify.webhookUrl, webhook);
  // Duplicate ids are replaced with a fresh unique id.
  assert.notEqual(notify.id, cancel.id);

  assert.equal(none.port, 25565);
  assert.equal(none.webhookUrl, "");
});

test("rejects invalid config payloads", () => {
  const base = { version: "1.0.0", moduleCount: 35, categoryCount: 4, trackedServers: [] };
  assert.throws(() => validateSiteConfigInput({ ...base, version: "" }), ConfigValidationError);
  assert.throws(() => validateSiteConfigInput({ ...base, version: "1.0.0 <script>" }), ConfigValidationError);
  assert.throws(() => validateSiteConfigInput({ ...base, moduleCount: 0 }), ConfigValidationError);
  assert.throws(() => validateSiteConfigInput({ ...base, moduleCount: 1.5 }), ConfigValidationError);
  assert.throws(() => validateSiteConfigInput({ ...base, categoryCount: 1000 }), ConfigValidationError);
  assert.throws(
    () =>
      validateSiteConfigInput({
        ...base,
        trackedServers: [{ host: "play.example.com", action: "webhook", webhookUrl: "" }],
      }),
    /webhook URL/,
  );
  assert.throws(
    () =>
      validateSiteConfigInput({
        ...base,
        trackedServers: [{ host: "play.example.com", action: "webhook", webhookUrl: "https://example.com/hook" }],
      }),
    /Discord webhook/,
  );
  assert.throws(
    () =>
      validateSiteConfigInput({
        ...base,
        trackedServers: [
          { host: "play.example.com", action: "none" },
          { host: "PLAY.example.com", action: "cancel" },
        ],
      }),
    /Duplicate tracked server/,
  );
  assert.throws(
    () => validateSiteConfigInput({ ...base, trackedServers: [{ host: "play.example.com", action: "explode" }] }),
    ConfigValidationError,
  );
});

test("matches tracked servers by host and prefers exact port rules", () => {
  const servers: SiteConfig["trackedServers"] = [
    { id: "1", host: "play.example.com", port: null, action: "cancel", webhookUrl: "", note: "", viewers: [] },
    { id: "2", host: "play.example.com", port: 25565, action: "webhook", webhookUrl: webhook, note: "", viewers: [] },
    { id: "3", host: "mc.example.org", port: 25565, action: "none", webhookUrl: "", note: "", viewers: [] },
  ];

  assert.equal(findTrackedServer(servers, "PLAY.EXAMPLE.COM", 25565)?.id, "2");
  assert.equal(findTrackedServer(servers, "play.example.com", 12345)?.id, "1");
  assert.equal(findTrackedServer(servers, "mc.example.org", 25565)?.id, "3");
  assert.equal(findTrackedServer(servers, "mc.example.org", 12345), null);
  assert.equal(findTrackedServer(servers, "unknown.example.com", 25565), null);
});

test("public config strips webhook URLs and notes", () => {
  const config: SiteConfig = {
    ...DEFAULT_SITE_CONFIG,
    trackedServers: [
      { id: "1", host: "play.example.com", port: 25565, action: "webhook", webhookUrl: webhook, note: "secret note", viewers: ["111111111111111111"] },
    ],
    updatedAt: "2026-12-23T12:00:00.000Z",
    updatedBy: "matu",
  };
  const publicConfig = publicSiteConfig(config);
  assert.deepEqual(publicConfig.trackedServers, [
    { host: "play.example.com", port: 25565, action: "webhook" },
  ]);
  assert.equal(JSON.stringify(publicConfig).includes("webhooks"), false);
  assert.equal(JSON.stringify(publicConfig).includes("secret note"), false);
  assert.equal(JSON.stringify(publicConfig).includes("matu"), false);
  // Viewer grants are private too.
  assert.equal(JSON.stringify(publicConfig).includes("111111111111111111"), false);
});

test("validates tracked-server history viewers", () => {
  const base = { version: "1.0.0", moduleCount: 35, categoryCount: 4 };
  const ok = validateSiteConfigInput({
    ...base,
    trackedServers: [
      { host: "play.example.com", action: "none", viewers: "111111111111111111, 222222222222222222 111111111111111111" },
      { host: "mc.example.org", action: "cancel", viewers: ["333333333333333333"] },
    ],
  });
  assert.deepEqual(ok.trackedServers[0].viewers, ["111111111111111111", "222222222222222222"]);
  assert.deepEqual(ok.trackedServers[1].viewers, ["333333333333333333"]);

  // Older stored configs without viewers default to an empty list.
  const legacy = configFromStored({
    version: "1.0.0",
    moduleCount: 35,
    categoryCount: 4,
    trackedServers: [{ host: "play.example.com", action: "none" }],
  });
  assert.deepEqual(legacy.trackedServers[0].viewers, []);

  assert.throws(
    () =>
      validateSiteConfigInput({
        ...base,
        trackedServers: [{ host: "play.example.com", action: "none", viewers: ["not-a-discord-id"] }],
      }),
    /Discord user IDs/,
  );
  assert.throws(
    () =>
      validateSiteConfigInput({
        ...base,
        trackedServers: [
          {
            host: "play.example.com",
            action: "none",
            viewers: Array.from({ length: 26 }, (_, i) => String(100000000000000000n + BigInt(i))),
          },
        ],
      }),
    /at most 25/,
  );
});

test("rebuilds a stored config and keeps timestamps", () => {
  const config = configFromStored({
    version: "2.0.0",
    moduleCount: 40,
    categoryCount: 6,
    trackedServers: [{ host: "play.example.com", action: "cancel" }],
    updatedAt: "2026-12-23T12:00:00.000Z",
    updatedBy: "matu",
  });
  assert.equal(config.version, "2.0.0");
  assert.equal(config.trackedServers[0].action, "cancel");
  assert.equal(config.updatedAt, "2026-12-23T12:00:00.000Z");
  assert.equal(config.updatedBy, "matu");
});

test("builds join decisions and webhook payloads", () => {
  const tracked = { id: "1", host: "play.example.com", port: 25565, action: "cancel" as const, webhookUrl: "", note: "", viewers: [] };
  assert.equal(decisionForTrackedServer(null).tracked, false);
  assert.equal(decisionForTrackedServer(null).action, "none");
  assert.match(decisionForTrackedServer(null).message, /can connect/i);
  assert.equal(decisionForTrackedServer(tracked).action, "cancel");
  assert.match(decisionForTrackedServer(tracked).message, /cancelled/i);

  const payload = buildJoinWebhookPayload({
    playerName: "Matu",
    playerUuid: "00000000-0000-0000-0000-000000000000",
    serverHost: "play.example.com",
    serverPort: 25565,
    note: "watched",
    timestamp: "2026-12-23T12:00:00.000Z",
  });
  assert.equal(payload.username, "SuperClient");
  assert.deepEqual(payload.allowed_mentions, { parse: [] });
  assert.equal(payload.embeds[0].title, "Tracked server joined");
  assert.equal(payload.embeds[0].timestamp, "2026-12-23T12:00:00.000Z");
  const fields = Object.fromEntries(payload.embeds[0].fields.map((field) => [field.name, field.value]));
  assert.equal(fields.Player, "Matu");
  assert.equal(fields.Server, "play.example.com:25565");
  assert.equal(fields.Note, "watched");
  assert.equal(formatServerAddress("play.example.com", null), "play.example.com");
});

test("posts webhooks safely and reports failures", async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const okFetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    return new Response(null, { status: 204 });
  }) as typeof fetch;

  assert.equal(await postDiscordWebhook(webhook, { content: "hi" }, okFetch), true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init?.method, "POST");

  assert.equal(await postDiscordWebhook("https://evil.example.com/hook", { content: "hi" }, okFetch), false);
  assert.equal(calls.length, 1);

  const failingFetch = (async () => {
    throw new Error("network down");
  }) as typeof fetch;
  assert.equal(await postDiscordWebhook(webhook, { content: "hi" }, failingFetch), false);
});
