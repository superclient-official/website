import { buildConnectionRecord, isConnectionActive, type ConnectionRecordInput, type TrackedConnection } from "./connections-schema";
import { getDb, isMongoConfigured } from "./db";
import type { Db, Document } from "mongodb";

export const CONNECTIONS_COLLECTION = "connections";
const DEFAULT_LIST_LIMIT = 500;

type ConnectionsGlobal = typeof globalThis & {
  __superclientMemoryConnections?: TrackedConnection[];
  __superclientConnectionIndexes?: Set<string>;
};

function memoryConnections(nowMs: number = Date.now()): TrackedConnection[] {
  const g = globalThis as ConnectionsGlobal;
  g.__superclientMemoryConnections = (g.__superclientMemoryConnections ?? []).filter((connection) =>
    isConnectionActive(connection, nowMs),
  );
  return g.__superclientMemoryConnections;
}

function toMemory(connection: TrackedConnection): void {
  const list = memoryConnections();
  list.unshift(connection);
  // Keep the in-memory fallback bounded as well.
  if (list.length > DEFAULT_LIST_LIMIT) list.length = DEFAULT_LIST_LIMIT;
}

async function ensureIndexes(db: Db): Promise<void> {
  const g = globalThis as ConnectionsGlobal;
  if (!g.__superclientConnectionIndexes) g.__superclientConnectionIndexes = new Set();
  const cacheKey = `${db.databaseName}:${CONNECTIONS_COLLECTION}`;
  if (g.__superclientConnectionIndexes.has(cacheKey)) return;

  await db.collection(CONNECTIONS_COLLECTION).createIndexes([
    // MongoDB's TTL monitor removes documents once expiresAt has passed (one week after the join).
    { key: { expiresAt: 1 }, name: "expiresAt_ttl", expireAfterSeconds: 0 },
    { key: { joinedAt: -1 }, name: "joinedAt_desc" },
  ]);
  g.__superclientConnectionIndexes.add(cacheKey);
}

function docToConnection(doc: Document): TrackedConnection | null {
  const id = typeof doc.id === "string" ? doc.id : "";
  const host = typeof doc.host === "string" ? doc.host : "";
  const joinedAt = doc.joinedAt instanceof Date ? doc.joinedAt.toISOString() : typeof doc.joinedAt === "string" ? doc.joinedAt : "";
  const expiresAt = doc.expiresAt instanceof Date ? doc.expiresAt.toISOString() : typeof doc.expiresAt === "string" ? doc.expiresAt : "";
  if (!id || !host || !joinedAt || !expiresAt) return null;

  const action = doc.action === "cancel" || doc.action === "webhook" || doc.action === "none" ? doc.action : "none";
  const port = typeof doc.port === "number" ? doc.port : null;

  return {
    id,
    serverId: typeof doc.serverId === "string" ? doc.serverId : null,
    host,
    port,
    action,
    playerName: typeof doc.playerName === "string" && doc.playerName ? doc.playerName : "Unknown player",
    playerUuid: typeof doc.playerUuid === "string" ? doc.playerUuid : "",
    joinedAt,
    expiresAt,
    notified: typeof doc.notified === "boolean" ? doc.notified : null,
  };
}

export type RecordConnectionResult = {
  connection: TrackedConnection;
  persisted: boolean;
};

/** Saves a join for one week. Uses MongoDB when configured, otherwise the in-memory fallback. */
export async function recordConnection(input: ConnectionRecordInput): Promise<RecordConnectionResult> {
  const connection = buildConnectionRecord(input);

  if (!isMongoConfigured()) {
    toMemory(connection);
    return { connection, persisted: false };
  }

  const db = await getDb();
  if (!db) {
    toMemory(connection);
    return { connection, persisted: false };
  }

  await ensureIndexes(db);
  await db.collection(CONNECTIONS_COLLECTION).insertOne({
    ...connection,
    joinedAt: new Date(connection.joinedAt),
    expiresAt: new Date(connection.expiresAt),
  });
  return { connection, persisted: true };
}

export type ConnectionList = {
  connections: TrackedConnection[];
  storage: "mongodb" | "memory";
  error: string | null;
};

/** Lists active (not yet expired) connections, newest first. */
export async function listConnections(limit: number = DEFAULT_LIST_LIMIT): Promise<ConnectionList> {
  const nowMs = Date.now();

  if (!isMongoConfigured()) {
    return { connections: memoryConnections(nowMs).slice(0, limit), storage: "memory", error: null };
  }

  try {
    const db = await getDb();
    if (!db) {
      return { connections: memoryConnections(nowMs).slice(0, limit), storage: "memory", error: null };
    }
    await ensureIndexes(db);
    const docs = await db
      .collection(CONNECTIONS_COLLECTION)
      .find({ expiresAt: { $gt: new Date(nowMs) } })
      .sort({ joinedAt: -1 })
      .limit(Math.max(1, Math.min(limit, 1000)))
      .toArray();
    const connections = docs
      .map(docToConnection)
      .filter((connection): connection is TrackedConnection => connection !== null);
    return { connections, storage: "mongodb", error: null };
  } catch (error) {
    console.error("[connections] Failed to load connections from MongoDB:", error);
    return {
      connections: [],
      storage: "mongodb",
      error: "Could not load connections from MongoDB. Check MONGODB_URI and try again.",
    };
  }
}
