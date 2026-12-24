import {
  buildMinecraftLink,
  generateLinkCode,
  LINK_CODE_TTL_MS,
  MAX_LINKED_ACCOUNTS_PER_DISCORD,
  normalizeLinkCode,
  normalizeMinecraftUuid,
  type LinkCodeRecord,
  type LinkResult,
  type MinecraftLink,
} from "./account-links-schema";
import { getDb, isMongoConfigured } from "./db";
import type { Db, Document } from "mongodb";

export const ACCOUNT_LINKS_COLLECTION = "account_links";
export const LINK_CODES_COLLECTION = "link_codes";

type Storage = "mongodb" | "memory";

type LinksGlobal = typeof globalThis & {
  __superclientMemoryLinks?: MinecraftLink[];
  __superclientMemoryLinkCodes?: LinkCodeRecord[];
  __superclientLinkIndexes?: Set<string>;
};

function memoryStore(): { links: MinecraftLink[]; codes: LinkCodeRecord[] } {
  const g = globalThis as LinksGlobal;
  if (!g.__superclientMemoryLinks) g.__superclientMemoryLinks = [];
  if (!g.__superclientMemoryLinkCodes) g.__superclientMemoryLinkCodes = [];
  const now = Date.now();
  g.__superclientMemoryLinkCodes = g.__superclientMemoryLinkCodes.filter(
    (record) => Date.parse(record.expiresAt) > now,
  );
  return { links: g.__superclientMemoryLinks, codes: g.__superclientMemoryLinkCodes };
}

async function ensureIndexes(db: Db): Promise<void> {
  const g = globalThis as LinksGlobal;
  if (!g.__superclientLinkIndexes) g.__superclientLinkIndexes = new Set();
  const key = `${db.databaseName}:${ACCOUNT_LINKS_COLLECTION}`;
  if (g.__superclientLinkIndexes.has(key)) return;

  await db.collection(ACCOUNT_LINKS_COLLECTION).createIndexes([
    { key: { minecraftUuid: 1 }, name: "minecraftUuid_unique", unique: true },
    { key: { discordId: 1 }, name: "discordId_idx" },
  ]);
  await db.collection(LINK_CODES_COLLECTION).createIndexes([
    { key: { code: 1 }, name: "code_unique", unique: true },
    // Expired link codes are removed automatically by MongoDB's TTL monitor.
    { key: { expiresAt: 1 }, name: "expiresAt_ttl", expireAfterSeconds: 0 },
    { key: { discordId: 1 }, name: "discordId_idx" },
  ]);
  g.__superclientLinkIndexes.add(key);
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? new Date(parsed) : null;
  }
  return null;
}

function docToLink(doc: Document): MinecraftLink | null {
  const id = typeof doc.id === "string" ? doc.id : "";
  const discordId = typeof doc.discordId === "string" ? doc.discordId : "";
  const minecraftName = typeof doc.minecraftName === "string" ? doc.minecraftName : "";
  const minecraftUuid = normalizeMinecraftUuid(typeof doc.minecraftUuid === "string" ? doc.minecraftUuid : "");
  const linkedAt = toDate(doc.linkedAt)?.toISOString() ?? "";
  if (!id || !discordId || !minecraftName || !minecraftUuid || !linkedAt) return null;
  return { id, discordId, minecraftName, minecraftUuid, linkedAt };
}

export type CreatedLinkCode = {
  code: string;
  expiresAt: string;
  ttlSeconds: number;
  persisted: boolean;
};

