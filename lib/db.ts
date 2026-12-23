import { MongoClient, type Db } from "mongodb";

type MongoGlobal = typeof globalThis & {
  __superclientMongo?: { uri: string; client: Promise<MongoClient> };
};

export function getMongoUri(): string | null {
  return process.env.MONGODB_URI?.trim() || null;
}

export function getMongoDbName(): string {
  return process.env.MONGODB_DB?.trim() || "superclient";
}

export function isMongoConfigured(): boolean {
  return Boolean(getMongoUri());
}

/**
 * Returns a cached MongoDB connection, or null when MONGODB_URI is not set.
 * The client promise is cached on globalThis so dev hot reloads and warm
 * serverless invocations reuse one connection pool.
 */
export async function getDb(): Promise<Db | null> {
  const uri = getMongoUri();
  if (!uri) return null;

  const g = globalThis as MongoGlobal;
  if (!g.__superclientMongo || g.__superclientMongo.uri !== uri) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 4000,
      connectTimeoutMS: 4000,
      maxPoolSize: 5,
    });
    g.__superclientMongo = { uri, client: client.connect() };
  }

  try {
    const client = await g.__superclientMongo.client;
    return client.db(getMongoDbName());
  } catch (error) {
    // Drop the failed connection so the next request can retry.
    g.__superclientMongo = undefined;
    throw error;
  }
}
