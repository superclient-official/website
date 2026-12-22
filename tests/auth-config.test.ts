import assert from "node:assert/strict";
import test from "node:test";
import { readAuthState, resolveSessionSecret } from "../lib/auth-config";

const fullEnv = {
  DISCORD_CLIENT_ID: "123",
  DISCORD_CLIENT_SECRET: "secret",
  DISCORD_GUILD_ID: "999",
  DISCORD_ADMIN_ROLE_IDS: "111, 222,,",
  DISCORD_ADMIN_ROLE_LABEL: "Site Admin",
  SESSION_SECRET: "a".repeat(40),
  APP_URL: "https://www.superclient.org/some/path",
};

test("reports every missing setting for an empty environment", () => {
  const state = readAuthState({});
  assert.equal(state.config, null);
  assert.deepEqual(state.missing, [
    "DISCORD_CLIENT_ID",
    "DISCORD_CLIENT_SECRET",
    "DISCORD_GUILD_ID",
    "DISCORD_ADMIN_ROLE_IDS",
    "SESSION_SECRET (at least 32 characters)",
  ]);
  assert.equal(resolveSessionSecret({}), null);
});

test("parses a complete environment and normalizes the app URL", () => {
  const state = readAuthState(fullEnv);
  assert.ok(state.config);
  assert.deepEqual(state.missing, []);
  assert.equal(state.config.guildId, "999");
  assert.deepEqual(state.config.adminRoleIds, ["111", "222"]);
  assert.equal(state.config.adminRoleLabel, "Site Admin");
  assert.equal(state.config.appUrl, "https://www.superclient.org");
  assert.equal(resolveSessionSecret(fullEnv), fullEnv.SESSION_SECRET);
});

test("fails closed when the admin role list or secret is missing", () => {
  const noRoles = readAuthState({ ...fullEnv, DISCORD_ADMIN_ROLE_IDS: " , " });
  assert.equal(noRoles.config, null);
  assert.ok(noRoles.missing.includes("DISCORD_ADMIN_ROLE_IDS"));

  const shortSecret = readAuthState({ ...fullEnv, SESSION_SECRET: "too-short" });
  assert.equal(shortSecret.config, null);
  assert.ok(shortSecret.missing.some((item) => item.startsWith("SESSION_SECRET")));
  assert.equal(resolveSessionSecret({ ...fullEnv, SESSION_SECRET: "too-short" }), null);
});

test("keeps the session secret usable when only OAuth client settings are missing", () => {
  const state = readAuthState({ SESSION_SECRET: fullEnv.SESSION_SECRET });
  assert.equal(state.config, null);
  assert.equal(resolveSessionSecret({ SESSION_SECRET: fullEnv.SESSION_SECRET }), fullEnv.SESSION_SECRET);
});

test("supports AUTH_SECRET and singular DISCORD_ADMIN_ROLE_ID as fallbacks", () => {
  const state = readAuthState({
    ...fullEnv,
    SESSION_SECRET: undefined,
    AUTH_SECRET: "b".repeat(40),
    DISCORD_ADMIN_ROLE_IDS: undefined,
    DISCORD_ADMIN_ROLE_ID: "444",
  });
  assert.ok(state.config);
  assert.deepEqual(state.config.adminRoleIds, ["444"]);
  assert.equal(state.config.sessionSecret, "b".repeat(40));
});
