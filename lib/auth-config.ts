export type AuthConfig = {
  clientId: string;
  clientSecret: string;
  guildId: string;
  adminRoleIds: string[];
  adminRoleLabel: string;
  sessionSecret: string;
  appUrl: string | null;
};

export type AuthConfigState = {
  /** Non-null only when every value required for the Discord OAuth flow is present. */
  config: AuthConfig | null;
  missing: string[];
  guildId: string | null;
  adminRoleIds: string[];
  adminRoleLabel: string;
  appUrl: string | null;
};

export const MIN_SESSION_SECRET_LENGTH = 32;

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

type EnvLike = Readonly<Record<string, string | undefined>>;

/** Reads auth settings from the environment. Kept uncached so it is easy to test and rotate. */
export function readAuthState(env: EnvLike = process.env): AuthConfigState {
  const clientId = clean(env.DISCORD_CLIENT_ID);
  const clientSecret = clean(env.DISCORD_CLIENT_SECRET);
  const guildId = clean(env.DISCORD_GUILD_ID);
  const adminRoleIds = clean(env.DISCORD_ADMIN_ROLE_IDS || env.DISCORD_ADMIN_ROLE_ID)
    .split(",")
    .map((role) => role.trim())
    .filter(Boolean);
  const adminRoleLabel = clean(env.DISCORD_ADMIN_ROLE_LABEL) || "SuperClient Admin";
  const sessionSecret = clean(env.SESSION_SECRET || env.AUTH_SECRET);
  const rawAppUrl = clean(env.APP_URL);

  let appUrl: string | null = null;
  if (rawAppUrl) {
    try {
      appUrl = new URL(rawAppUrl).origin;
    } catch {
      appUrl = null;
    }
  }

  const missing: string[] = [];
  if (!clientId) missing.push("DISCORD_CLIENT_ID");
  if (!clientSecret) missing.push("DISCORD_CLIENT_SECRET");
  if (!guildId) missing.push("DISCORD_GUILD_ID");
  if (adminRoleIds.length === 0) missing.push("DISCORD_ADMIN_ROLE_IDS");
  if (sessionSecret.length < MIN_SESSION_SECRET_LENGTH) {
    missing.push(`SESSION_SECRET (at least ${MIN_SESSION_SECRET_LENGTH} characters)`);
  }

  const config: AuthConfig | null =
    missing.length === 0
      ? {
          clientId,
          clientSecret,
          guildId,
          adminRoleIds,
          adminRoleLabel,
          sessionSecret,
          appUrl,
        }
      : null;

  return {
    config,
    missing,
    guildId: guildId || null,
    adminRoleIds,
    adminRoleLabel,
    appUrl,
  };
}

/** The session secret can be used independently of the OAuth client credentials. */
export function resolveSessionSecret(env: EnvLike = process.env): string | null {
  const secret = clean(env.SESSION_SECRET || env.AUTH_SECRET);
  return secret.length >= MIN_SESSION_SECRET_LENGTH ? secret : null;
}
