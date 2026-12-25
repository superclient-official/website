# SuperClient — website

The official marketing site for **SuperClient**, a game client for **Minecraft** (with a **Roblox** client in development).

> SuperClient is a fast, free **Minecraft game client** — 35 toggleable modules, a clean in-game overlay and Discord presence, run alongside the game you already play. A Roblox client is in development.

Live target: `https://www.superclient.org`

---

## What's in here

- **Marketing home page** — hero with an interactive 3D ASCII SuperClient logo you can drag to rotate (arrow keys work too), feature grid, interactive client showcase, filterable/searchable catalog of all 35 real modules, Minecraft and Roblox (in development) platform cards, FAQ, rotating-word CTA.
- **Interactive client showcase** — three tabs:
  - *Client menu*: clickable mock of the in-game overlay (tabs, search, toggleable module rows, settings).
  - *Visual overlay*: hand-drawn SVG preview of ESP boxes, tracers, nametags and HUD.
  - *Discord presence*: preview of the Rich Presence card.
- **Module catalog** — all 35 modules with their real descriptions, filterable by category (Movement 15, Combat 1, Visual 5, Utility 14) and searchable by name/description.
- **Documentation** (`/docs`) — overlay, modules, settings, Discord presence, add-on API.
- **Discord OAuth login** — custom OAuth 2 flow, no NextAuth. Any Discord user in the configured SuperClient server can sign in and open their dashboard; the admin panel additionally requires an admin role.
- **User dashboard** (`/dashboard`) — signed-in users get a sidebar with **Overview**, **Your server history**, **Minecraft accounts**, **Access keys** (Coming soon) and **API keys** (Coming soon). Users who have been granted viewer access to at least one tracked server (or are admins) also get a **Shared servers** tab. They can link one or more Minecraft accounts to their Discord account with a one-time code (`/superclient link <code>` in Minecraft), see joins made by their linked accounts on tracked servers, and view full per-server connection history for tracked servers an admin has granted them.
- **Unlisted admin area** (`/admin`) — only for members of the configured SuperClient Discord server holding at least one configured admin role. Everyone else gets a clear access-denied page. `/admin` is never linked from public pages, listed in `robots.txt` or the sitemap, or indexed (it sends `noindex` metadata and `X-Robots-Tag` headers); `/login` and `/dashboard` are also `noindex`. The panel shows session details and lets admins edit the client version, module amount, category amount and the tracked-servers list (including per-server history viewers). Those edits persist in MongoDB and drive the public site plus the `/api/config` / `/api/client/join` endpoints used by the Minecraft client.
- **Legal pages** — `/privacy`, `/terms`, custom 404.

Branding is taken from the plugin: `#050510` background, `#0d0d2e` topbar, `#1a1aff` blue borders, `#4fc3f7` cyan accents, `#cc0000` / `#ff1744` red accents, the SC logo, `v1.1.1`, Fabric `1.21.11`, default GUI key `Right Shift`, and the site/Discord/GitHub links.

---

## Tech stack

| Piece | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, TypeScript 5.9 |
| Styling | Tailwind CSS v4 utilities + custom design system in `app/globals.css` |
| Icons | `lucide-react` + a local Discord icon |
| Fonts | Fontsource variable fonts (Inter, Space Grotesk, JetBrains Mono) — bundled locally, no Google Fonts request at runtime |
| Auth | Custom Discord OAuth + HMAC-SHA256 signed HTTP-only cookie (Node `crypto`) |
| Storage | MongoDB (`mongodb` driver) for runtime config, connections, linked Minecraft accounts and link codes, with an in-memory fallback for local dev |
| Tests | `node:test` via `tsx` |

The session is a signed cookie (no session store). Runtime config, connections, linked accounts and link codes use MongoDB; without `MONGODB_URI` the app falls back to in-memory stores so local development still works (data resets on restart and the UI shows a warning).

