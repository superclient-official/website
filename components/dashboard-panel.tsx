"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  Check,
  Clock,
  Code,
  Database,
  FileText,
  Gamepad2,
  KeyRound,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Users,
} from "lucide-react";
import type { TrackedServerAction } from "@/lib/config-schema";
import type { TrackedConnection } from "@/lib/connections-schema";
import type { DashboardHistory } from "@/lib/dashboard-schema";
import { formatMinecraftUuid, type MinecraftLink } from "@/lib/account-links-schema";
import type { Session } from "@/lib/session";
import { formatServerAddress } from "@/lib/tracked";
import { discordAvatarUrl, displayName } from "@/lib/user";

type Storage = "mongodb" | "memory";
type TabId = "overview" | "history" | "shared" | "accounts" | "access-keys" | "api-keys";
type Status = { kind: "idle" | "saved" | "error"; message: string };

type DashboardPanelProps = {
  session: Session;
  links: MinecraftLink[];
  linksStorage: Storage;
  linksError: string | null;
  history: DashboardHistory;
  connectionsStorage: Storage;
  connectionsError: string | null;
};

type ActiveLinkCode = {
  code: string;
  expiresAt: string;
};

const actionLabels: Record<TrackedServerAction, string> = {
  none: "Do nothing",
  cancel: "Cancel connection",
  webhook: "Notify Discord webhook",
};

function actionBadgeClass(action: TrackedServerAction): string {
  if (action === "cancel") return "border-[rgba(255,23,68,0.3)] bg-[rgba(255,23,68,0.1)] text-[#ff9caf]";
  if (action === "webhook") return "border-[rgba(79,195,247,0.3)] bg-[rgba(79,195,247,0.1)] text-[#9fdcff]";
  return "border-[rgba(133,147,176,0.3)] bg-[rgba(133,147,176,0.1)] text-[#b3c0d9]";
}

function formatUtc(seconds: number): string {
  const date = new Date(seconds * 1000);
  if (Number.isNaN(date.getTime())) return "—";
  return `${new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "UTC",
  }).format(date)} UTC`;
}

function formatIsoUtc(iso: string | null): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "—";
  return formatUtc(Math.floor(ms / 1000));
}

