/**
 * Pure helpers for linking Minecraft accounts to Discord accounts and for
 * building the signed-in dashboard's server history. No server-only imports.
 */

export const LINK_CODE_TTL_MS = 10 * 60 * 1000;
export const LINK_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const LINK_CODE_LENGTH = 8;
export const MAX_LINKED_ACCOUNTS_PER_DISCORD = 10;

export type MinecraftLink = {
  id: string;
  /** Discord user ID the Minecraft account belongs to. */
  discordId: string;
  /** Minecraft username at the time of linking. */
  minecraftName: string;
  /** Canonical Minecraft UUID: 32 lowercase hex characters, no dashes. */
  minecraftUuid: string;
  /** ISO timestamp of when the account was linked. */
  linkedAt: string;
};

export type LinkCodeRecord = {
  code: string;
  discordId: string;
  createdAt: string;
  expiresAt: string;
};

/** Normalizes a Minecraft UUID to 32 lowercase hex characters. Returns "" when invalid. */
export function normalizeMinecraftUuid(input: string): string {
  const value = input.trim().replace(/-/g, "").toLowerCase();
  return /^[0-9a-f]{32}$/.test(value) ? value : "";
}

/** Formats a canonical UUID with dashes for display. */
export function formatMinecraftUuid(uuid: string): string {
  const hex = normalizeMinecraftUuid(uuid);
  if (!hex) return uuid;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Minecraft usernames: 1–16 characters on official accounts; allow up to 32 for compatibility. */
export function normalizeMinecraftName(input: string): string {
  const value = input.trim().replace(/[\u0000-\u001f\u007f]/g, "");
  if (!value) return "";
  return value.slice(0, 32);
}

function randomCodeBody(): string {
  const bytes = new Uint8Array(LINK_CODE_LENGTH);
  globalThis.crypto.getRandomValues(bytes);
  let code = "";
  for (const byte of bytes) {
    code += LINK_CODE_ALPHABET[byte % LINK_CODE_ALPHABET.length];
  }
  return code;
}

/** Generates a one-time link code in the form `SC-XXXXXXXX`. */
export function generateLinkCode(): string {
  return `SC-${randomCodeBody()}`;
}

/** Accepts `SC-XXXXXXXX`, `sc-xxxxxxxx`, `SCXXXXXXXX` or spaced variants. Returns canonical form or null. */
export function normalizeLinkCode(input: string): string | null {
  const compact = input.trim().toUpperCase().replace(/[\s-]+/g, "");
  const body = compact.startsWith("SC") ? compact.slice(2) : compact;
  if (body.length !== LINK_CODE_LENGTH) return null;
  if (![...body].every((char) => LINK_CODE_ALPHABET.includes(char))) return null;
  // Alphabet excludes 0/1/I/O, so reject those explicitly via the membership check above.
  if (/[01IO]/.test(body)) return null;
  return `SC-${body}`;
}

export function newLinkId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `link_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export type LinkResult =
  | { ok: true; message: string; link: MinecraftLink }
  | { ok: false; message: string };

export type BuildLinkInput = {
  discordId: string;
  playerName: string;
  playerUuid: string;
  now?: number;
};

/** Validates the fields claimed by the Minecraft client and builds a link record. */
export function buildMinecraftLink(input: BuildLinkInput): { ok: true; link: MinecraftLink } | { ok: false; message: string } {
  const discordId = input.discordId.trim();
  if (!/^\d{17,20}$/.test(discordId)) {
    return { ok: false, message: "The Discord account for this link code is invalid." };
  }
  const minecraftName = normalizeMinecraftName(input.playerName);
  if (!minecraftName) {
    return { ok: false, message: "Minecraft username is missing." };
  }
  const minecraftUuid = normalizeMinecraftUuid(input.playerUuid);
  if (!minecraftUuid) {
    return { ok: false, message: "Minecraft UUID is missing or invalid." };
  }
  return {
    ok: true,
    link: {
      id: newLinkId(),
      discordId,
      minecraftName,
      minecraftUuid,
      linkedAt: new Date(input.now ?? Date.now()).toISOString(),
    },
  };
}

/** Filters active connections to a player's linked Minecraft accounts. */
export function connectionsForMinecraftAccounts<T extends { playerUuid: string }>(
  connections: readonly T[],
  links: readonly Pick<MinecraftLink, "minecraftUuid">[],
): T[] {
  const uuids = new Set(links.map((link) => normalizeMinecraftUuid(link.minecraftUuid)).filter(Boolean));
  if (uuids.size === 0) return [];
  return connections.filter((connection) => {
    const uuid = normalizeMinecraftUuid(connection.playerUuid);
    return uuid !== "" && uuids.has(uuid);
  });
}