---

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill it in (see below)
npm run dev                  # http://localhost:3000
```

Other scripts:

```bash
npm run typecheck   # tsc --noEmit
npm run test        # unit tests for auth/session logic
npm run build       # production build
npm run start       # serve the production build
```

On Windows PowerShell, use `Copy-Item .env.example .env.local`.

---

## Discord OAuth setup

### 1. Create the Discord application

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) → **New Application** (e.g. "SuperClient Website").
2. Under **OAuth2**, copy the **Client ID** and **Client Secret** (reset the secret if you don't have it).
3. Under **OAuth2 → Redirects**, add both:
   - `http://localhost:3000/api/auth/callback/discord`
   - `https://www.superclient.org/api/auth/callback/discord`

   The production entry must match `APP_URL` exactly (scheme, host and path). The app requests these scopes:
   - `identify` — username, display name, avatar
   - `guilds.members.read` — the signing-in user's roles in the one configured server

   No bot user is needed; the user's own OAuth grant lets the site read their member record.

### 2. Collect the server and role IDs

In the Discord desktop app: **User Settings → Advanced → Developer Mode** on. Then right-click the SuperClient server → **Copy Server ID**, and right-click each admin role → **Copy Role ID**.

> The role check uses the member's role list returned by Discord. The `@everyone` role (same ID as the server) is included in that list, so never put the server ID in `DISCORD_ADMIN_ROLE_IDS`.

### 3. Environment variables

Copy `.env.example` to `.env.local` and fill in:

| Variable | Required | Notes |
| --- | --- | --- |
| `APP_URL` | Production: yes | Public origin without trailing slash, e.g. `https://www.superclient.org`. Builds the OAuth redirect URI and post-login redirects. Falls back to the request origin when unset. |
| `DISCORD_CLIENT_ID` | Yes | OAuth2 client ID. |
| `DISCORD_CLIENT_SECRET` | Yes | OAuth2 client secret. |
| `DISCORD_GUILD_ID` | Yes | SuperClient Discord server ID. |
| `DISCORD_ADMIN_ROLE_IDS` | Yes | Comma-separated admin role IDs. Access requires **at least one** of them. |
| `DISCORD_ADMIN_ROLE_LABEL` | No | Display name for the role in the UI. Default `SuperClient Admin`. |
| `SESSION_SECRET` | Yes | ≥ 32 characters. Sign cookie values with `openssl rand -base64 48`. |
| `MONGODB_URI` | Production: yes | MongoDB connection string (e.g. MongoDB Atlas). Stores the admin config document. Without it the app uses a temporary in-memory store. |
| `MONGODB_DB` | No | Database name. Default `superclient`. |

Fallbacks accepted for convenience: `AUTH_SECRET` instead of `SESSION_SECRET`, and singular `DISCORD_ADMIN_ROLE_ID` instead of `DISCORD_ADMIN_ROLE_IDS`.

**Fails closed:** if the OAuth settings, server ID, role list or a ≥ 32-char session secret is missing, signing in redirects back to `/login?error=config` and no new session is issued.

---

## Admin panel & runtime config

`/admin` is a focused control room split into four tabs:

1. **Session** — Discord account, Discord ID, admin role, membership, cookie/signing info, issued/expiry timestamps in UTC, a live "time remaining" countdown and session lifetime progress bar. The countdown updates every second client-side.
2. **Client settings** — client version, module amount and category amount. Saving updates the public home page, docs, footer, metadata, the client showcase/catalog and the OG/description strings at runtime.
3. **Tracked servers** — a list of `host`, optional `port` (blank = any port), `action` and optional `note`:
   - **Do nothing** — allow the connection silently (the join is still recorded).
   - **Cancel connection** — block the join and show the player a "Connection cancelled" screen.
   - **Notify Discord webhook** — allow the connection and post a Discord embed (player, server, UUID, note) when the player joins. Webhook URLs are stored server-side and never sent to the client.
   - **History viewers** (optional, up to 25 per server) — Discord user IDs allowed to view that server's full connection history from their dashboard. Viewers only see servers they're listed on; admins see every tracked server. Users can copy their Discord ID from Dashboard → Overview.
4. **Connections** — every join on an allowed tracked server (webhook or do nothing) is saved for **7 days**, then removed automatically. The tab shows a summary card per tracked server (total joins in the last 7 days, last join time) plus the full connection list (player, UUID, server, action, join time, expiry time, webhook delivery status). Cards filter the list, and there is a search box for player or server. Joins on rules that were later removed are grouped as "Rule removed — old joins". Cancelled connections never join, so they are not recorded.

Tracked server matching is case-insensitive on the hostname. Exact `host:port` rules win over an any-port rule for the same host. Duplicate host+port entries are rejected, and webhook URLs must be Discord webhooks (`https://discord.com/api/webhooks/...`).

