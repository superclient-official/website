/**
 * Local QA helper: prints a signed `sc_session` cookie value without going through Discord.
 *
 *   node --import tsx scripts/make-test-session.mts            # admin session
 *   node --import tsx scripts/make-test-session.mts --user     # non-admin session
 *
 * The secret is taken from --secret, then SESSION_SECRET / AUTH_SECRET, then .env.local.
 * This only produces a cookie that is valid for the matching SESSION_SECRET — it cannot
 * bypass a real deployment's secret.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createSessionToken, SESSION_MAX_AGE } from "../lib/session";

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index === -1) return undefined;
  const value = process.argv[index + 1];
  return value && !value.startsWith("--") ? value : undefined;
}

function readEnvFile(file: string): Record<string, string> {
  try {
    const entries: Record<string, string> = {};
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
      if (!match) continue;
      entries[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
    }
    return entries;
  } catch {
    return {};
  }
}

const envFile = { ...readEnvFile(resolve(process.cwd(), ".env")), ...readEnvFile(resolve(process.cwd(), ".env.local")) };
const secret = (arg("--secret") ?? process.env.SESSION_SECRET ?? process.env.AUTH_SECRET ?? envFile.SESSION_SECRET ?? envFile.AUTH_SECRET ?? "").trim();

if (secret.length < 32) {
  console.error("No usable session secret found. Pass --secret <value> or set SESSION_SECRET (min 32 characters) in .env.local.");
  process.exit(1);
}

const isUser = process.argv.includes("--user");
const username = arg("--username") ?? (isUser ? "regular_player" : "matu");
const days = Number(arg("--days") ?? "7");
const maxAge = Number.isFinite(days) && days > 0 ? Math.round(days * 86400) : SESSION_MAX_AGE;

const token = createSessionToken(
  {
    id: isUser ? "223456789012345678" : "123456789012345678",
    username,
    globalName: isUser ? "Regular Player" : "Matu",
    avatar: null,
    inGuild: true,
    isAdmin: !isUser,
  },
  secret,
  { maxAge },
);

console.log(token);
console.error(
  [
    `Signed ${isUser ? "non-admin" : "admin"} session for @${username}, valid for ${Math.round(maxAge / 3600)}h.`,
    "Use it locally as the sc_session cookie for http://localhost:3000, e.g. in DevTools → Application → Cookies,",
    "or in a browser automation script: await context.addCookies([{ name: 'sc_session', value: token, url: 'http://localhost:3000', httpOnly: true }]).",
  ].join("\n"),
);
