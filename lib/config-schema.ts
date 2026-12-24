/**
 * Pure config types, defaults and validation shared by the admin API, the
 * public site and the Minecraft client config endpoint. No server-only imports
 * here so it can be unit tested and imported from client components.
 */

export type TrackedServerAction = "none" | "cancel" | "webhook";

export type TrackedServer = {
  id: string;
  /** Lowercase hostname, e.g. `play.example.com`. */
  host: string;
  /** `null` matches any port for the host. */
  port: number | null;
  action: TrackedServerAction;
  /** Only kept when action is `webhook`. Never exposed on the public endpoint. */
  webhookUrl: string;
  note: string;
  /** Discord user IDs allowed to view this server's connection history in their dashboard. */
  viewers: string[];
};

export type SiteConfig = {
  version: string;
  moduleCount: number;
  categoryCount: number;
  trackedServers: TrackedServer[];
  updatedAt: string | null;
  updatedBy: string | null;
};

export type SiteConfigInput = Pick<
  SiteConfig,
  "version" | "moduleCount" | "categoryCount" | "trackedServers"
>;

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  version: "1.1.1",
  moduleCount: 35,
  categoryCount: 4,
  trackedServers: [],
  updatedAt: null,
  updatedBy: null,
};

export const TRACKED_SERVER_ACTIONS: readonly TrackedServerAction[] = ["none", "cancel", "webhook"];
export const MAX_TRACKED_SERVERS = 200;
export const MAX_MODULE_COUNT = 999;
export const MAX_CATEGORY_COUNT = 99;
export const MAX_SERVER_VIEWERS = 25;
export const DISCORD_ID_PATTERN = /^\d{17,20}$/;

const VERSION_PATTERN = /^[0-9A-Za-z][0-9A-Za-z._+-]{0,31}$/;
const HOST_PATTERN = /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/;
const WEBHOOK_HOSTS = new Set([
  "discord.com",
  "discordapp.com",
  "ptb.discord.com",
  "canary.discord.com",
  "ptb.discordapp.com",
  "canary.discordapp.com",
]);

export class ConfigValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigValidationError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeHost(input: string): string {
  return input.trim().toLowerCase().replace(/\.+$/, "");
}

function validatePort(value: unknown, label = "Port"): number | null {
  if (value === null || value === undefined || value === "") return null;
  const port = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ConfigValidationError(`${label} must be a whole number between 1 and 65535, or blank for any port.`);
  }
  return port;
}

/**
 * Accepts `host`, `host:port` or a full `scheme://host:port/path` address and
 * returns the normalized host plus optional port.
 */
export function parseServerAddress(input: string): { host: string; port: number | null } {
  const raw = String(input ?? "").trim();
  if (!raw) throw new ConfigValidationError("Server address is required.");

  if (raw.includes("://")) {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      throw new ConfigValidationError(`"${raw}" is not a valid server address.`);
    }
    const host = normalizeHost(url.hostname);
    if (!host) throw new ConfigValidationError(`"${raw}" is not a valid server address.`);
    return { host: validateHost(host), port: validatePort(url.port || null) };
  }

  const withoutPath = raw.split("/")[0].split("?")[0].split("#")[0];
  let hostPart = withoutPath;
  let port: number | null = null;
  const firstColon = withoutPath.indexOf(":");
  const lastColon = withoutPath.lastIndexOf(":");
  if (firstColon > 0 && firstColon === lastColon) {
    hostPart = withoutPath.slice(0, lastColon);
    port = validatePort(withoutPath.slice(lastColon + 1));
  }
  return { host: validateHost(normalizeHost(hostPart)), port };
}

function validateHost(host: string): string {
  if (!host) throw new ConfigValidationError("Server host is required.");
  if (host.length > 253) throw new ConfigValidationError("Server host is too long (max 253 characters).");
  if (!HOST_PATTERN.test(host) || host.includes("..")) {
    throw new ConfigValidationError(`"${host}" is not a valid server host.`);
  }
  return host;
}

export function isDiscordWebhookUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (!WEBHOOK_HOSTS.has(url.hostname.toLowerCase())) return false;
  return /^\/api\/webhooks\/\d+\/[\w-]+\/?$/.test(url.pathname);
}