### Endpoints used by the Minecraft client

- `GET /api/config` — public, cache-busted JSON: `{ version, moduleCount, categoryCount, trackedServers: [{ host, port, action }], updatedAt }`. Webhook URLs, notes and viewer grants are stripped.
- `POST /api/client/join` — body `{ server: "host:port", player, uuid }`. Returns `{ tracked, action, message }` (plus `notified` for webhook rules, and `recorded` / `retentionDays` for allowed tracked servers). Posts the Discord webhook server-side when the matched rule is `webhook`, and stores the join for 7 days when the matched rule is `webhook` or `none`.
- `POST /api/link/claim` — body `{ code, player, uuid }` from the Minecraft mod. Validates the one-time link code, then links that Minecraft UUID to the Discord user who generated the code (moves the account if it was linked elsewhere; one Minecraft UUID belongs to one Discord user, one Discord user can have up to 10 Minecraft accounts).
- `GET /api/admin/config` / `PUT /api/admin/config` — admin-only (session cookie with `isAdmin`). `PUT` validates the whole config with `lib/config-schema.ts` before writing.
- `GET /api/admin/connections` — admin-only. Returns `{ connections, storage, error, retentionDays, now }` with active connections from the last 7 days, newest first.

### Endpoints used by the dashboard

- `GET /api/account/links` — signed-in users: lists their own linked Minecraft accounts.
- `DELETE /api/account/links?id=<linkId>` — signed-in users: unlinks one of their own Minecraft accounts.
- `POST /api/account/link-code` — signed-in users: creates a one-time link code (`SC-XXXXXXXX`, valid for 10 minutes) and replaces any previous code for that Discord user.

The Minecraft mod (`../Super-Client`, `TrustedManager`) fetches `/api/config` on startup and every 60 seconds, checks the server on `ConnectScreen.connect`, fails open (allows the connection) if the config endpoint is unreachable, and reports joins (both `webhook` and `none` rules) once `ClientboundLoginPacket` arrives. It also intercepts `/superclient link <code>` (or `/sc link <code>`) in chat and calls `POST /api/link/claim` without sending the command to the server.

### User dashboard & account linking

`/dashboard` is available to any signed-in Discord user (unauthenticated visitors are redirected to `/login?next=/dashboard`).

1. In **Minecraft accounts**, click **Generate link code** to create a one-time code for 10 minutes.
2. In Minecraft with SuperClient, type `/superclient link SC-XXXXXXXX` in chat. The mod sends the code plus the current player's username and UUID to `/api/link/claim`.
3. The dashboard polls `/api/account/links` every few seconds while a code is active and lists the account as soon as the link lands.

Link rules:

- A Minecraft UUID can be linked to only one Discord account at a time. Running a code from another Discord account moves it there.
- One Discord account can link multiple Minecraft accounts (up to 10). Unlink individual accounts from the dashboard.
- Link codes are single-use, expire after 10 minutes, and are stored with a TTL index in MongoDB.

**Server history** on the dashboard is split into two separate tabs:

- **Your server history** — always shown. Active connections (last 7 days) whose player UUID matches one of your linked Minecraft accounts.
- **Shared servers** — only shown when you have access to at least one tracked server. Lists each tracked server where your Discord ID is in its `viewers` list (admins see every tracked server), with every player's join history from the last 7 days. Servers without a grant never appear, and the tab is hidden for users with no viewer access.

**Access keys** and **API keys** are placeholders and show "Coming soon".

### MongoDB setup

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas) (or use any MongoDB deployment).
2. Create a database user and allow access from Vercel (Atlas: Network Access → allow `0.0.0.0/0`, or the Vercel static IPs).
3. Copy the connection string into `MONGODB_URI` in `.env.local` and in Vercel → Project → Settings → Environment Variables. Optionally set `MONGODB_DB` (default `superclient`).
4. Collections and indexes are created automatically on first use:
   - `config` — one document (`_id: "site"`) with client settings and tracked servers (including `viewers`).
   - `connections` — tracked-server joins; TTL index `expiresAt_ttl` on `expiresAt` (`expireAfterSeconds: 0`) deletes each join one week after it was recorded. Reads also filter expired joins, so the 7-day limit holds even before the TTL monitor runs or in the in-memory fallback.
   - `account_links` — linked Minecraft accounts; unique index on `minecraftUuid`, index on `discordId`.
   - `link_codes` — one-time link codes; unique index on `code`, TTL index `expiresAt_ttl` on `expiresAt`, index on `discordId`.