/** Creates a new one-time linking code for a Discord user (replaces their previous code). */
export async function createLinkCode(discordId: string): Promise<CreatedLinkCode> {
  const now = Date.now();
  const expiresAt = new Date(now + LINK_CODE_TTL_MS).toISOString();
  const ttlSeconds = Math.round(LINK_CODE_TTL_MS / 1000);

  if (!isMongoConfigured()) {
    const store = memoryStore();
    store.codes = store.codes.filter((record) => record.discordId !== discordId);
    const code = generateLinkCode();
    store.codes.push({ code, discordId, createdAt: new Date(now).toISOString(), expiresAt });
    const g = globalThis as LinksGlobal;
    g.__superclientMemoryLinkCodes = store.codes;
    return { code, expiresAt, ttlSeconds, persisted: false };
  }

  const db = await getDb();
  if (!db) throw new Error("MongoDB is not available.");
  await ensureIndexes(db);
  const codes = db.collection(LINK_CODES_COLLECTION);
  await codes.deleteMany({ discordId });

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateLinkCode();
    try {
      await codes.insertOne({ code, discordId, createdAt: new Date(now), expiresAt: new Date(now + LINK_CODE_TTL_MS) });
      return { code, expiresAt, ttlSeconds, persisted: true };
    } catch (error) {
      if (attempt === 4) throw error;
    }
  }
  throw new Error("Could not create a link code.");
}

/**
 * Claims a link code from the Minecraft client. The code proves control of the
 * Minecraft account; one Discord user can link many Minecraft accounts.
 */
export async function claimLinkCode(input: {
  code: string;
  playerName: string;
  playerUuid: string;
}): Promise<LinkResult> {
  const code = normalizeLinkCode(input.code);
  if (!code) {
    return { ok: false, message: "That link code isn't valid. Copy the code shown on your dashboard." };
  }

  const now = Date.now();

  if (!isMongoConfigured()) {
    const g = globalThis as LinksGlobal;
    const store = memoryStore();
    const record = store.codes.find((entry) => entry.code === code);
    if (!record) {
      return { ok: false, message: "That link code is invalid or was already used. Generate a new one." };
    }
    store.codes = store.codes.filter((entry) => entry.code !== code);
    g.__superclientMemoryLinkCodes = store.codes;
    if (Date.parse(record.expiresAt) <= now) {
      return { ok: false, message: "That link code has expired. Generate a new one on your dashboard." };
    }

    const built = buildMinecraftLink({
      discordId: record.discordId,
      playerName: input.playerName,
      playerUuid: input.playerUuid,
      now,
    });
    if (!built.ok) return built;

    const existing = store.links.find((link) => link.minecraftUuid === built.link.minecraftUuid);
    const others = store.links.filter(
      (link) => link.discordId === built.link.discordId && link.minecraftUuid !== built.link.minecraftUuid,
    );
    if (others.length >= MAX_LINKED_ACCOUNTS_PER_DISCORD) {
      return {
        ok: false,
        message: `This Discord account already has ${MAX_LINKED_ACCOUNTS_PER_DISCORD} linked Minecraft accounts. Unlink one first.`,
      };
    }

    const link: MinecraftLink = { ...built.link, id: existing?.id ?? built.link.id };
    store.links = [...store.links.filter((entry) => entry.minecraftUuid !== link.minecraftUuid), link];
    g.__superclientMemoryLinks = store.links;
    return {
      ok: true,
      message: existing && existing.discordId !== record.discordId
        ? `Moved ${link.minecraftName} from its previous Discord account to this one.`
        : existing
          ? `Updated ${link.minecraftName} on your Discord account.`
          : `Linked ${link.minecraftName} to your Discord account.`,
      link,
    };
  }

  const db = await getDb();
  if (!db) throw new Error("MongoDB is not available.");
  await ensureIndexes(db);
  const links = db.collection(ACCOUNT_LINKS_COLLECTION);
  const codes = db.collection(LINK_CODES_COLLECTION);

  const record = await codes.findOne({ code });
  if (!record) {
    return { ok: false, message: "That link code is invalid or was already used. Generate a new one." };
  }
  if (typeof record.discordId !== "string" || !/^\d{17,20}$/.test(record.discordId)) {
    await codes.deleteOne({ code });
    return { ok: false, message: "That link code is no longer valid. Generate a new one on your dashboard." };
  }
  const expiresAt = toDate(record.expiresAt);
  if (!expiresAt || expiresAt.getTime() <= now) {
    await codes.deleteOne({ code });
    return { ok: false, message: "That link code has expired. Generate a new one on your dashboard." };
  }

  const built = buildMinecraftLink({
    discordId: record.discordId,
    playerName: input.playerName,
    playerUuid: input.playerUuid,
    now,
  });
  if (!built.ok) return built;

  const discordId = record.discordId;
  const existingDoc = await links.findOne({ minecraftUuid: built.link.minecraftUuid });
  const existing = existingDoc ? docToLink(existingDoc) : null;

  const otherCount = await links.countDocuments({
    discordId,
    minecraftUuid: { $ne: built.link.minecraftUuid },
  });
  if (otherCount >= MAX_LINKED_ACCOUNTS_PER_DISCORD) {
    return {
      ok: false,
      message: `This Discord account already has ${MAX_LINKED_ACCOUNTS_PER_DISCORD} linked Minecraft accounts. Unlink one first.`,
    };
  }

  const link: MinecraftLink = { ...built.link, id: existing?.id ?? built.link.id };
  await links.updateOne(
    { minecraftUuid: link.minecraftUuid },
    {
      $set: {
        id: link.id,
        discordId,
        minecraftName: link.minecraftName,
        minecraftUuid: link.minecraftUuid,
        linkedAt: new Date(link.linkedAt),
      },
    },
    { upsert: true },
  );
  await codes.deleteOne({ code });

  return {
    ok: true,
    message: existing && existing.discordId !== discordId
      ? `Moved ${link.minecraftName} from its previous Discord account to this one.`
      : existing
        ? `Updated ${link.minecraftName} on your Discord account.`
        : `Linked ${link.minecraftName} to your Discord account.`,
    link,
  };
}

