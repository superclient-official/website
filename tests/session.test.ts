import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import {
  createSessionToken,
  safeNextPath,
  SESSION_MAX_AGE,
  verifySessionToken,
  type Session,
} from "../lib/session";

const secret = "test-secret-that-is-definitely-long-enough-123456";
const claims = {
  id: "123456789012345678",
  username: "matu",
  globalName: "Matu",
  avatar: "abc123",
  inGuild: true,
  isAdmin: true,
};

test("creates and verifies a signed session round-trip", () => {
  const token = createSessionToken(claims, secret, { now: 1_700_000_000, maxAge: 3600 });
  const session = verifySessionToken(token, secret, { now: 1_700_000_100 });
  assert.ok(session);
  assert.equal(session.id, claims.id);
  assert.equal(session.username, "matu");
  assert.equal(session.globalName, "Matu");
  assert.equal(session.isAdmin, true);
  assert.equal(session.inGuild, true);
  assert.equal(session.iat, 1_700_000_000);
  assert.equal(session.exp, 1_700_003_600);
});

test("uses a seven day default lifetime", () => {
  const token = createSessionToken(claims, secret, { now: 100 });
  const session = verifySessionToken(token, secret, { now: 100 });
  assert.equal(session?.exp, 100 + SESSION_MAX_AGE);
});

test("rejects tampered payloads, wrong secrets and expired tokens", () => {
  const token = createSessionToken(claims, secret, { now: 1_700_000_000, maxAge: 60 });
  const [payload, signature] = token.split(".");

  const forgedPayload: Session = {
    ...claims,
    isAdmin: false,
    iat: 1_700_000_000,
    exp: 1_700_000_060,
  };
  const forged = `${Buffer.from(JSON.stringify(forgedPayload)).toString("base64url")}.${signature}`;
  assert.equal(verifySessionToken(forged, secret, { now: 1_700_000_010 }), null);
  assert.equal(verifySessionToken(token, `${secret}-different`, { now: 1_700_000_010 }), null);
  assert.equal(verifySessionToken(`${payload}.`, secret, { now: 1_700_000_010 }), null);
  assert.equal(verifySessionToken("not-a-token", secret, { now: 1_700_000_010 }), null);
  assert.equal(verifySessionToken(undefined, secret, { now: 1_700_000_010 }), null);
  assert.equal(verifySessionToken(token, secret, { now: 1_700_000_000 + 60 }), null);
});

test("rejects structurally invalid signed payloads", () => {
  const bad = Buffer.from(JSON.stringify({ id: "1" })).toString("base64url");
  // Signing a malformed payload with the real secret must still fail shape validation.
  const sig = createHmac("sha256", secret).update(bad).digest("base64url");
  assert.equal(verifySessionToken(`${bad}.${sig}`, secret, { now: 10 }), null);
});

test("safeNextPath allows only same-origin relative paths", () => {
  assert.equal(safeNextPath("/admin"), "/admin");
  assert.equal(safeNextPath("/docs?tab=modules#top"), "/docs?tab=modules#top");
  assert.equal(safeNextPath("https://evil.example/admin"), "/admin");
  assert.equal(safeNextPath("//evil.example/admin"), "/admin");
  assert.equal(safeNextPath("/\\evil.example"), "/admin");
  assert.equal(safeNextPath("javascript:alert(1)"), "/admin");
  assert.equal(safeNextPath(""), "/admin");
  assert.equal(safeNextPath(null), "/admin");
  assert.equal(safeNextPath(undefined, "/"), "/");
  assert.equal(safeNextPath("/" + "a".repeat(600)), "/admin");
});