Without `MONGODB_URI`, `/admin` and `/dashboard` show warnings and saves/connections/links go to in-memory stores (fine for local testing, not persistent).

---

## How the login works

```
Browser                Next.js site                       Discord
   │  GET /api/auth/login?next=/admin
   │─────────────────────────▶│
   │                          │ random state; set sc_oauth_state + sc_oauth_next (10 min, HTTP-only, path /api/auth)
   │◀── 307 to discord.com/oauth2/authorize ──│
   │───────────────────────────────────────────────────────────▶│
   │◀── 302 /api/auth/callback/discord?code=…&state=… ──────────│
   │                          │ verify state === sc_oauth_state
   │                          │ POST /api/oauth2/token  (code → access token)
   │                          │ GET  /users/@me         (profile)
   │                          │ GET  /users/@me/guilds/{guildId}/member (roles; 403/404 = no roles)
   │                          │ isAdmin = hasAdminRole(roles, DISCORD_ADMIN_ROLE_IDS)
   │                          │ set sc_session (HMAC signed, HTTP-only, 7 days); clear OAuth cookies
   │◀── 307 to `next` (default /dashboard) ──│
```

- **Everyone can sign in** with Discord. After sign-in users land on `/dashboard`; a non-admin who opens `/admin` sees an access-denied page rather than a broken redirect. `/admin` itself redirects unauthenticated visitors to `/login?next=/admin`, and `/dashboard` redirects to `/login?next=/dashboard`. The header account menu and mobile menu show a **Dashboard** link to signed-in users and an **Admin panel** link only to admins.
- **Session contents** (`sc_session`): Discord ID, username, global name, avatar hash, `inGuild`, `isAdmin`, issued-at and expiry. Signed with HMAC-SHA256, readable but tamper-evident. It never contains the Discord access token, client secret or role IDs.
- **Same-origin only redirects:** the `next` target goes through `safeNextPath` (rejects absolute URLs, protocol-relative `//`, backslashes, control characters and over-long values).
- **Cookies:** `HttpOnly`, `SameSite=Lax`, and `Secure` whenever `APP_URL` is HTTPS (or the request itself is HTTPS when `APP_URL` is unset). `sc_oauth_state` / `sc_oauth_next` live under `/api/auth` only.
- **Sign out** is a `POST /api/auth/logout` that clears the cookie and redirects home (or a safe `next`, e.g. `/login`).

### Role gating notes

- Roles are read **at sign-in only**. Removing someone's Discord role doesn't revoke an existing session; it expires within 7 days (or sooner if they sign out).
- To revoke **every** active session immediately, rotate `SESSION_SECRET`.
- A `403`/`404` from the guild member endpoint (user not in the server, or the OAuth grant was removed) is treated as "no roles", not as an error.
- `DISCORD_ADMIN_ROLE_IDS` is a list, so you can map several roles (e.g. Owner, Admin, Moderator) to the admin area.

### Error codes on `/login`

`config` (missing env), `cancelled` (user pressed Cancel / access denied at Discord), `state` (missing code, forged or expired state), `discord` (token exchange, profile or member lookup failed unexpectedly).

---

## Project structure

