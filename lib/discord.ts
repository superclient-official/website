export const DISCORD_API = "https://discord.com/api/v10";
export const DISCORD_AUTHORIZE_URL = "https://discord.com/oauth2/authorize";
export const DISCORD_TOKEN_URL = "https://discord.com/api/oauth2/token";
export const DISCORD_OAUTH_SCOPES = ["identify", "guilds.members.read"] as const;

export type DiscordUser = {
  id: string;
  username: string;
  global_name?: string | null;
  avatar?: string | null;
};

export type DiscordGuildMember = {
  roles?: string[];
};

export type FetchLike = typeof fetch;

export function buildAuthorizeUrl(options: {
  clientId: string;
  redirectUri: string;
  state: string;
}): string {
  const url = new URL(DISCORD_AUTHORIZE_URL);
  url.searchParams.set("client_id", options.clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", options.redirectUri);
  url.searchParams.set("scope", DISCORD_OAUTH_SCOPES.join(" "));
  url.searchParams.set("state", options.state);
  url.searchParams.set("prompt", "consent");
  return url.toString();
}

/** Exchanges an OAuth authorization code for an access token. */
export async function exchangeCode(options: {
  clientId: string;
  clientSecret: string;
  code: string;
  redirectUri: string;
  fetchImpl?: FetchLike;
}): Promise<string> {
  const { fetchImpl = fetch, ...params } = options;
  const response = await fetchImpl(DISCORD_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: params.clientId,
      client_secret: params.clientSecret,
      grant_type: "authorization_code",
      code: params.code,
      redirect_uri: params.redirectUri,
    }),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Discord token exchange failed with status ${response.status}.`);
  }
  const data: unknown = await response.json();
  if (typeof data !== "object" || data === null || typeof (data as { access_token?: unknown }).access_token !== "string") {
    throw new Error("Discord token response did not include an access token.");
  }
  return (data as { access_token: string }).access_token;
}

/** Reads the signed-in user's basic Discord profile. */
export async function fetchDiscordUser(accessToken: string, fetchImpl: FetchLike = fetch): Promise<DiscordUser> {
  const response = await fetchImpl(`${DISCORD_API}/users/@me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Discord profile request failed with status ${response.status}.`);
  }
  const data: unknown = await response.json();
  if (
    typeof data !== "object" ||
    data === null ||
    typeof (data as { id?: unknown }).id !== "string" ||
    typeof (data as { username?: unknown }).username !== "string"
  ) {
    throw new Error("Discord profile response was malformed.");
  }
  return data as DiscordUser;
}

/**
 * Looks up the user's roles in the configured guild using the `guilds.members.read` scope.
 * A 403/404 means "not a member (or not visible)" and is treated as no roles, not a crash.
 */
export async function fetchDiscordMember(
  accessToken: string,
  guildId: string,
  fetchImpl: FetchLike = fetch,
): Promise<DiscordGuildMember | null> {
  const response = await fetchImpl(`${DISCORD_API}/users/@me/guilds/${encodeURIComponent(guildId)}/member`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (response.status === 403 || response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Discord guild member request failed with status ${response.status}.`);
  }
  const data: unknown = await response.json();
  if (typeof data !== "object" || data === null) return null;
  const roles = (data as { roles?: unknown }).roles;
  return {
    roles: Array.isArray(roles) ? roles.filter((role): role is string => typeof role === "string") : [],
  };
}

/** Admin access is granted only when at least one configured role ID is present. */
export function hasAdminRole(userRoleIds: readonly string[], adminRoleIds: readonly string[]): boolean {
  if (adminRoleIds.length === 0) return false;
  const allowed = new Set(adminRoleIds);
  return userRoleIds.some((role) => allowed.has(role));
}