function parseCount(value: unknown, label: string, max: number): number {
  const count = typeof value === "number" ? value : Number(String(value ?? "").trim());
  if (!Number.isInteger(count) || count < 1 || count > max) {
    throw new ConfigValidationError(`${label} must be a whole number between 1 and ${max}.`);
  }
  return count;
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `srv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function validateViewers(value: unknown, label: string): string[] {
  if (value === undefined || value === null || value === "") return [];
  let raw: unknown[];
  if (Array.isArray(value)) raw = value;
  else if (typeof value === "string") raw = value.split(/[\s,]+/);
  else throw new ConfigValidationError(`${label} viewers must be a list of Discord user IDs.`);

  const viewers: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== "string") {
      throw new ConfigValidationError(`${label} viewers must be Discord user IDs (17–20 digits).`);
    }
    const id = entry.trim();
    if (!id) continue;
    if (!DISCORD_ID_PATTERN.test(id)) {
      throw new ConfigValidationError(`${label} viewers must be Discord user IDs (17–20 digits).`);
    }
    if (!viewers.includes(id)) viewers.push(id);
  }
  return viewers;
}

function validateTrackedServer(input: unknown, index: number, usedIds: Set<string>): TrackedServer {
  const label = `Server ${index + 1}`;
  if (!isRecord(input)) throw new ConfigValidationError(`${label} is invalid.`);

  const rawHost = typeof input.host === "string" ? input.host : "";
  const parsed = parseServerAddress(rawHost);
  const port = parsed.port ?? validatePort(input.port, `${label} port`);

  const action = input.action;
  if (action !== "none" && action !== "cancel" && action !== "webhook") {
    throw new ConfigValidationError(`${label} has an unknown action.`);
  }

  let webhookUrl = "";
  if (action === "webhook") {
    webhookUrl = typeof input.webhookUrl === "string" ? input.webhookUrl.trim() : "";
    if (!webhookUrl) {
      throw new ConfigValidationError(`${label} needs a Discord webhook URL for the notify action.`);
    }
    if (!isDiscordWebhookUrl(webhookUrl)) {
      throw new ConfigValidationError(
        `${label} webhook URL must be a Discord webhook (https://discord.com/api/webhooks/...).`,
      );
    }
  }

  const note = typeof input.note === "string" ? input.note.trim().slice(0, 120) : "";

  const viewers = validateViewers(input.viewers, label);
  if (viewers.length > MAX_SERVER_VIEWERS) {
    throw new ConfigValidationError(`${label} can have at most ${MAX_SERVER_VIEWERS} history viewers.`);
  }

  let id = typeof input.id === "string" ? input.id.trim().slice(0, 64) : "";
  if (!id || usedIds.has(id)) id = newId();
  usedIds.add(id);

  return { id, host: parsed.host, port, action, webhookUrl, note, viewers };
}

/** Validates untrusted admin input and returns a clean config (without timestamps). */
export function validateSiteConfigInput(input: unknown): SiteConfigInput {
  if (!isRecord(input)) throw new ConfigValidationError("Config payload must be an object.");

  const version = typeof input.version === "string" ? input.version.trim() : "";
  if (!VERSION_PATTERN.test(version)) {
    throw new ConfigValidationError(
      "Version must be 1–32 characters using letters, numbers, dots, dashes, underscores or plus signs (e.g. 1.2.0).",
    );
  }

  const moduleCount = parseCount(input.moduleCount, "Module amount", MAX_MODULE_COUNT);
  const categoryCount = parseCount(input.categoryCount, "Category amount", MAX_CATEGORY_COUNT);

  const rawServers = input.trackedServers ?? [];
  if (!Array.isArray(rawServers)) throw new ConfigValidationError("Tracked servers must be a list.");
  if (rawServers.length > MAX_TRACKED_SERVERS) {
    throw new ConfigValidationError(`You can track at most ${MAX_TRACKED_SERVERS} servers.`);
  }

  const usedIds = new Set<string>();
  const seen = new Set<string>();
  const trackedServers = rawServers.map((raw, index) => {
    const server = validateTrackedServer(raw, index, usedIds);
    const key = `${server.host}:${server.port ?? "*"}`;
    if (seen.has(key)) {
      throw new ConfigValidationError(`Duplicate tracked server: ${server.port ? `${server.host}:${server.port}` : server.host}.`);
    }
    seen.add(key);
    return server;
  });

  return { version, moduleCount, categoryCount, trackedServers };
}

/** Rebuilds a full SiteConfig from a stored document, keeping timestamps when valid. */
export function configFromStored(input: unknown): SiteConfig {
  const core = validateSiteConfigInput(input);
  const record = isRecord(input) ? input : {};
  return {
    ...core,
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : null,
    updatedBy: typeof record.updatedBy === "string" ? record.updatedBy : null,
  };
}

/** Finds the tracked-server rule for a host/port. Exact port matches win over wildcard entries. */
export function findTrackedServer(
  servers: readonly TrackedServer[],
  host: string,
  port: number | null,
): TrackedServer | null {
  const normalized = normalizeHost(host);
  const exact = servers.find((server) => server.host === normalized && server.port === port);
  if (exact) return exact;
  return servers.find((server) => server.host === normalized && server.port === null) ?? null;
}

export type PublicSiteConfig = {
  version: string;
  moduleCount: number;
  categoryCount: number;
  trackedServers: Array<Pick<TrackedServer, "host" | "port" | "action">>;
  updatedAt: string | null;
};

/** The shape served to the public site and the Minecraft client. Webhook URLs are stripped. */
export function publicSiteConfig(config: SiteConfig): PublicSiteConfig {
  return {
    version: config.version,
    moduleCount: config.moduleCount,
    categoryCount: config.categoryCount,
    trackedServers: config.trackedServers.map(({ host, port, action }) => ({ host, port, action })),
    updatedAt: config.updatedAt,
  };
}
