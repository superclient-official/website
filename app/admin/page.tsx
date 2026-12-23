import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Blocks,
  Check,
  Clock,
  ExternalLink,
  FileText,
  Github,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { DiscordIcon } from "@/components/icons";
import { getAuthState, getSession } from "@/lib/auth";
import { categoryCounts, categoryMeta, categoryOrder, modules, site } from "@/lib/content";
import type { Session } from "@/lib/session";
import { discordAvatarUrl, displayName } from "@/lib/user";

export const metadata: Metadata = {
  title: "Admin",
  description: "SuperClient admin dashboard.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function formatExpiry(exp: number): string {
  return `${new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(exp * 1000))} UTC`;
}

export default async function AdminPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login?next=/admin");
  }

  const authState = getAuthState();

  if (!session.isAdmin) {
    return <AccessDenied session={session} roleLabel={authState.adminRoleLabel} />;
  }

  return <AdminDashboard session={session} authState={authState} />;
}

type AuthState = ReturnType<typeof getAuthState>;

function AccessDenied({ session, roleLabel }: { session: Session; roleLabel: string }) {
  return (
    <section className="relative overflow-hidden pb-24 pt-[calc(var(--header-height)+3.5rem)] md:pb-32 md:pt-[calc(var(--header-height)+5.5rem)]">
      <div
        aria-hidden="true"
        className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-36 h-80 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-[rgba(255,23,68,0.16)] blur-[120px]"
      />
      <div className="container-x relative">
        <div className="flex justify-center">
          <div className="auth-card animate-rise">
            <div className="flex flex-col items-center text-center">
              <span className="icon-tile icon-tile-red h-14 w-14 rounded-2xl">
                <ShieldAlert size={26} aria-hidden="true" />
              </span>
              <span className="pill mt-5 border-[rgba(255,23,68,0.28)] text-[#ff9caf]">
                <span className="status-dot status-dot-red" aria-hidden="true" />
                403 · Access denied
              </span>
              <h1 className="mt-5 font-display text-[clamp(2rem,4.4vw,2.7rem)] font-bold leading-[1.04] text-white">
                This area is for admins.
              </h1>
              <p className="mt-3 max-w-md text-[0.94rem] leading-[1.75] text-[#9aa8c5]">
                You&apos;re signed in, but this Discord account doesn&apos;t hold the required{" "}
                <strong className="font-semibold text-white">{roleLabel}</strong> role in the
                SuperClient Discord server. That role is what unlocks{" "}
                <span className="font-mono text-[0.86em] text-[#bfeaff]">superclient.org/admin</span>.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-[rgba(79,195,247,0.16)] bg-[rgba(8,8,25,0.62)] p-4">
              <div className="flex items-center gap-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={discordAvatarUrl(session, 128)}
                  alt={`${displayName(session)}'s Discord avatar`}
                  width={52}
                  height={52}
                  className="flex-none rounded-full border-2 border-[rgba(255,23,68,0.35)] bg-[#0d0d2e] object-cover"
                  style={{ width: 52, height: 52 }}
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0 text-left">
                  <p className="truncate font-display text-base font-semibold text-white">
                    {displayName(session)}
                  </p>
                  <p className="truncate font-mono text-xs text-[#8fa0c2]">@{session.username}</p>
                  <p className="mt-1 font-mono text-[0.64rem] uppercase tracking-[0.08em] text-[#ff9caf]">
                    {session.inGuild ? "No matching admin role" : "Not detected in the SuperClient server"}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Link href="/" className="btn btn-primary w-full">
                <ArrowLeft size={16} aria-hidden="true" />
                Back to superclient.org
              </Link>
              <form action="/api/auth/logout?next=/login" method="post" className="w-full">
                <button type="submit" className="btn btn-danger w-full">
                  <LogOut size={15} aria-hidden="true" />
                  Sign out
                </button>
              </form>
            </div>

            <p className="mt-5 text-center text-xs leading-relaxed text-[#7d8ba9]">
              Think this is a mistake? Ask a server admin to check your Discord roles, then sign
              out and sign in again so the new role is picked up.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function AdminDashboard({ session, authState }: { session: Session; authState: AuthState }) {
  const name = displayName(session);
  const expiry = formatExpiry(session.exp);
  const started = formatExpiry(session.iat);
  const roleLabel = authState.adminRoleLabel;
  const missing = authState.missing;
  const missingSession = missing.some((item) => item.startsWith("SESSION_SECRET"));

  const configChecks = [
    {
      label: "Discord OAuth client",
      detail:
        missing.includes("DISCORD_CLIENT_ID") || missing.includes("DISCORD_CLIENT_SECRET")
          ? "DISCORD_CLIENT_ID or DISCORD_CLIENT_SECRET is missing"
          : "Client ID and secret are set",
      ok: !missing.includes("DISCORD_CLIENT_ID") && !missing.includes("DISCORD_CLIENT_SECRET"),
    },
    {
      label: "Discord server",
      detail: authState.guildId ? `Guild ${authState.guildId}` : "DISCORD_GUILD_ID is missing",
      ok: Boolean(authState.guildId),
    },
    {
      label: "Admin role mapping",
      detail:
        authState.adminRoleIds.length > 0
          ? `${authState.adminRoleIds.length} role ID${authState.adminRoleIds.length === 1 ? "" : "s"} mapped to “${roleLabel}”`
          : "DISCORD_ADMIN_ROLE_IDS is missing",
      ok: authState.adminRoleIds.length > 0,
    },
    {
      label: "Session signing",
      detail: missingSession
        ? "SESSION_SECRET must be at least 32 characters"
        : "HMAC-SHA256 signed, HTTP-only cookie",
      ok: !missingSession,
    },
    {
      label: "Public origin",
      detail: authState.appUrl ?? "APP_URL not set — falling back to request origin",
      ok: Boolean(authState.appUrl),
    },
  ];

  return (
    <section className="relative overflow-hidden pb-24 pt-[calc(var(--header-height)+2.25rem)] md:pt-[calc(var(--header-height)+3.25rem)]">
      <div
        aria-hidden="true"
        className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-[28rem] opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/3 h-72 w-[38rem] rounded-full bg-[rgba(26,26,255,0.22)] blur-[120px]"
      />

      <div className="container-x relative">
        <div className="grid gap-7 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-8">
          {/* Sidebar ---------------------------------------------------- */}
          <aside className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:self-start">
            <div className="card p-3">
              <div className="rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.65)] p-3.5">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={discordAvatarUrl(session, 128)}
                    alt=""
                    width={44}
                    height={44}
                    className="h-11 w-11 flex-none rounded-full border border-[rgba(79,195,247,0.4)] bg-[#0d0d2e] object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{name}</p>
                    <p className="truncate font-mono text-[0.68rem] text-[#8fa0c2]">@{session.username}</p>
                  </div>
                </div>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[rgba(43,213,118,0.3)] bg-[rgba(43,213,118,0.1)] px-2 py-0.5 text-[0.64rem] font-semibold text-[#7ce8ad]">
                  <ShieldCheck size={12} aria-hidden="true" />
                  {roleLabel}
                </span>
              </div>

              <nav aria-label="Admin sections" className="mt-3 grid gap-1">
                <a href="#overview" className="admin-sidebar-link" data-active="true">
                  <LayoutDashboard size={16} aria-hidden="true" />
                  Overview
                </a>
                <a href="#access" className="admin-sidebar-link">
                  <KeyRound size={16} aria-hidden="true" />
                  Access &amp; session
                </a>
                <a href="#configuration" className="admin-sidebar-link">
                  <ShieldCheck size={16} aria-hidden="true" />
                  Configuration
                </a>
                <a href="#catalog" className="admin-sidebar-link">
                  <Layers size={16} aria-hidden="true" />
                  Module catalog
                </a>
              </nav>

              <div className="mt-3 grid gap-1.5 border-t border-[rgba(79,195,247,0.1)] pt-3">
                <Link href="/" className="admin-sidebar-link">
                  <ArrowLeft size={16} aria-hidden="true" />
                  Back to website
                </Link>
                <a href="/docs" className="admin-sidebar-link">
                  <FileText size={16} aria-hidden="true" />
                  Documentation
                </a>
                <form action="/api/auth/logout" method="post">
                  <button type="submit" className="admin-sidebar-link w-full border-0 bg-transparent text-left font-[inherit] text-[#ff9caf] hover:text-white">
                    <LogOut size={16} aria-hidden="true" />
                    Sign out
                  </button>
                </form>
              </div>
            </div>
          </aside>

          {/* Main ------------------------------------------------------- */}
          <div className="min-w-0 space-y-7">
            <header id="overview" className="scroll-mt-28">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="eyebrow">Admin control room</span>
                <span className="pill border-[rgba(43,213,118,0.3)] text-[#8beeb6]">
                  <span className="status-dot" aria-hidden="true" />
                  Access verified
                </span>
              </div>
              <h1 className="mt-4 font-display text-[clamp(2.1rem,4.6vw,3.3rem)] font-bold leading-[1.03] tracking-[-0.04em] text-white">
                Welcome back, <span className="text-gradient">{name}.</span>
              </h1>
              <p className="mt-4 max-w-2xl text-[0.98rem] leading-[1.75] text-[#9aa8c5]">
                You&apos;re in the SuperClient admin area because your Discord account holds the{" "}
                <strong className="font-semibold text-white">{roleLabel}</strong> role. This page gives
                you the current site, session and client overview at a glance.
              </p>
            </header>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Modules in current build" value={String(modules.length)} hint={`Across ${categoryOrder.length} categories`} icon={<Layers size={18} aria-hidden="true" />} />
              <StatCard label="Minecraft build" value={`v${site.version}`} hint={`Fabric · ${site.minecraftVersion}`} icon={<Blocks size={18} aria-hidden="true" />} />
              <StatCard label="Platforms live" value="1" hint="Minecraft · Roblox in development" icon={<ShieldCheck size={18} aria-hidden="true" />} />
              <StatCard label="Session expires" value={new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(session.exp * 1000))} hint={expiry.split(", ").slice(-2).join(", ")} icon={<Clock size={18} aria-hidden="true" />} />
            </div>

            <div className="grid gap-5 xl:grid-cols-2">
              {/* Access & session */}
              <article id="access" className="card scroll-mt-28 p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">Access &amp; session</p>
                    <h2 className="mt-3 font-display text-xl font-semibold text-white">Why you&apos;re in</h2>
                  </div>
                  <span className="icon-tile">
                    <KeyRound size={19} aria-hidden="true" />
                  </span>
                </div>

                <ul className="mt-5 space-y-3.5">
                  <CheckRow ok label="Discord account linked" detail={`Signed in as @${session.username}`} />
                  <CheckRow
                    ok={session.inGuild}
                    label="SuperClient Discord membership"
                    detail={session.inGuild ? "You're a member of the configured server" : "Membership couldn't be confirmed at sign-in"}
                  />
                  <CheckRow ok label={`Admin role: ${roleLabel}`} detail="Matched against DISCORD_ADMIN_ROLE_IDS" />
                  <CheckRow ok label="Signed session cookie" detail={`Issued ${started}`} />
                </ul>

                <div className="mt-5 rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-3.5 text-xs leading-relaxed text-[#8f9dba]">
                  <strong className="font-semibold text-[#dbe7fb]">How access works:</strong> roles are
                  checked when Discord sends you back to the site. Your session lasts up to 7 days;
                  after signing in again, the role check runs from scratch. To revoke every session
                  immediately, rotate <code className="font-mono text-[#bfeaff]">SESSION_SECRET</code>.
                </div>
              </article>

              {/* Configuration */}
              <article id="configuration" className="card scroll-mt-28 p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">Configuration</p>
                    <h2 className="mt-3 font-display text-xl font-semibold text-white">Auth health check</h2>
                  </div>
                  <span className={`icon-tile ${missing.length > 0 ? "icon-tile-red" : ""}`}>
                    <ShieldCheck size={19} aria-hidden="true" />
                  </span>
                </div>

                <ul className="mt-5 space-y-3">
                  {configChecks.map((check) => (
                    <li key={check.label} className="flex items-start gap-2.5">
                      {check.ok ? (
                        <span className="mt-0.5 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full bg-[rgba(43,213,118,0.12)] text-[#58dd90]">
                          <Check size={13} aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="mt-0.5 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full bg-[rgba(255,23,68,0.12)] text-[#ff6b85]">
                          <TriangleAlert size={13} aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#e3edfc]">{check.label}</p>
                        <p className="mt-0.5 break-words text-xs leading-relaxed text-[#8593b0]">{check.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <p className="mt-5 text-xs leading-relaxed text-[#7f8dab]">
                  Secrets are never shown here. This panel only reports whether each required setting
                  is present. Callback URL:{" "}
                  <code className="break-all font-mono text-[0.92em] text-[#bfeaff]">
                    {(authState.appUrl ?? site.url) + "/api/auth/callback/discord"}
                  </code>
                </p>
              </article>
            </div>

            {/* Module catalog */}
            <article id="catalog" className="card scroll-mt-28 p-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">Module catalog</p>
                  <h2 className="mt-3 font-display text-xl font-semibold text-white">
                    Everything in SuperClient v{site.version}
                  </h2>
                </div>
                <p className="font-mono text-[0.66rem] uppercase tracking-[0.1em] text-[#7483a1]">
                  {modules.length} modules · {categoryOrder.length} categories
                </p>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {categoryOrder.map((category) => {
                  const meta = categoryMeta[category];
                  const count = categoryCounts[category];
                  const percentage = Math.round((count / modules.length) * 100);
                  return (
                    <div key={category} className="rounded-xl border border-[rgba(79,195,247,0.12)] bg-[rgba(8,8,25,0.55)] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-display text-base font-semibold text-white">{meta.label}</p>
                        <span className="font-mono text-sm font-semibold text-[#4fc3f7]">{count}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#8795b2]">{meta.blurb}</p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[rgba(79,195,247,0.1)]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${percentage}%`, background: `linear-gradient(90deg, #1a1aff, ${meta.color})` }}
                        />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {modules
                          .filter((module) => module.category === category)
                          .map((module) => (
                            <span
                              key={module.name}
                              className="rounded-md border border-[rgba(79,195,247,0.12)] bg-[rgba(13,13,46,0.65)] px-1.5 py-0.5 font-mono text-[0.64rem] text-[#b7c6e3]"
                            >
                              {module.name}
                            </span>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>

            {/* Quick actions */}
            <article className="card p-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">Quick actions</p>
                  <h2 className="mt-3 font-display text-xl font-semibold text-white">Where things happen</h2>
                </div>
                <p className="max-w-md text-xs leading-relaxed text-[#8190ad]">
                  Community management and releases happen in Discord and on GitHub. These open in a
                  new tab.
                </p>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <QuickLink href={site.discord} label="Discord server" hint="Announcements & support" icon={<DiscordIcon className="text-lg" />} />
                <QuickLink href={site.github} label="GitHub org" hint="Source & releases" icon={<Github size={18} aria-hidden="true" />} />
                <QuickLink href="/docs" label="Documentation" hint="Setup, GUI & modules" icon={<FileText size={18} aria-hidden="true" />} external={false} />
                <QuickLink href="/" label="Public website" hint="superclient.org" icon={<ExternalLink size={18} aria-hidden="true" />} external={false} />
              </div>

              <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-[#7f8dab]">
                <ShieldAlert size={14} aria-hidden="true" className="mt-0.5 flex-none text-[#ff8fa3]" />
                Admin access is tied to Discord roles. If you remove someone&apos;s admin role, their
                existing session stays valid until it expires or you rotate the session secret.
              </p>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">{label}</p>
        <span className="text-[#4fc3f7]">{icon}</span>
      </div>
      <p className="mt-2.5 font-display text-[2rem] font-bold leading-none text-white">{value}</p>
      <p className="mt-2 text-xs text-[#8593b0]">{hint}</p>
    </div>
  );
}

function CheckRow({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <li className="flex items-start gap-2.5">
      {ok ? (
        <span className="mt-0.5 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full bg-[rgba(43,213,118,0.12)] text-[#58dd90]">
          <Check size={13} aria-hidden="true" />
        </span>
      ) : (
        <span className="mt-0.5 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full bg-[rgba(255,23,68,0.12)] text-[#ff6b85]">
          <TriangleAlert size={13} aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium text-[#e3edfc]">{label}</p>
        <p className="mt-0.5 break-words text-xs leading-relaxed text-[#8593b0]">{detail}</p>
      </div>
    </li>
  );
}

function QuickLink({
  href,
  label,
  hint,
  icon,
  external = true,
}: {
  href: string;
  label: string;
  hint: string;
  icon: React.ReactNode;
  external?: boolean;
}) {
  const className =
    "group flex items-center gap-3 rounded-xl border border-[rgba(79,195,247,0.12)] bg-[rgba(8,8,25,0.55)] p-3.5 transition hover:border-[rgba(79,195,247,0.38)] hover:bg-[rgba(14,15,42,0.85)]";
  const inner = (
    <>
      <span className="icon-tile h-10 w-10 rounded-xl">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-white">{label}</span>
        <span className="mt-0.5 block truncate text-xs text-[#8593b0]">{hint}</span>
      </span>
      <ArrowUpRight size={15} aria-hidden="true" className="flex-none text-[#6f7d9b] transition group-hover:text-[#4fc3f7]" />
    </>
  );

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {inner}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {inner}
    </Link>
  );
}
