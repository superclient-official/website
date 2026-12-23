import { cache } from "react";
import {
  configFromStored,
  DEFAULT_SITE_CONFIG,
  validateSiteConfigInput,
  type SiteConfig,
} from "./config-schema";
import { getDb, isMongoConfigured } from "./db";

const COLLECTION = "config";
const DOC_ID = "site";

export type ConfigStorage = "mongodb" | "memory";

export type LoadedSiteConfig = {
  config: SiteConfig;
  storage: ConfigStorage;
  error: string | null;
};

type MemoryGlobal = typeof globalThis & { __superclientMemoryConfig?: SiteConfig };

function memoryConfig(): SiteConfig {
  const g = globalThis as MemoryGlobal;
  if (!g.__superclientMemoryConfig) {
    g.__superclientMemoryConfig = { ...DEFAULT_SITE_CONFIG, trackedServers: [] };
  }
  return g.__superclientMemoryConfig;
}

function cloneConfig(config: SiteConfig): SiteConfig {
  return { ...config, trackedServers: config.trackedServers.map((server) => ({ ...server })) };
}

/**
 * Loads the runtime config. Uses MongoDB when MONGODB_URI is set; otherwise
 * falls back to an in-memory store (local development / preview without a DB).
 * Cached per request with React `cache` so layout + page share one read.
 */
export const loadSiteConfig = cache(async (): Promise<LoadedSiteConfig> => {
  if (!isMongoConfigured()) {
    return { config: cloneConfig(memoryConfig()), storage: "memory", error: null };
  }

  try {
    const db = await getDb();
    if (!db) {
      return { config: cloneConfig(memoryConfig()), storage: "memory", error: null };
    }
    const doc = await db.collection(COLLECTION).findOne({ _id: DOC_ID as never });
    if (!doc) {
      return { config: cloneConfig(DEFAULT_SITE_CONFIG), storage: "mongodb", error: null };
    }
    const { _id: _ignored, ...rest } = doc as Record<string, unknown>;
    return { config: configFromStored(rest), storage: "mongodb", error: null };
  } catch (error) {
    console.error("[site-config] Failed to load config from MongoDB:", error);
    return {
      config: cloneConfig(DEFAULT_SITE_CONFIG),
      storage: "mongodb",
      error: "Could not reach MongoDB. Showing default values until the database is available.",
    };
  }
});

export async function getSiteConfig(): Promise<SiteConfig> {
  return (await loadSiteConfig()).config;
}

export type SaveResult = {
  config: SiteConfig;
  storage: ConfigStorage;
  persisted: boolean;
};

/** Validates and saves admin edits. Throws ConfigValidationError or a storage error. */
export async function saveSiteConfig(input: unknown, updatedBy: string): Promise<SaveResult> {
  const core = validateSiteConfigInput(input);
  const updatedAt = new Date().toISOString();
  const config: SiteConfig = { ...core, updatedAt, updatedBy };

  if (!isMongoConfigured()) {
    const g = globalThis as MemoryGlobal;
    g.__superclientMemoryConfig = cloneConfig(config);
    return { config: cloneConfig(config), storage: "memory", persisted: false };
  }

  const db = await getDb();
  if (!db) throw new Error("MongoDB is not available.");
  await db.collection(COLLECTION).updateOne(
    { _id: DOC_ID as never },
    { $set: { ...config } },
    { upsert: true },
  );
  return { config: cloneConfig(config), storage: "mongodb", persisted: true };
}