export type LinkList = {
  links: MinecraftLink[];
  storage: Storage;
  error: string | null;
};

/** Lists linked Minecraft accounts for one Discord user, newest first. */
export async function listLinks(discordId: string): Promise<LinkList> {
  if (!isMongoConfigured()) {
    const store = memoryStore();
    const links = store.links
      .filter((link) => link.discordId === discordId)
      .sort((a, b) => Date.parse(b.linkedAt) - Date.parse(a.linkedAt));
    return { links, storage: "memory", error: null };
  }

  try {
    const db = await getDb();
    if (!db) {
      const store = memoryStore();
      return {
        links: store.links.filter((link) => link.discordId === discordId),
        storage: "memory",
        error: null,
      };
    }
    await ensureIndexes(db);
    const docs = await db
      .collection(ACCOUNT_LINKS_COLLECTION)
      .find({ discordId })
      .sort({ linkedAt: -1 })
      .limit(MAX_LINKED_ACCOUNTS_PER_DISCORD)
      .toArray();
    const links = docs.map(docToLink).filter((link): link is MinecraftLink => link !== null);
    return { links, storage: "mongodb", error: null };
  } catch (error) {
    console.error("[account-links] Failed to load linked accounts from MongoDB:", error);
    return {
      links: [],
      storage: "mongodb",
      error: "Could not load linked Minecraft accounts from MongoDB. Check MONGODB_URI and try again.",
    };
  }
}

export type UnlinkResult = {
  removed: boolean;
  persisted: boolean;
};

/** Removes one linked Minecraft account owned by the Discord user. */
export async function unlinkMinecraft(discordId: string, linkId: string): Promise<UnlinkResult> {
  const id = linkId.trim();
  if (!id) return { removed: false, persisted: false };

  if (!isMongoConfigured()) {
    const g = globalThis as LinksGlobal;
    const store = memoryStore();
    const before = store.links.length;
    store.links = store.links.filter((link) => !(link.discordId === discordId && link.id === id));
    g.__superclientMemoryLinks = store.links;
    return { removed: store.links.length < before, persisted: false };
  }

  const db = await getDb();
  if (!db) return { removed: false, persisted: false };
  await ensureIndexes(db);
  const result = await db.collection(ACCOUNT_LINKS_COLLECTION).deleteOne({ discordId, id });
  return { removed: result.deletedCount > 0, persisted: true };
}
