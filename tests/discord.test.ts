import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAuthorizeUrl,
  DISCORD_AUTHORIZE_URL,
  DISCORD_OAUTH_SCOPES,
  exchangeCode,
  fetchDiscordMember,
  fetchDiscordUser,
  hasAdminRole,
  type FetchLike,
} from "../lib/discord";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("builds a Discord authorize URL with the expected scopes and state", () => {
  const url = new URL(
    buildAuthorizeUrl({
      clientId: "123",
      redirectUri: "https://www.superclient.org/api/auth/callback/discord",
      state: "state-value",
    }),
  );
  assert.equal(`${url.origin}${url.pathname}`, DISCORD_AUTHORIZE_URL);
  assert.equal(url.searchParams.get("client_id"), "123");
  assert.equal(url.searchParams.get("response_type"), "code");
  assert.equal(url.searchParams.get("redirect_uri"), "https://www.superclient.org/api/auth/callback/discord");
  assert.equal(url.searchParams.get("scope"), DISCORD_OAUTH_SCOPES.join(" "));
  assert.equal(url.searchParams.get("state"), "state-value");
  assert.equal(url.searchParams.get("prompt"), "consent");
});

test("exchanges an authorization code for a token", async () => {
  let capturedUrl = "";
  let capturedInit: RequestInit | undefined;
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedInit = init;
    return jsonResponse({ access_token: "access-123", token_type: "Bearer" });
  }) as FetchLike;

  const token = await exchangeCode({
    clientId: "client-id",
    clientSecret: "client-secret",
    code: "auth-code",
    redirectUri: "https://www.superclient.org/api/auth/callback/discord",
    fetchImpl,
  });

  assert.equal(token, "access-123");
  assert.equal(capturedUrl, "https://discord.com/api/oauth2/token");
  assert.equal(capturedInit?.method, "POST");
  const body = capturedInit?.body as URLSearchParams;
  assert.equal(body.get("grant_type"), "authorization_code");
  assert.equal(body.get("client_id"), "client-id");
  assert.equal(body.get("client_secret"), "client-secret");
  assert.equal(body.get("code"), "auth-code");
});

test("fails loudly when Discord rejects the token exchange", async () => {
  const fetchImpl = (async () => jsonResponse({ error: "invalid_grant" }, 400)) as FetchLike;
  await assert.rejects(
    exchangeCode({
      clientId: "id",
      clientSecret: "secret",
      code: "bad",
      redirectUri: "https://www.superclient.org/api/auth/callback/discord",
      fetchImpl,
    }),
    /status 400/,
  );
});

test("reads the Discord profile and guild roles", async () => {
  const fetchImpl = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/users/@me")) {
      return jsonResponse({ id: "42", username: "matu", global_name: "Matu", avatar: "hash" });
    }
    return jsonResponse({ roles: ["111", 5, "222"] });
  }) as FetchLike;

  const user = await fetchDiscordUser("token", fetchImpl);
  assert.equal(user.global_name, "Matu");

  const member = await fetchDiscordMember("token", "999", fetchImpl);
  assert.deepEqual(member, { roles: ["111", "222"] });
});

test("treats missing guild membership as no roles instead of throwing", async () => {
  for (const status of [403, 404]) {
    const fetchImpl = (async () => jsonResponse({ message: "Missing Access" }, status)) as FetchLike;
    const member = await fetchDiscordMember("token", "999", fetchImpl);
    assert.equal(member, null);
  }

  const failing = (async () => jsonResponse({ message: "boom" }, 500)) as FetchLike;
  await assert.rejects(fetchDiscordMember("token", "999", failing), /status 500/);
});

test("grants admin only for a configured role ID", () => {
  assert.equal(hasAdminRole(["111", "222"], ["222", "333"]), true);
  assert.equal(hasAdminRole(["111", "222"], ["333"]), false);
  assert.equal(hasAdminRole(["111"], []), false);
  assert.equal(hasAdminRole([], ["111"]), false);
});