```
website/
├─ app/
│  ├─ layout.tsx                 # metadata, fonts, header + footer; reads the session cookie
│  ├─ page.tsx                   # home page
│  ├─ globals.css                # design system + component styles + animations
│  ├─ login/page.tsx             # Discord sign-in card, error states, signed-in status
│  ├─ admin/page.tsx             # admin panel (admins) / access denied (everyone else)
│  ├─ dashboard/page.tsx         # signed-in user dashboard
│  ├─ docs/page.tsx              # documentation
│  ├─ privacy/page.tsx           # privacy policy
│  ├─ terms/page.tsx             # terms of service
│  ├─ not-found.tsx              # 404
│  ├─ icon.png, apple-icon.png, opengraph-image.png
│  └─ api/
│     ├─ auth/
│     │  ├─ login/route.ts       # builds the Discord authorize redirect + state cookie
│     │  ├─ callback/discord/route.ts # token exchange, role check, session cookie
│     │  └─ logout/route.ts      # POST: clears the session
│     ├─ account/link-code/route.ts # signed-in: create one-time Minecraft link code
│     ├─ account/links/route.ts  # signed-in: list / unlink own Minecraft accounts
│     ├─ link/claim/route.ts     # mod: claim a link code for the current Minecraft account
│     ├─ client/join/route.ts    # mod: record joins / post Discord webhooks
│     ├─ config/route.ts         # public runtime config
│     └─ admin/                  # admin-only config + connections
├─ components/
│  ├─ site-header.tsx            # auth-aware header, account menu, mobile menu
│  ├─ admin-panel.tsx            # tabbed admin panel
│  ├─ dashboard-panel.tsx        # tabbed user dashboard
│  ├─ site-footer.tsx
│  ├─ client-showcase.tsx        # tabs + interactive client window mock
│  ├─ esp-preview.tsx            # SVG visual overlay preview
│  ├─ presence-preview.tsx       # Discord Rich Presence card
│  ├─ module-catalog.tsx         # filterable/searchable module grid
│  ├─ rotating-word.tsx
│  └─ icons.tsx
├─ lib/
│  ├─ content.ts                 # site constants, 35 modules, FAQs, stats
│  ├─ session.ts                 # signed token create/verify, safeNextPath, cookie names
│  ├─ auth-config.ts             # env parsing + validation (missing-env reporting)
│  ├─ discord.ts                 # authorize URL, code exchange, profile/member/role helpers
│  ├─ auth.ts                    # getSession, origin/cookie helpers (server-only)
│  ├─ account-links-schema.ts    # pure link-code / Minecraft UUID helpers
│  ├─ account-links.ts           # MongoDB/memory linked accounts + link codes
│  ├─ dashboard-schema.ts        # per-user server history scoping
│  ├─ connections-schema.ts      # connection record, grouping and summaries
│  ├─ connections.ts             # MongoDB/memory connection store with TTL
│  └─ user.ts                    # client-safe display name / avatar helpers
├─ tests/                        # node:test suites for session, config and Discord helpers
├─ scripts/make-test-session.mts # local QA helper: prints a signed sc_session token
├─ public/                       # logo.png, icon-512.png, og.png
├─ next.config.ts                # security headers, no x-powered-by
└─ .env.example
```

`lib/content.ts` is the single source of truth for module names/descriptions, counts, stats, FAQ copy and site links. Update it there and the home page, docs and admin catalog all follow.

---

## Testing

`npm test` runs unit tests that don't need network or a browser:

- `tests/session.test.ts` — token round-trip, default 7-day expiry, tampered payload, wrong secret, expired token, malformed signed payload, `safeNextPath` cases.
- `tests/auth-config.test.ts` — missing env reporting, URL normalization, fail-closed role/secret handling, fallbacks.
- `tests/discord.test.ts` — authorize URL (scopes, state, `prompt=consent`), code exchange, token-exchange failure, profile + role parsing, 403/404 treated as no membership, `hasAdminRole`.
- `tests/site-config.test.ts` — server-address parsing, config validation, Discord webhook validation, tracked-server matching (exact port wins over wildcard), public config stripping webhook URLs, join decisions and webhook posting.
- `tests/connections.test.ts` — one-week connection retention, record building, active/expired checks, grouping (including removed rules) and per-server summaries.
- `tests/dashboard.test.ts` — Minecraft UUID/code normalization, link building, one-time codes, multiple accounts per Discord user, ownership moves, the 10-account cap, unlinking, and dashboard history scoping (own joins, viewer grants, admin access, expiry filtering).

Real Discord OAuth needs your own Discord app credentials. To exercise the UI without them, set dummy env values and sign a test cookie with your `SESSION_SECRET`:

```bash
node --import tsx scripts/make-test-session.mts           # admin session token
node --import tsx scripts/make-test-session.mts --user    # non-admin session token
```

The helper reads `SESSION_SECRET` from the environment or `.env.local` (or pass `--secret <value>` / `--username <name>` / `--days <n>`) and prints the token to stdout. Set it as the `sc_session` cookie for `localhost:3000`.

A test cookie with `isAdmin: true` opens `/admin` and `/dashboard`; `isAdmin: false` opens `/dashboard` but shows the access-denied page on `/admin`; no cookie redirects `/dashboard` to `/login?next=/dashboard` and `/admin` to `/login?next=/admin`.