function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m ${secs}s`;
  if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}

function secondsUntil(iso: string, nowMs: number): number {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return 0;
  return Math.max(0, (ms - nowMs) / 1000);
}

function linksSignature(links: MinecraftLink[]): string {
  return links
    .map((link) => `${link.id}:${link.minecraftName}:${link.minecraftUuid}`)
    .sort()
    .join("|");
}

export function DashboardPanel({
  session,
  links: initialLinks,
  linksStorage: initialLinksStorage,
  linksError: initialLinksError,
  history,
  connectionsStorage,
  connectionsError,
}: DashboardPanelProps) {
  const router = useRouter();
  const name = displayName(session);

  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle", message: "" });

  const [links, setLinks] = useState<MinecraftLink[]>(initialLinks);
  const [linksStorage, setLinksStorage] = useState<Storage>(initialLinksStorage);
  const [linksError, setLinksError] = useState<string | null>(initialLinksError);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [linkCode, setLinkCode] = useState<ActiveLinkCode | null>(null);
  const [codeBusy, setCodeBusy] = useState(false);
  const [checkingLinks, setCheckingLinks] = useState(false);
  const [unlinkingId, setUnlinkingId] = useState<string | null>(null);
  const baselineSigRef = useRef<string | null>(null);
  const initialLinksKeyRef = useRef<string>("");

  const [ownSearch, setOwnSearch] = useState("");
  const [sharedSearch, setSharedSearch] = useState("");

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Keep local link state in sync with fresh server props after router.refresh().
  useEffect(() => {
    const key = linksSignature(initialLinks);
    if (key !== initialLinksKeyRef.current) {
      initialLinksKeyRef.current = key;
      setLinks(initialLinks);
      setLinksStorage(initialLinksStorage);
      setLinksError(initialLinksError);
    }
  }, [initialLinks, initialLinksStorage, initialLinksError]);

  const refreshLinks = useCallback(
    async (manual: boolean) => {
      setCheckingLinks(true);
      if (manual) setLinkError(null);
      try {
        const response = await fetch("/api/account/links", { cache: "no-store" });
        const data = (await response.json().catch(() => ({}))) as {
          links?: MinecraftLink[];
          storage?: Storage;
          error?: string | null;
        };
        if (!response.ok || !Array.isArray(data.links)) {
          if (manual) setLinkError(data.error ?? "Could not refresh linked accounts.");
          return;
        }
        setLinks(data.links);
        setLinksStorage(data.storage === "mongodb" ? "mongodb" : "memory");
        setLinksError(typeof data.error === "string" ? data.error : null);

        const baseline = baselineSigRef.current;
        if (baseline !== null && linksSignature(data.links) !== baseline) {
          baselineSigRef.current = null;
          setLinkCode(null);
          setStatus({ kind: "saved", message: "Minecraft account linked to your Discord account." });
          router.refresh();
        } else if (manual) {
          setStatus({ kind: "saved", message: "Linked accounts refreshed." });
        }
      } catch {
        if (manual) setLinkError("Network error while refreshing linked accounts.");
      } finally {
        setCheckingLinks(false);
      }
    },
    [router],
  );

  useEffect(() => {
    if (!linkCode) return;
    const expiresMs = Date.parse(linkCode.expiresAt);
    const timer = window.setInterval(() => {
      if (Date.now() >= expiresMs) return;
      void refreshLinks(false);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [linkCode, refreshLinks]);

  async function handleGenerateCode() {
    setCodeBusy(true);
    setLinkError(null);
    setStatus({ kind: "idle", message: "" });
    try {
      const response = await fetch("/api/account/link-code", { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as {
        code?: string;
        expiresAt?: string;
        error?: string;
      };
      if (!response.ok || !data.code || !data.expiresAt) {
        setLinkError(data.error ?? "Could not create a link code right now.");
        return;
      }
      baselineSigRef.current = linksSignature(links);
      setLinkCode({ code: data.code, expiresAt: data.expiresAt });
    } catch {
      setLinkError("Network error while creating a link code.");
    } finally {
      setCodeBusy(false);
    }
  }

  async function handleUnlink(link: MinecraftLink) {
    setUnlinkingId(link.id);
    setLinkError(null);
    setStatus({ kind: "idle", message: "" });
    try {
      const response = await fetch(`/api/account/links?id=${encodeURIComponent(link.id)}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setLinkError(data.error ?? "Could not unlink that Minecraft account.");
        return;
      }
      baselineSigRef.current = null;
      setLinks((current) => current.filter((entry) => entry.id !== link.id));
      setStatus({ kind: "saved", message: `Unlinked ${link.minecraftName}.` });
      router.refresh();
    } catch {
      setLinkError("Network error while unlinking that Minecraft account.");
    } finally {
      setUnlinkingId(null);
    }
  }

  function selectTab(tab: TabId) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const totalSeconds = session.exp - session.iat;
  const remainingSeconds = nowMs === null ? null : Math.max(0, session.exp - nowMs / 1000);
  const expired = remainingSeconds !== null && remainingSeconds <= 0;

  const ownQuery = ownSearch.trim().toLowerCase();
  const filteredOwn = useMemo(() => {
    if (!ownQuery) return history.ownConnections;
    return history.ownConnections.filter(
      (connection) =>
        connection.playerName.toLowerCase().includes(ownQuery) ||
        connection.host.toLowerCase().includes(ownQuery) ||
        connection.playerUuid.toLowerCase().includes(ownQuery),
    );
  }, [history.ownConnections, ownQuery]);

  const sharedQuery = sharedSearch.trim().toLowerCase();
  const filteredShared = useMemo(() => {
    if (!sharedQuery) return history.sharedServers;
    return history.sharedServers
      .map((entry) => ({
        server: entry.server,
        connections: entry.connections.filter(
          (connection) =>
            connection.playerName.toLowerCase().includes(sharedQuery) ||
            connection.playerUuid.toLowerCase().includes(sharedQuery) ||
            connection.host.toLowerCase().includes(sharedQuery),
        ),
      }))
      .filter(
        (entry) =>
          entry.connections.length > 0 ||
          entry.server.host.includes(sharedQuery) ||
          entry.server.note.toLowerCase().includes(sharedQuery),
      );
  }, [history.sharedServers, sharedQuery]);

  const hasSharedAccess = history.sharedServers.length > 0;

  useEffect(() => {
    if (activeTab === "shared" && !hasSharedAccess) setActiveTab("overview");
  }, [activeTab, hasSharedAccess]);

  const connectedAccountsWithJoins = useMemo(() => {
    const uuids = new Set<string>();
    for (const connection of history.ownConnections) uuids.add(connection.playerUuid.toLowerCase());
    return links.filter((link) => [...uuids].some((uuid) => uuid.replace(/-/g, "") === link.minecraftUuid)).length;
  }, [history.ownConnections, links]);

  const tabs: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard; badge?: string }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "history", label: "Your server history", icon: Activity, badge: String(history.ownConnections.length) },
    ...(hasSharedAccess
      ? [
          {
            id: "shared" as const,
            label: "Shared servers",
            icon: Users,
            badge: String(history.sharedServers.length),
          },
        ]
      : []),
    { id: "accounts", label: "Minecraft accounts", icon: Gamepad2, badge: String(links.length) },
    { id: "access-keys", label: "Access keys", icon: KeyRound },
    { id: "api-keys", label: "API keys", icon: Code },
  ];

  const codeRemaining = linkCode && nowMs !== null ? secondsUntil(linkCode.expiresAt, nowMs) : null;
  const codeExpired = linkCode !== null && codeRemaining !== null && codeRemaining <= 0;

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
        <div className="grid gap-7 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">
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
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {session.isAdmin ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(43,213,118,0.3)] bg-[rgba(43,213,118,0.1)] px-2 py-0.5 text-[0.64rem] font-semibold text-[#7ce8ad]">
                      <ShieldCheck size={12} aria-hidden="true" />
                      Admin
                    </span>
                  ) : null}
                  {history.sharedServers.length > 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(79,195,247,0.3)] bg-[rgba(79,195,247,0.1)] px-2 py-0.5 text-[0.64rem] font-semibold text-[#9fdcff]">
                      <Users size={12} aria-hidden="true" />
                      History viewer
                    </span>
                  ) : null}
                </div>
              </div>

              <nav
                aria-label="Dashboard sections"
                role="tablist"
                className="mt-3 grid grid-cols-1 gap-1"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      id={`dashboard-tab-${tab.id}`}
                      aria-selected={active}
                      aria-controls={`dashboard-panel-${tab.id}`}
                      className="admin-sidebar-link border-0 bg-transparent text-left font-[inherit]"
                      data-active={active ? "true" : undefined}
                      onClick={() => selectTab(tab.id)}
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{tab.label}</span>
                      {tab.badge ? (
                        <span className="rounded-md border border-[rgba(79,195,247,0.18)] bg-[rgba(8,8,25,0.6)] px-1.5 py-0.5 font-mono text-[0.6rem] text-[#9fdcff]">
                          {tab.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-3 grid gap-1.5 border-t border-[rgba(79,195,247,0.1)] pt-3">
                {session.isAdmin ? (
                  <Link href="/admin" className="admin-sidebar-link">
                    <ShieldCheck size={16} aria-hidden="true" />
                    Admin panel
                  </Link>
                ) : null}
                <Link href="/" className="admin-sidebar-link">
                  <ArrowLeft size={16} aria-hidden="true" />
                  Back to website
                </Link>
                <a href="/docs" className="admin-sidebar-link">
                  <FileText size={16} aria-hidden="true" />
                  Documentation
                </a>
                <form action="/api/auth/logout" method="post">
                  <button
                    type="submit"
                    className="admin-sidebar-link w-full border-0 bg-transparent text-left font-[inherit] text-[#ff9caf] hover:text-white"
                  >
                    <LogOut size={16} aria-hidden="true" />
                    Sign out
                  </button>
                </form>
              </div>
            </div>
          </aside>

          {/* Main ------------------------------------------------------- */}
          <div className="min-w-0 space-y-7">
            <header>
              <span className="eyebrow">Dashboard</span>
              <h1 className="mt-4 font-display text-[clamp(2.1rem,4.6vw,3.3rem)] font-bold leading-[1.03] tracking-[-0.04em] text-white">
                Welcome back, <span className="text-gradient">{name}.</span>
              </h1>
              <p className="mt-4 max-w-2xl text-[0.98rem] leading-[1.75] text-[#9aa8c5]">
                Your linked Minecraft accounts, server history on tracked servers, and account keys in
                one place.
              </p>
            </header>

            {/* Overview ------------------------------------------------- */}
            {activeTab === "overview" ? (
              <div
                id="dashboard-panel-overview"
                role="tabpanel"
                aria-labelledby="dashboard-tab-overview"
                className="space-y-6"
              >
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => selectTab("accounts")}
                    className="card p-5 text-left transition hover:border-[rgba(79,195,247,0.45)]"
                  >
                    <span className="icon-tile">
                      <Gamepad2 size={18} aria-hidden="true" />
                    </span>
                    <p className="mt-3 font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">
                      Linked Minecraft accounts
                    </p>
                    <p className="mt-1.5 font-display text-3xl font-bold leading-none text-white">{links.length}</p>
                    <p className="mt-2 text-xs text-[#8593b0]">Manage accounts →</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab("history")}
                    className="card p-5 text-left transition hover:border-[rgba(79,195,247,0.45)]"
                  >
                    <span className="icon-tile">
                      <Activity size={18} aria-hidden="true" />
                    </span>
                    <p className="mt-3 font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">
                      Your joins · last 7 days
                    </p>
                    <p className="mt-1.5 font-display text-3xl font-bold leading-none text-white">
                      {history.ownConnections.length}
                    </p>
                    <p className="mt-2 text-xs text-[#8593b0]">View server history →</p>
                  </button>
                  {hasSharedAccess ? (
                    <button
                      type="button"
                      onClick={() => selectTab("shared")}
                      className="card p-5 text-left transition hover:border-[rgba(79,195,247,0.45)]"
                    >
                      <span className="icon-tile">
                        <Users size={18} aria-hidden="true" />
                      </span>
                      <p className="mt-3 font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">
                        Shared tracked servers
                      </p>
                      <p className="mt-1.5 font-display text-3xl font-bold leading-none text-white">
                        {history.sharedServers.length}
                      </p>
                      <p className="mt-2 text-xs text-[#8593b0]">Other players&apos; joins →</p>
                    </button>
                  ) : null}
                  <div className="card p-5">
                    <span className="icon-tile">
                      <KeyRound size={18} aria-hidden="true" />
                    </span>
                    <p className="mt-3 font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">
                      Access keys &amp; API keys
                    </p>
                    <p className="mt-1.5 font-display text-2xl font-bold leading-none text-white">Coming soon</p>
                    <p className="mt-2 text-xs text-[#8593b0]">Nothing to set up yet</p>
                  </div>
                </div>

                <article className="card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="eyebrow">Minecraft accounts</p>
                      <h2 className="mt-3 font-display text-xl font-semibold text-white">
                        {links.length === 0 ? "Link your Minecraft account" : "Your linked accounts"}
                      </h2>
                      <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#8f9dba]">
                        Connect one or more Minecraft accounts to your Discord account using a one-time
                        code in Minecraft. Your own joins on tracked servers then appear in your server
                        history.
                      </p>
                    </div>
                    <span className="icon-tile">
                      <Gamepad2 size={19} aria-hidden="true" />
                    </span>
                  </div>

                  {links.length === 0 ? (
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <button type="button" className="btn btn-primary" onClick={() => selectTab("accounts")}>
                        <Gamepad2 size={16} aria-hidden="true" />
                        Link a Minecraft account
                      </button>
                      <span className="text-xs text-[#8593b0]">
                        Takes about a minute in Minecraft with the SuperClient mod.
                      </span>
                    </div>
                  ) : (
                    <ul className="mt-5 grid gap-2.5">
                      {links.map((link) => (
                        <li
                          key={link.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p className="font-display text-base font-semibold text-white">{link.minecraftName}</p>
                            <p className="mt-0.5 break-all font-mono text-[0.68rem] text-[#8fa0c2]">
                              {formatMinecraftUuid(link.minecraftUuid)}
                            </p>
                          </div>
                          <span className="font-mono text-[0.64rem] uppercase tracking-[0.08em] text-[#7483a1]">
                            Linked {formatIsoUtc(link.linkedAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>

                <article className="card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="eyebrow">Session</p>
                      <h2 className="mt-3 font-display text-xl font-semibold text-white">Signed in with Discord</h2>
                    </div>
                    <span className={`icon-tile ${expired ? "icon-tile-red" : ""}`}>
                      <Clock size={19} aria-hidden="true" />
                    </span>
                  </div>
                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4">
                      <p className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">Time remaining</p>
                      <p className="mt-2 font-display text-2xl font-bold leading-none text-white">
                        {remainingSeconds === null ? "…" : expired ? "Expired" : formatDuration(remainingSeconds)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4">
                      <p className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">Expires</p>
                      <p className="mt-2 text-sm font-semibold leading-snug text-white">{formatUtc(session.exp)}</p>
                      <p className="mt-1.5 text-xs text-[#8593b0]">Session lifetime: {formatDuration(totalSeconds)}</p>
                    </div>
                    <div className="rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4">
                      <p className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">Discord ID</p>
                      <p className="mt-2 break-all font-mono text-sm font-semibold leading-snug text-white">{session.id}</p>
                      <p className="mt-1.5 text-xs text-[#8593b0]">
                        Share this ID with an admin if you need tracked-server history access.
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-[#8593b0]">
                    Connected accounts with joins in the last 7 days: {connectedAccountsWithJoins} of {links.length}.
                  </p>
                </article>
              </div>
            ) : null}

            {/* Your server history ------------------------------------- */}
            {activeTab === "history" ? (
              <div
                id="dashboard-panel-history"
                role="tabpanel"
                aria-labelledby="dashboard-tab-history"
                className="space-y-6"
              >
                <article className="card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="eyebrow">Your server history</p>
                      <h2 className="mt-3 font-display text-xl font-semibold text-white">
                        Your joins on tracked servers, last 7 days
                      </h2>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#8f9dba]">
                        Only joins by the Minecraft accounts linked to your Discord account are listed
                        here. Joins are kept for 7 days and then removed automatically. Cancelled
                        connections never join, so they are not listed.
                      </p>
                    </div>
                    <span className="icon-tile">
                      <Activity size={19} aria-hidden="true" />
                    </span>
                  </div>

                  {connectionsError ? (
                    <p
                      className="mt-4 flex items-start gap-2 rounded-xl border border-[rgba(255,23,68,0.28)] bg-[rgba(255,23,68,0.08)] px-3.5 py-3 text-xs leading-relaxed text-[#ffb3c0]"
                      role="alert"
                    >
                      <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                      <span>{connectionsError}</span>
                    </p>
                  ) : null}
                  {connectionsStorage === "memory" ? (
                    <p className="mt-4 flex items-start gap-2 rounded-xl border border-[rgba(255,193,7,0.25)] bg-[rgba(255,193,7,0.07)] px-3.5 py-3 text-xs leading-relaxed text-[#ffe0a3]">
                      <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                      <span>
                        MongoDB is not configured on this deployment, so connection history is temporary
                        and uses in-memory data.
                      </span>
                    </p>
                  ) : null}

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <label className="relative w-full min-w-0 sm:w-auto sm:max-w-xs sm:flex-1">
                      <span className="sr-only">Search your server history</span>
                      <Search
                        size={14}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7f8dab]"
                      />
                      <input
                        className="admin-input admin-input-search"
                        value={ownSearch}
                        onChange={(event) => setOwnSearch(event.target.value)}
                        placeholder="Search your joins"
                        spellCheck={false}
                        autoComplete="off"
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => router.refresh()}
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      Refresh history
                    </button>
                  </div>
                </article>

                <article className="card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="eyebrow">Your joins</p>
                      <h2 className="mt-3 font-display text-xl font-semibold text-white">
                        Joins from your linked Minecraft accounts
                      </h2>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#8f9dba]">
                        These are joins recorded on tracked servers by the Minecraft accounts linked to
                        your Discord account.
                      </p>
                    </div>
                    <span className="icon-tile">
                      <Gamepad2 size={19} aria-hidden="true" />
                    </span>
                  </div>

                  {links.length === 0 ? (
                    <div className="mt-5 rounded-2xl border border-dashed border-[rgba(79,195,247,0.2)] bg-[rgba(8,8,25,0.5)] px-6 py-9 text-center">
                      <Gamepad2 size={26} aria-hidden="true" className="mx-auto text-[#4fc3f7]" />
                      <p className="mt-3 font-display text-lg font-semibold text-white">No Minecraft account linked yet</p>
                      <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#8d9bb8]">
                        Link a Minecraft account to see your own joins on tracked servers here.
                      </p>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm mt-5"
                        onClick={() => selectTab("accounts")}
                      >
                        <Gamepad2 size={14} aria-hidden="true" />
                        Link a Minecraft account
                      </button>
                    </div>
                  ) : filteredOwn.length === 0 ? (
                    <EmptyConnections
                      title={history.ownConnections.length === 0 ? "No joins in the last 7 days" : "No joins match your search"}
                      body={
                        history.ownConnections.length === 0
                          ? "When you join an allowed tracked server while using SuperClient, the join appears here for one week."
                          : "Try a different player name or server."
                      }
                    />
                  ) : (
                    <ul className="mt-5 space-y-2.5">
                      {filteredOwn.map((connection) => (
                        <ConnectionItem key={connection.id} connection={connection} nowMs={nowMs} />
                      ))}
                    </ul>
                  )}
                </article>

              </div>
            ) : null}

            {/* Shared servers (viewer access only) --------------------- */}
            {activeTab === "shared" && hasSharedAccess ? (
              <div
                id="dashboard-panel-shared"
                role="tabpanel"
                aria-labelledby="dashboard-tab-shared"
                className="space-y-6"
              >
                <article className="card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="eyebrow">Shared with you</p>
                      <h2 className="mt-3 font-display text-xl font-semibold text-white">
                        Other players on tracked servers you can view
                      </h2>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#8f9dba]">
                        An admin shared these tracked servers with your Discord account
                        {session.isAdmin ? " (as an admin you can view every tracked server)" : ""}. The
                        history below is every player&apos;s join on those servers — not just your linked
                        Minecraft accounts, which are listed under Your server history.
                      </p>
                    </div>
                    <span className="icon-tile">
                      <Users size={19} aria-hidden="true" />
                    </span>
                  </div>

                  {connectionsError ? (
                    <p
                      className="mt-4 flex items-start gap-2 rounded-xl border border-[rgba(255,23,68,0.28)] bg-[rgba(255,23,68,0.08)] px-3.5 py-3 text-xs leading-relaxed text-[#ffb3c0]"
                      role="alert"
                    >
                      <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                      <span>{connectionsError}</span>
                    </p>
                  ) : null}
                  {connectionsStorage === "memory" ? (
                    <p className="mt-4 flex items-start gap-2 rounded-xl border border-[rgba(255,193,7,0.25)] bg-[rgba(255,193,7,0.07)] px-3.5 py-3 text-xs leading-relaxed text-[#ffe0a3]">
                      <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                      <span>
                        MongoDB is not configured on this deployment, so connection history is temporary
                        and uses in-memory data.
                      </span>
                    </p>
                  ) : null}

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <label className="relative w-full min-w-0 sm:w-auto sm:max-w-xs sm:flex-1">
                      <span className="sr-only">Search shared server history</span>
                      <Search
                        size={14}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7f8dab]"
                      />
                      <input
                        className="admin-input admin-input-search"
                        value={sharedSearch}
                        onChange={(event) => setSharedSearch(event.target.value)}
                        placeholder="Search server, player or note"
                        spellCheck={false}
                        autoComplete="off"
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => router.refresh()}
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      Refresh history
                    </button>
                  </div>
                </article>

                <article className="card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="eyebrow">Tracked servers you can view</p>
                      <h2 className="mt-3 font-display text-xl font-semibold text-white">
                        {history.sharedServers.length} shared server
                        {history.sharedServers.length === 1 ? "" : "s"}
                      </h2>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#8f9dba]">
                        Full connection history from the last 7 days for each server you have access
                        to.
                      </p>
                    </div>
                    <span className="icon-tile">
                      <Users size={19} aria-hidden="true" />
                    </span>
                  </div>

                  {filteredShared.length === 0 ? (
                    <EmptyConnections
                      title="No servers match your search"
                      body="Try a different server host, player name or clear the search."
                    />
                  ) : (
                    <div className="mt-5 space-y-4">
                      {filteredShared.map(({ server, connections }) => (
                        <div
                          key={server.id}
                          className="rounded-2xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="break-words font-mono text-sm font-semibold text-white">
                                {formatServerAddress(server.host, server.port)}
                              </p>
                              <p className="mt-1 text-xs text-[#8593b0]">
                                {connections.length} join{connections.length === 1 ? "" : "s"} in the last 7 days
                                {server.note ? ` · ${server.note}` : ""}
                              </p>
                            </div>
                            <span className={`rounded-md border px-2 py-0.5 text-[0.62rem] font-semibold ${actionBadgeClass(server.action)}`}>
                              {actionLabels[server.action]}
                            </span>
                          </div>

                          {connections.length === 0 ? (
                            <p className="mt-3 rounded-xl border border-dashed border-[rgba(79,195,247,0.16)] bg-[rgba(8,8,25,0.4)] px-4 py-4 text-center text-xs text-[#8593b0]">
                              No joins recorded on this server in the last 7 days.
                            </p>
                          ) : (
                            <ul className="mt-3 space-y-2">
                              {connections.map((connection) => (
                                <ConnectionItem key={connection.id} connection={connection} nowMs={nowMs} compact />
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              </div>
            ) : null}

            {/* Minecraft accounts --------------------------------------- */}
            {activeTab === "accounts" ? (
              <div
                id="dashboard-panel-accounts"
                role="tabpanel"
                aria-labelledby="dashboard-tab-accounts"
                className="space-y-6"
              >
                <article className="card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="eyebrow">Minecraft accounts</p>
                      <h2 className="mt-3 font-display text-xl font-semibold text-white">
                        Link Minecraft to Discord
                      </h2>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#8f9dba]">
                        You can link multiple Minecraft accounts to this one Discord account. Linking uses
                        a one-time code and the SuperClient mod, which confirms the account you are
                        actually playing on.
                      </p>
                    </div>
                    <span className="icon-tile">
                      <Gamepad2 size={19} aria-hidden="true" />
                    </span>
                  </div>

                  <ol className="mt-5 grid gap-3 sm:grid-cols-3">
                    {[
                      { step: "1", title: "Generate a code", body: "Click the button below to get a one-time link code valid for 10 minutes." },
                      { step: "2", title: "Run it in Minecraft", body: "Join any world or server with SuperClient and type /superclient link <code> in chat." },
                      { step: "3", title: "Done automatically", body: "This page checks every few seconds and lists the account as soon as it is linked." },
                    ].map((item) => (
                      <li
                        key={item.step}
                        className="rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4"
                      >
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[rgba(79,195,247,0.3)] bg-[rgba(79,195,247,0.12)] font-mono text-[0.66rem] font-semibold text-[#9fdcff]">
                          {item.step}
                        </span>
                        <p className="mt-2.5 text-sm font-semibold text-white">{item.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#8f9dba]">{item.body}</p>
                      </li>
                    ))}
                  </ol>

                  {linkError ? (
                    <p
                      className="mt-4 flex items-start gap-2 rounded-xl border border-[rgba(255,23,68,0.28)] bg-[rgba(255,23,68,0.08)] px-3.5 py-3 text-xs leading-relaxed text-[#ffb3c0]"
                      role="alert"
                    >
                      <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                      <span>{linkError}</span>
                    </p>
                  ) : null}
                  {linksError ? (
                    <p
                      className="mt-4 flex items-start gap-2 rounded-xl border border-[rgba(255,23,68,0.28)] bg-[rgba(255,23,68,0.08)] px-3.5 py-3 text-xs leading-relaxed text-[#ffb3c0]"
                      role="alert"
                    >
                      <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                      <span>{linksError}</span>
                    </p>
                  ) : null}
                  {linksStorage === "memory" ? (
                    <p className="mt-4 flex items-start gap-2 rounded-xl border border-[rgba(255,193,7,0.25)] bg-[rgba(255,193,7,0.07)] px-3.5 py-3 text-xs leading-relaxed text-[#ffe0a3]">
                      <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                      <span>
                        MongoDB is not configured on this deployment, so linked accounts are only kept in
                        memory and reset when the server restarts.
                      </span>
                    </p>
                  ) : null}

                  {linkCode ? (
                    <div className="mt-5 rounded-2xl border border-[rgba(79,195,247,0.35)] bg-[rgba(26,26,255,0.12)] p-5">
                      <p className="font-mono text-[0.64rem] uppercase tracking-[0.12em] text-[#9fdcff]">
                        {codeExpired ? "Link code expired" : "Your one-time link code"}
                      </p>
                      <p className="mt-2 select-all break-all font-mono text-3xl font-bold tracking-[0.12em] text-white">
                        {linkCode.code}
                      </p>
                      <p className="mt-2 text-xs text-[#b6c4de]">
                        {codeExpired
                          ? "This code has expired. Generate a new one."
                          : `Expires in ${formatDuration(codeRemaining ?? 0)} · ${formatIsoUtc(linkCode.expiresAt)}`}
                      </p>
                      <p className="mt-4 text-sm text-[#dfe8f8]">
                        In Minecraft with SuperClient, join any world or server and type:
                      </p>
                      <p className="mt-2 select-all break-all rounded-xl border border-[rgba(79,195,247,0.2)] bg-[rgba(5,5,18,0.7)] px-3.5 py-2.5 font-mono text-sm text-[#bfeaff]">
                        /superclient link {linkCode.code}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => void refreshLinks(true)}
                          disabled={checkingLinks || codeExpired}
                        >
                          <RefreshCw size={14} aria-hidden="true" className={checkingLinks ? "animate-spin" : ""} />
                          {checkingLinks ? "Checking…" : "Check now"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => void handleGenerateCode()}
                          disabled={codeBusy}
                        >
                          {codeBusy ? "Generating…" : "New code"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            baselineSigRef.current = null;
                            setLinkCode(null);
                          }}
                        >
                          Hide code
                        </button>
                        <span className="text-xs text-[#9fadca]">
                          {codeExpired ? "" : "Checking automatically while this code is active."}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => void handleGenerateCode()}
                        disabled={codeBusy}
                      >
                        <KeyRound size={16} aria-hidden="true" />
                        {codeBusy ? "Generating…" : "Generate link code"}
                      </button>
                    </div>
                  )}
                </article>

                <article className="card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="eyebrow">Linked accounts</p>
                      <h2 className="mt-3 font-display text-xl font-semibold text-white">
                        {links.length} Minecraft account{links.length === 1 ? "" : "s"} linked
                      </h2>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#8f9dba]">
                        You can link another account at any time. To move an account to a different
                        Discord account, generate a code there and run the command while playing on it.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => void refreshLinks(true)}
                      disabled={checkingLinks}
                    >
                      <RefreshCw size={14} aria-hidden="true" className={checkingLinks ? "animate-spin" : ""} />
                      {checkingLinks ? "Refreshing…" : "Refresh"}
                    </button>
                  </div>

                  {links.length === 0 ? (
                    <div className="mt-5 rounded-2xl border border-dashed border-[rgba(79,195,247,0.2)] bg-[rgba(8,8,25,0.5)] px-6 py-9 text-center">
                      <Gamepad2 size={26} aria-hidden="true" className="mx-auto text-[#4fc3f7]" />
                      <p className="mt-3 font-display text-lg font-semibold text-white">No Minecraft accounts linked</p>
                      <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#8d9bb8]">
                        Generate a link code above, then run the link command in Minecraft.
                      </p>
                    </div>
                  ) : (
                    <ul className="mt-5 grid gap-2.5">
                      {links.map((link) => (
                        <li
                          key={link.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="icon-tile flex-none">
                              <Gamepad2 size={17} aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <p className="break-words font-display text-base font-semibold text-white">
                                {link.minecraftName}
                              </p>
                              <p className="mt-0.5 break-all font-mono text-[0.68rem] text-[#8fa0c2]">
                                {formatMinecraftUuid(link.minecraftUuid)}
                              </p>
                              <p className="mt-1 text-[0.68rem] text-[#8593b0]">
                                Linked {formatIsoUtc(link.linkedAt)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(255,23,68,0.25)] bg-[rgba(255,23,68,0.08)] px-2.5 py-1.5 text-xs font-medium text-[#ff9caf] transition hover:border-[rgba(255,23,68,0.5)] hover:text-white disabled:opacity-60"
                            onClick={() => void handleUnlink(link)}
                            disabled={unlinkingId === link.id}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                            {unlinkingId === link.id ? "Unlinking…" : "Unlink"}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              </div>
            ) : null}

            {/* Access keys ---------------------------------------------- */}
            {activeTab === "access-keys" ? (
              <article
                id="dashboard-panel-access-keys"
                role="tabpanel"
                aria-labelledby="dashboard-tab-access-keys"
                className="card p-8 text-center"
              >
                <span className="icon-tile mx-auto h-14 w-14 rounded-2xl">
                  <KeyRound size={25} aria-hidden="true" />
                </span>
                <p className="eyebrow mt-5">Access keys</p>
                <h2 className="mt-3 font-display text-2xl font-semibold text-white">Coming soon</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#9aa8c5]">
                  Access keys aren&apos;t available yet. When they launch, your access keys and their
                  status will show up right here in your dashboard.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => selectTab("overview")}>
                    <ArrowLeft size={14} aria-hidden="true" />
                    Back to overview
                  </button>
                </div>
              </article>
            ) : null}

            {/* API keys ------------------------------------------------- */}
            {activeTab === "api-keys" ? (
              <article
                id="dashboard-panel-api-keys"
                role="tabpanel"
                aria-labelledby="dashboard-tab-api-keys"
                className="card p-8 text-center"
              >
                <span className="icon-tile mx-auto h-14 w-14 rounded-2xl">
                  <Code size={25} aria-hidden="true" />
                </span>
                <p className="eyebrow mt-5">API keys</p>
                <h2 className="mt-3 font-display text-2xl font-semibold text-white">Coming soon</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#9aa8c5]">
                  API keys aren&apos;t available yet. When they launch, you&apos;ll be able to create and
                  manage keys for the SuperClient API here.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => selectTab("overview")}>
                    <ArrowLeft size={14} aria-hidden="true" />
                    Back to overview
                  </button>
                </div>
              </article>
            ) : null}

            {status.kind !== "idle" ? (
              <p
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${
                  status.kind === "saved"
                    ? "border-[rgba(43,213,118,0.28)] bg-[rgba(43,213,118,0.08)] text-[#9ff0c2]"
                    : "border-[rgba(255,23,68,0.28)] bg-[rgba(255,23,68,0.08)] text-[#ffb3c0]"
                }`}
                role={status.kind === "error" ? "alert" : "status"}
              >
                {status.kind === "saved" ? (
                  <Check size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                ) : (
                  <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                )}
                <span>{status.message}</span>
              </p>
            ) : null}

            <p className="flex items-start gap-2 text-xs leading-relaxed text-[#7f8dab]">
              <Database size={14} aria-hidden="true" className="mt-0.5 flex-none text-[#4fc3f7]" />
              Server history covers the last 7 days and comes from joins recorded on tracked servers.
              Linking a Minecraft account proves ownership with a one-time code entered in Minecraft.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function EmptyConnections({ title, body }: { title: string; body: string }) {
  return (
    <div className="mt-5 rounded-2xl border border-dashed border-[rgba(79,195,247,0.2)] bg-[rgba(8,8,25,0.5)] px-6 py-9 text-center">
      <Activity size={26} aria-hidden="true" className="mx-auto text-[#4fc3f7]" />
      <p className="mt-3 font-display text-lg font-semibold text-white">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#8d9bb8]">{body}</p>
    </div>
  );
}

function ConnectionItem({
  connection,
  nowMs,
  compact = false,
}: {
  connection: TrackedConnection;
  nowMs: number | null;
  compact?: boolean;
}) {
  const remaining = secondsUntil(connection.expiresAt, nowMs ?? Date.now());
  return (
    <li
      className={`rounded-xl border border-[rgba(79,195,247,0.12)] bg-[rgba(8,8,25,0.45)] ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-display text-sm font-semibold text-white">
            <span className="break-all">{connection.playerName}</span>
            <span className={`rounded-md border px-2 py-0.5 text-[0.62rem] font-semibold ${actionBadgeClass(connection.action)}`}>
              {actionLabels[connection.action]}
            </span>
          </p>
          <p className="mt-1 break-all font-mono text-xs text-[#9fdcff]">
            {formatServerAddress(connection.host, connection.port)}
          </p>
          {connection.playerUuid ? (
            <p className="mt-0.5 break-all font-mono text-[0.64rem] text-[#7483a1]">
              UUID {connection.playerUuid}
            </p>
          ) : null}
        </div>
        <div className="text-right">
          <p className="text-xs font-medium text-[#e3edfc]">{formatIsoUtc(connection.joinedAt)}</p>
          <p className="mt-1 text-[0.66rem] text-[#8593b0]">
            Expires in {formatDuration(remaining)} ({formatIsoUtc(connection.expiresAt)})
          </p>
          {connection.action === "webhook" ? (
            <p
              className={`mt-1 inline-flex items-center gap-1 text-[0.66rem] font-medium ${
                connection.notified ? "text-[#7ce8ad]" : "text-[#ffcf7a]"
              }`}
            >
              {connection.notified ? <Check size={12} aria-hidden="true" /> : <TriangleAlert size={12} aria-hidden="true" />}
              {connection.notified ? "Webhook sent" : connection.notified === false ? "Webhook failed" : "Webhook not sent"}
            </p>
          ) : null}
        </div>
      </div>
    </li>
  );
}
