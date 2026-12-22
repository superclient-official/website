import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "sc_session";
export const OAUTH_STATE_COOKIE = "sc_oauth_state";
export const OAUTH_NEXT_COOKIE = "sc_oauth_next";

/** Seven days. */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;
/** Ten minutes — plenty of time to finish the Discord consent screen. */
export const OAUTH_COOKIE_MAX_AGE = 60 * 10;

export type Session = {
  /** Discord user ID (snowflake). */
  id: string;
  username: string;
  globalName: string | null;
  avatar: string | null;
  /** True when the user is a member of the configured SuperClient Discord server. */
  inGuild: boolean;
  /** True when at least one configured admin role is present. */
  isAdmin: boolean;
  /** Issued-at and expiry, in seconds since the Unix epoch. */
  iat: number;
  exp: number;
};

type SessionClaims = Omit<Session, "iat" | "exp">;

function encode(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSession(value: unknown): value is Session {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    value.id.length > 0 &&
    typeof value.username === "string" &&
    value.username.length > 0 &&
    (value.globalName === null || typeof value.globalName === "string") &&
    (value.avatar === null || typeof value.avatar === "string") &&
    typeof value.inGuild === "boolean" &&
    typeof value.isAdmin === "boolean" &&
    typeof value.iat === "number" &&
    Number.isFinite(value.iat) &&
    typeof value.exp === "number" &&
    Number.isFinite(value.exp)
  );
}

/**
 * Creates a compact, HMAC-SHA256 signed session token: `payload.signature`.
 * The payload is readable by the client, but cannot be changed without the secret.
 */
export function createSessionToken(
  claims: SessionClaims,
  secret: string,
  options: { now?: number; maxAge?: number } = {},
): string {
  if (!secret) throw new Error("A session secret is required.");
  const now = options.now ?? Math.floor(Date.now() / 1000);
  const maxAge = options.maxAge ?? SESSION_MAX_AGE;
  const payload: Session = { ...claims, iat: now, exp: now + maxAge };
  const encoded = encode(JSON.stringify(payload));
  return `${encoded}.${sign(encoded, secret)}`;
}

/** Returns the session if the signature is valid, the token is unexpired and the shape is correct. */
export function verifySessionToken(
  token: string | undefined | null,
  secret: string,
  options: { now?: number } = {},
): Session | null {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expected = Buffer.from(sign(encoded, secret), "base64url");
  let provided: Buffer;
  try {
    provided = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null;

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!isSession(decoded)) return null;

  const now = options.now ?? Math.floor(Date.now() / 1000);
  if (decoded.exp <= now) return null;
  return decoded;
}

/**
 * Only allow same-origin relative paths as post-login destinations.
 * Blocks absolute URLs, protocol-relative URLs and backslash tricks.
 */
export function safeNextPath(input: string | null | undefined, fallback = "/admin"): string {
  if (typeof input !== "string") return fallback;
  const value = input.trim();
  if (!value || value.length > 512) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return fallback;
  return value;
}