---

## Deploying on Vercel

The repo root **is** the Next.js app — no monorepo/subdirectory configuration needed. Vercel auto-detects Next.js 16, uses `npm install` + `npm run build`, and `package.json` pins Node `22.x` — the oldest version Vercel currently offers (Vercel supports 22.x, 24.x and 26.x; Node 20 is no longer available there, and Next.js 16 requires Node ≥ 20.9).

### 1. Import the project

1. Go to [vercel.com/new](https://vercel.com/new) → **Import Git Repository** → `superclient-official/website`.
2. Leave the defaults: Framework Preset **Next.js**, Root Directory `./`, Build Command `next build`, Install Command `npm install`. The checked-in `vercel.json` forces these too (`framework: nextjs`, `buildCommand: next build`), so the project is configured correctly even if the dashboard was set up differently. **Do not** pick the "Other" framework preset — under "Other", Vercel treats the deployment as static and only serves `public/`.
3. Open **Environment Variables** before the first deploy and add the variables below.

### 2. Environment variables

Add each one to **Production** (and **Preview** if you want preview builds to render the same, though OAuth login on preview URLs won't work — see notes).

| Name | Value | Environments |
| --- | --- | --- |
| `APP_URL` | `https://www.superclient.org` | Production |
| `DISCORD_CLIENT_ID` | from the Discord Developer Portal → OAuth2 | Production, Preview |
| `DISCORD_CLIENT_SECRET` | from the Discord Developer Portal → OAuth2 | Production, Preview |
| `DISCORD_GUILD_ID` | SuperClient server ID (Developer Mode → Copy Server ID) | Production, Preview |
| `DISCORD_ADMIN_ROLE_IDS` | comma-separated admin role IDs, e.g. `111…,222…` | Production, Preview |
| `DISCORD_ADMIN_ROLE_LABEL` | `SuperClient Admin` (optional) | Production, Preview |
| `SESSION_SECRET` | output of `openssl rand -base64 48` (≥ 32 chars) | Production, Preview |
| `MONGODB_URI` | MongoDB connection string (Atlas or self-hosted) | Production, Preview |
| `MONGODB_DB` | `superclient` (optional, this is the default) | Production, Preview |

Generate the secret in PowerShell if you don't have OpenSSL:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

Use the **same** `SESSION_SECRET` for Preview and Production only if you want a preview session cookie to stay valid on production; otherwise keep them separate. Changing `SESSION_SECRET` later signs everyone out immediately.

Set `APP_URL` for **Production** only. Preview deployments should either leave it unset (the app then uses the deployment's own origin) or they'll redirect OAuth callbacks to production.

### 3. Domains

In the Vercel project → **Settings → Domains**, add both `superclient.org` and `www.superclient.org`, and make **`www.superclient.org` the primary/production domain** so Vercel redirects the apex to `www`. That keeps the OAuth callback on one canonical origin: `https://www.superclient.org/api/auth/callback/discord`.

Make sure that exact callback is listed in the Discord Developer Portal → OAuth2 → Redirects (alongside `http://localhost:3000/api/auth/callback/discord`). Point the domain's DNS at Vercel as instructed there (apex `A` record / `www` `CNAME`, or Vercel nameservers).

### 4. CLI alternative (optional)

```bash
npm i -g vercel
vercel link                       # link this folder to the Vercel project
vercel env add SESSION_SECRET production   # repeat for each variable
vercel --prod                     # build + deploy to production
```

Or simply push to `main` once the project is connected — every push to `main` deploys to production, other branches/PRs get preview URLs.

### 5. Post-deploy checklist

- [ ] `https://www.superclient.org` loads over HTTPS; `https://superclient.org` redirects to `www`.
- [ ] Signed out, `https://www.superclient.org/admin` redirects to `/login?next=/admin` and `/dashboard` redirects to `/login?next=/dashboard`, while no public page, `robots.txt` or the sitemap mentions `/admin`, `/login` or `/dashboard`.
- [ ] Discord login with an admin-role account lands on the `/admin` panel; the **Session** card shows the live countdown and the storage badge reads **Storage: MongoDB**.
- [ ] Saving a new version/module/category value in `/admin` updates the public home page, docs and footer, and `https://www.superclient.org/api/config` reflects it.
- [ ] Joining an allowed tracked server makes it appear under the **Connections** tab with an expiry one week after the join; the MongoDB `connections` collection has the `expiresAt_ttl` index.
- [ ] `https://www.superclient.org/api/config` returns `trackedServers` without any webhook URLs, notes or viewer IDs.
- [ ] Discord login lands on `/dashboard`; a non-admin sees the dashboard and gets the access-denied page on `/admin`.
- [ ] The header account menu shows **Dashboard** to signed-in users and **Admin panel** only to admins; the mobile menu shows **Open dashboard** (plus **Admin panel** for admins).
- [ ] Generating a link code, running `/superclient link <code>` in Minecraft, and refreshing the dashboard links the Minecraft account; the **MongoDB `account_links` collection** has the `minecraftUuid_unique` and `discordId_idx` indexes.
- [ ] Adding a Discord user ID to a tracked server's **History viewers** lets that user see the server's full connection history on their dashboard; other non-admin users do not see it.
- [ ] Sign out clears the session and the header returns to **Login with Discord**.
- [ ] `https://www.superclient.org/robots.txt` and `/sitemap.xml` resolve and point at `www.superclient.org`.

### Troubleshooting: only `/logo.png`, `/icon-512.png` and `/og.png` load (everything else is `404 NOT_FOUND`)

That means Vercel deployed the site as a **static "Other" project**: it published the `public/` folder and never ran the Next.js build, so there are no pages or API routes. Fix either way:

- **In the repo (already done):** `vercel.json` pins `"framework": "nextjs"`, `"buildCommand": "next build"` and `"outputDirectory": null`, which overrides the dashboard's preset on the next deployment. Just push / redeploy.
- **In the Vercel dashboard:** Project → **Settings → Build and Deployment** → set **Framework Preset** to **Next.js**, leave **Root Directory** `./`, **Build Command** `next build`, **Output Directory** `.next` (or default), **Install Command** `npm install`, then redeploy the latest `main` commit (Deployments → ⋯ → Redeploy, or push a new commit).

After a correct deployment, `/` returns the marketing page (HTML, `200`) and `/_next/static/…` assets exist; `/robots.txt`, `/sitemap.xml` and `/docs` resolve too. If the dashboard's **Ignored Build Step** was customised, reset it to the default.

### Vercel notes

- **Preview logins:** Discord only allows exact redirect URIs, so OAuth sign-in is only wired for production (`www`) and localhost. On `*.vercel.app` preview URLs, clicking *Continue with Discord* will fail at Discord's token exchange and show the generic "Discord couldn't complete the sign-in" message. To test login on a preview, register that stable preview alias URL at Discord and set `APP_URL` to it for the Preview environment.
- **Deployment protection:** don't enable Vercel Authentication / Password Protection on Production (or the OAuth callback will be gated by Vercel's login). Standard protection on preview deployments is fine.
- **MongoDB stores the runtime config, connections, linked accounts and link codes** — no cron or special functions config is required; everything runs in the default serverless functions, and TTL indexes handle expiry. The home page is dynamic because the header reads the session cookie; that's expected, no caching setup needed.
- **Region:** any default region works; auth only talks to `discord.com` from the serverless function.
- **Secrets stay server-side:** only `DISCORD_*` and `SESSION_SECRET` are read in server code; nothing is exposed as `NEXT_PUBLIC_*`. The dashboard health check only reports whether settings are present, never their values.
- **Rotating `SESSION_SECRET`** in Vercel env vars and redeploying revokes every active admin session immediately.

The app also runs on any other Node host that supports Next.js 16 (`npm run build` then `npm run start`); if TLS is terminated at a proxy, make sure `X-Forwarded-Proto` is passed through so cookies are marked `Secure`.

---

## Content & assets

- Module list and counts (Movement 15, Combat 1, Visual 5, Utility 14) come from the plugin source in the parent repo; Minecraft build `v1.1.1` on Fabric `1.21.11`, default GUI key `Right Shift`.
- Roblox copy presents the client as in development — it has not been released yet; release updates are announced in Discord.
- Logo, icons and the Open Graph image (`1200×630`) were derived from the plugin's logo and live in `public/` and `app/`.
- Site links: `https://superclient.org`, `https://discord.gg/superclient`, `https://github.com/superclient-official`.

SuperClient is not affiliated with Mojang Studios, Microsoft, Roblox Corporation or Discord Inc.
