"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  BellRing,
  Check,
  Clock,
  Database,
  FileText,
  KeyRound,
  Layers,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Users,
} from "lucide-react";
import {
  MAX_SERVER_VIEWERS,
  type SiteConfig,
  type TrackedServer,
  type TrackedServerAction,
} from "@/lib/config-schema";
import {
  connectionGroupKey,
  summarizeConnections,
  type TrackedConnection,
} from "@/lib/connections-schema";
import type { Session } from "@/lib/session";
import { formatServerAddress } from "@/lib/tracked";
import { discordAvatarUrl, displayName } from "@/lib/user";

type Storage = "mongodb" | "memory";
type TabId = "session" | "client" | "servers" | "connections";

type AdminPanelProps = {
  session: Session;
  roleLabel: string;
  initialConfig: SiteConfig;
  storage: Storage;
  storageError: string | null;
  initialConnections: TrackedConnection[];
  connectionsStorage: Storage;
  connectionsError: string | null;
};

type ServerDraft = {
  id: string;
  host: string;
  port: string;
  action: TrackedServerAction;
  webhookUrl: string;
  note: string;
  viewers: string;
};

type Status = { kind: "idle" | "saved" | "error"; message: string };

const actionOptions: Array<{ value: TrackedServerAction; label: string; hint: string }> = [
  { value: "none", label: "Do nothing", hint: "Allow the connection silently." },
  { value: "cancel", label: "Cancel connection", hint: "Block the join and show the player a message." },
  { value: "webhook", label: "Notify Discord webhook", hint: "Allow the connection and post a Discord notification." },
];

function actionLabel(action: TrackedServerAction): string {
  return actionOptions.find((option) => option.value === action)?.label ?? action;
}

function actionBadgeClass(action: TrackedServerAction): string {
  if (action === "cancel") return "border-[rgba(255,23,68,0.3)] bg-[rgba(255,23,68,0.1)] text-[#ff9caf]";
  if (action === "webhook") return "border-[rgba(79,195,247,0.3)] bg-[rgba(79,195,247,0.1)] text-[#9fdcff]";
  return "border-[rgba(133,147,176,0.3)] bg-[rgba(133,147,176,0.1)] text-[#b3c0d9]";
}

function serverAddress(host: string, port: number | null): string {
  return formatServerAddress(host, port);
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `srv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function toDraft(server: TrackedServer): ServerDraft {
  return {
    id: server.id,
    host: server.host,
    port: server.port === null ? "" : String(server.port),
    action: server.action,
    webhookUrl: server.webhookUrl,
    note: server.note,
    viewers: server.viewers.join(", "),
  };
}

function emptyDraft(): ServerDraft {
  return { id: newId(), host: "", port: "", action: "none", webhookUrl: "", note: "", viewers: "" };
}

function parseViewerIds(value: string): string[] {
  return value
    .split(/[\s,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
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

export function AdminPanel({
  session,
  roleLabel,
  initialConfig,
  storage,
  storageError,
  initialConnections,
  connectionsStorage,
  connectionsError,
}: AdminPanelProps) {
  const router = useRouter();
  const name = displayName(session);

  const [activeTab, setActiveTab] = useState<TabId>("session");

  const [version, setVersion] = useState(initialConfig.version);
  const [moduleCount, setModuleCount] = useState(String(initialConfig.moduleCount));
  const [categoryCount, setCategoryCount] = useState(String(initialConfig.categoryCount));
  const [servers, setServers] = useState<ServerDraft[]>(() => initialConfig.trackedServers.map(toDraft));
  const [savedServers, setSavedServers] = useState<TrackedServer[]>(initialConfig.trackedServers);
  const [savedAt, setSavedAt] = useState<string | null>(initialConfig.updatedAt);
  const [savedBy, setSavedBy] = useState<string | null>(initialConfig.updatedBy);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle", message: "" });

  const [connections, setConnections] = useState<TrackedConnection[]>(initialConnections);
  const [connStorage, setConnStorage] = useState<Storage>(connectionsStorage);
  const [connError, setConnError] = useState<string | null>(connectionsError);
  const [connLoading, setConnLoading] = useState(false);
  const [connFilter, setConnFilter] = useState<string>("all");
  const [connSearch, setConnSearch] = useState("");
  const [connRefreshedAt, setConnRefreshedAt] = useState<number | null>(null);

  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const refreshConnections = useCallback(async () => {
    setConnLoading(true);
    try {
      const response = await fetch("/api/admin/connections", { cache: "no-store" });
      const data = (await response.json().catch(() => ({}))) as {
        connections?: TrackedConnection[];
        storage?: Storage;
        error?: string | null;
      };
      if (!response.ok) {
        setConnError(data.error ?? "Could not load connections.");
        return;
      }
      setConnections(Array.isArray(data.connections) ? data.connections : []);
      setConnStorage(data.storage === "mongodb" ? "mongodb" : "memory");
      setConnError(typeof data.error === "string" ? data.error : null);
      setConnRefreshedAt(Date.now());
    } catch {
      setConnError("Network error while loading connections.");
    } finally {
      setConnLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "connections") void refreshConnections();
  }, [activeTab, refreshConnections]);

  const totalSeconds = session.exp - session.iat;
  const remainingSeconds = nowMs === null ? null : Math.max(0, session.exp - nowMs / 1000);
  const remainingPercent =
    remainingSeconds === null || totalSeconds <= 0
      ? 100
      : Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100));
  const expired = remainingSeconds !== null && remainingSeconds <= 0;

  const webhookCount = useMemo(
    () => servers.filter((server) => server.action === "webhook").length,
    [servers],
  );

  const summaries = useMemo(
    () => summarizeConnections(savedServers, connections, nowMs ?? Date.now()),
    [savedServers, connections, nowMs],
  );

  const filteredConnections = useMemo(() => {
    const query = connSearch.trim().toLowerCase();
    return connections.filter((connection) => {
      if (connFilter !== "all" && connectionGroupKey(connection, savedServers) !== connFilter) {
        return false;
      }
      if (!query) return true;
      return (
        connection.playerName.toLowerCase().includes(query) ||
        connection.playerUuid.toLowerCase().includes(query) ||
        connection.host.toLowerCase().includes(query)
      );
    });
  }, [connections, savedServers, connFilter, connSearch]);

  const filterSummary = summaries.find((summary) => summary.key === connFilter) ?? null;

  function updateServer(id: string, patch: Partial<ServerDraft>) {
    setServers((current) => current.map((server) => (server.id === id ? { ...server, ...patch } : server)));
    setStatus({ kind: "idle", message: "" });
  }

  function addServer() {
    setServers((current) => [...current, emptyDraft()]);
    setStatus({ kind: "idle", message: "" });
  }

  function removeServer(id: string) {
    setServers((current) => current.filter((server) => server.id !== id));
    setStatus({ kind: "idle", message: "" });
  }

  function selectTab(tab: TabId) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setStatus({ kind: "idle", message: "" });

    const payload = {
      version,
      moduleCount: Number(moduleCount),
      categoryCount: Number(categoryCount),
      trackedServers: servers.map((server) => ({
        id: server.id,
        host: server.host,
        port: server.port.trim() === "" ? null : Number(server.port),
        action: server.action,
        webhookUrl: server.action === "webhook" ? server.webhookUrl : "",
        note: server.note,
        viewers: parseViewerIds(server.viewers),
      })),
    };

    try {
      const response = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        config?: SiteConfig;
        persisted?: boolean;
      };

      if (!response.ok || !data.config) {
        setStatus({ kind: "error", message: data.error ?? "Could not save settings." });
        return;
      }

      const saved = data.config;
      setVersion(saved.version);
      setModuleCount(String(saved.moduleCount));
      setCategoryCount(String(saved.categoryCount));
      setServers(saved.trackedServers.map(toDraft));
      setSavedServers(saved.trackedServers);
      setSavedAt(saved.updatedAt);
      setSavedBy(saved.updatedBy);
      setStatus({
        kind: "saved",
        message: data.persisted
          ? "Saved to MongoDB. The public site and client config are updated."
          : "Saved in memory only — set MONGODB_URI to persist changes in production.",
      });
      router.refresh();
    } catch {
      setStatus({ kind: "error", message: "Network error while saving. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  const tabs: Array<{ id: TabId; label: string; icon: typeof KeyRound; badge?: string }> = [
    { id: "session", label: "Session", icon: KeyRound },
    { id: "client", label: "Client settings", icon: Layers },
    { id: "servers", label: "Tracked servers", icon: Server, badge: String(savedServers.length) },
    { id: "connections", label: "Connections", icon: Activity, badge: String(connections.length) },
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
        <div className="grid gap-7 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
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

              <nav
                aria-label="Admin sections"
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
                      id={`admin-tab-${tab.id}`}
                      aria-selected={active}
                      aria-controls={`admin-panel-${tab.id}`}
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
              <span className="eyebrow">Admin control room</span>
              <h1 className="mt-4 font-display text-[clamp(2.1rem,4.6vw,3.3rem)] font-bold leading-[1.03] tracking-[-0.04em] text-white">
                Welcome back, <span className="text-gradient">{name}.</span>
              </h1>
              <p className="mt-4 max-w-2xl text-[0.98rem] leading-[1.75] text-[#9aa8c5]">
                Switch between session details, client settings, tracked servers and the connections
                recorded on tracked servers over the last seven days.
              </p>
            </header>

            {/* Session -------------------------------------------------- */}
            {activeTab === "session" ? (
              <article
                id="admin-panel-session"
                role="tabpanel"
                aria-labelledby="admin-tab-session"
                className="card p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">Session</p>
                    <h2 className="mt-3 font-display text-xl font-semibold text-white">Your sign-in</h2>
                  </div>
                  <span className={`icon-tile ${expired ? "icon-tile-red" : ""}`}>
                    <KeyRound size={19} aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4">
                    <p className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">Time remaining</p>
                    <p className="mt-2 font-display text-2xl font-bold leading-none text-white">
                      {remainingSeconds === null ? "…" : expired ? "Expired" : formatDuration(remainingSeconds)}
                    </p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[rgba(79,195,247,0.1)]">
                      <div
                        className="h-full rounded-full transition-[width] duration-500"
                        style={{
                          width: `${remainingPercent}%`,
                          background: expired ? "#ff1744" : "linear-gradient(90deg, #1a1aff, #4fc3f7)",
                        }}
                      />
                    </div>
                  </div>
                  <div className="rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4">
                    <p className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">Expires</p>
                    <p className="mt-2 text-sm font-semibold leading-snug text-white">{formatUtc(session.exp)}</p>
                    <p className="mt-1.5 text-xs text-[#8593b0]">Session lifetime: {formatDuration(totalSeconds)}</p>
                  </div>
                  <div className="rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4">
                    <p className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">Issued</p>
                    <p className="mt-2 text-sm font-semibold leading-snug text-white">{formatUtc(session.iat)}</p>
                    <p className="mt-1.5 text-xs text-[#8593b0]">Signed in with Discord OAuth</p>
                  </div>
                  <div className="rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4">
                    <p className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-[#7f8eac]">Current time</p>
                    <p className="mt-2 text-sm font-semibold leading-snug text-white">
                      {nowMs === null ? "…" : formatUtc(Math.floor(nowMs / 1000))}
                    </p>
                    <p className="mt-1.5 text-xs text-[#8593b0]">Updates every second</p>
                  </div>
                </div>

                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  <SessionRow label="Discord account" value={`${name} (@${session.username})`} />
                  <SessionRow label="Discord ID" value={session.id} mono />
                  <SessionRow label="Admin role" value={roleLabel} />
                  <SessionRow
                    label="SuperClient Discord membership"
                    value={session.inGuild ? "Member" : "Not detected at sign-in"}
                  />
                  <SessionRow label="Cookie" value="sc_session · HttpOnly · SameSite=Lax" />
                  <SessionRow label="Signing" value="HMAC-SHA256 signed token" />
                </ul>

                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-3.5 text-xs leading-relaxed text-[#8f9dba]">
                  <Clock size={14} aria-hidden="true" className="mt-0.5 flex-none text-[#4fc3f7]" />
                  <span>
                    Roles are checked when Discord sends you back to the site. Your session lasts up to 7
                    days; after signing in again the role check runs from scratch. Rotating{" "}
                    <code className="font-mono text-[#bfeaff]">SESSION_SECRET</code> revokes every active
                    session immediately.
                  </span>
                </div>
              </article>
            ) : null}

            {activeTab === "client" || activeTab === "servers" ? (
              <form onSubmit={handleSave} className="space-y-7">
                {/* Client settings -------------------------------------- */}
                {activeTab === "client" ? (
                  <article
                    id="admin-panel-client"
                    role="tabpanel"
                    aria-labelledby="admin-tab-client"
                    className="card p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="eyebrow">Client settings</p>
                        <h2 className="mt-3 font-display text-xl font-semibold text-white">Version &amp; amounts</h2>
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#8f9dba]">
                          These values are shown across the public website and served to the Minecraft
                          client through <code className="font-mono text-[0.92em] text-[#bfeaff]">/api/config</code>.
                        </p>
                      </div>
                      <span className="icon-tile">
                        <Layers size={19} aria-hidden="true" />
                      </span>
                    </div>

                    <div className="mt-5 grid gap-4 sm:grid-cols-3">
                      <label className="admin-field">
                        <span className="admin-label">Client version</span>
                        <input
                          className="admin-input"
                          value={version}
                          onChange={(event) => {
                            setVersion(event.target.value);
                            setStatus({ kind: "idle", message: "" });
                          }}
                          placeholder="1.1.1"
                          maxLength={32}
                          required
                          spellCheck={false}
                          autoComplete="off"
                        />
                        <span className="admin-hint">Shown as v{version || "…"}</span>
                      </label>
                      <label className="admin-field">
                        <span className="admin-label">Module amount</span>
                        <input
                          className="admin-input"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={999}
                          step={1}
                          value={moduleCount}
                          onChange={(event) => {
                            setModuleCount(event.target.value);
                            setStatus({ kind: "idle", message: "" });
                          }}
                          required
                        />
                        <span className="admin-hint">Displayed module count (1–999)</span>
                      </label>
                      <label className="admin-field">
                        <span className="admin-label">Category amount</span>
                        <input
                          className="admin-input"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={99}
                          step={1}
                          value={categoryCount}
                          onChange={(event) => {
                            setCategoryCount(event.target.value);
                            setStatus({ kind: "idle", message: "" });
                          }}
                          required
                        />
                        <span className="admin-hint">Displayed category count (1–99)</span>
                      </label>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-[#8593b0]">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(79,195,247,0.16)] bg-[rgba(8,8,25,0.55)] px-2.5 py-1.5">
                        <Database size={13} aria-hidden="true" className="text-[#4fc3f7]" />
                        {storage === "mongodb" ? "Storage: MongoDB" : "Storage: in-memory (MongoDB not configured)"}
                      </span>
                      {savedAt ? (
                        <span>
                          Last saved {formatIsoUtc(savedAt)}
                          {savedBy ? ` by @${savedBy}` : ""}
                        </span>
                      ) : (
                        <span>No saved overrides yet — showing defaults.</span>
                      )}
                    </div>
                    {storageError ? (
                      <p className="mt-3 flex items-start gap-2 rounded-xl border border-[rgba(255,23,68,0.28)] bg-[rgba(255,23,68,0.08)] px-3.5 py-3 text-xs leading-relaxed text-[#ffb3c0]">
                        <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                        {storageError}
                      </p>
                    ) : null}
                    {storage === "memory" ? (
                      <p className="mt-3 flex items-start gap-2 rounded-xl border border-[rgba(255,193,7,0.25)] bg-[rgba(255,193,7,0.07)] px-3.5 py-3 text-xs leading-relaxed text-[#ffe0a3]">
                        <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                        <span>
                          MongoDB is not configured on this deployment. Changes work locally but reset when the
                          server restarts. Set <code className="font-mono">MONGODB_URI</code> (and optionally{" "}
                          <code className="font-mono">MONGODB_DB</code>) to persist them.
                        </span>
                      </p>
                    ) : null}
                  </article>
                ) : null}

                {/* Tracked servers -------------------------------------- */}
                {activeTab === "servers" ? (
                  <article
                    id="admin-panel-servers"
                    role="tabpanel"
                    aria-labelledby="admin-tab-servers"
                    className="card p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="eyebrow">Tracked servers</p>
                        <h2 className="mt-3 font-display text-xl font-semibold text-white">
                          What happens when a player connects
                        </h2>
                        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#8f9dba]">
                          When a player joins a server, the client checks this list. Untracked servers are
                          allowed and the player is told they can connect. Tracked servers follow the chosen
                          action: cancel the connection, notify a Discord webhook (connection is allowed), or
                          do nothing. Every join on an allowed tracked server is stored for 7 days and shown
                          under <button type="button" className="font-semibold text-[#9fdcff] underline decoration-dotted underline-offset-2" onClick={() => selectTab("connections")}>Connections</button>.
                        </p>
                      </div>
                      <span className="icon-tile">
                        <Server size={19} aria-hidden="true" />
                      </span>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                      <p className="font-mono text-[0.66rem] uppercase tracking-[0.1em] text-[#7483a1]">
                        {servers.length} tracked · {webhookCount} webhook{webhookCount === 1 ? "" : "s"}
                      </p>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={addServer}>
                        <Plus size={15} aria-hidden="true" />
                        Add server
                      </button>
                    </div>

                    {servers.length === 0 ? (
                      <div className="mt-4 rounded-2xl border border-dashed border-[rgba(79,195,247,0.2)] bg-[rgba(8,8,25,0.5)] px-6 py-10 text-center">
                        <Server size={26} aria-hidden="true" className="mx-auto text-[#4fc3f7]" />
                        <p className="mt-3 font-display text-lg font-semibold text-white">No tracked servers yet</p>
                        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#8d9bb8]">
                          Every server is currently allowed. Add a server to cancel connections or send a
                          Discord webhook when players join it.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {servers.map((server, index) => (
                          <div
                            key={server.id}
                            className="rounded-2xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <p className="font-mono text-[0.66rem] uppercase tracking-[0.1em] text-[#7f8eac]">
                                Server {index + 1}
                              </p>
                              <button
                                type="button"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(255,23,68,0.25)] bg-[rgba(255,23,68,0.08)] px-2.5 py-1.5 text-xs font-medium text-[#ff9caf] transition hover:border-[rgba(255,23,68,0.5)] hover:text-white"
                                onClick={() => removeServer(server.id)}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                                Remove
                              </button>
                            </div>

                            <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)_minmax(0,1.1fr)]">
                              <label className="admin-field">
                                <span className="admin-label">Server host</span>
                                <input
                                  className="admin-input"
                                  value={server.host}
                                  onChange={(event) => updateServer(server.id, { host: event.target.value })}
                                  placeholder="play.example.com"
                                  spellCheck={false}
                                  autoComplete="off"
                                  required
                                />
                              </label>
                              <label className="admin-field">
                                <span className="admin-label">Port (optional)</span>
                                <input
                                  className="admin-input"
                                  value={server.port}
                                  onChange={(event) => updateServer(server.id, { port: event.target.value })}
                                  placeholder="Any"
                                  inputMode="numeric"
                                  spellCheck={false}
                                  autoComplete="off"
                                />
                              </label>
                              <label className="admin-field">
                                <span className="admin-label">Action</span>
                                <select
                                  className="admin-input admin-select"
                                  value={server.action}
                                  onChange={(event) =>
                                    updateServer(server.id, { action: event.target.value as TrackedServerAction })
                                  }
                                >
                                  {actionOptions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                      {option.label}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            </div>

                            <p className="mt-2 text-xs leading-relaxed text-[#8593b0]">
                              {actionOptions.find((option) => option.value === server.action)?.hint}
                            </p>

                            {server.action === "webhook" ? (
                              <label className="admin-field mt-3">
                                <span className="admin-label">Discord webhook URL</span>
                                <input
                                  className="admin-input"
                                  value={server.webhookUrl}
                                  onChange={(event) => updateServer(server.id, { webhookUrl: event.target.value })}
                                  placeholder="https://discord.com/api/webhooks/..."
                                  spellCheck={false}
                                  autoComplete="off"
                                  required
                                />
                                <span className="admin-hint">
                                  Kept server-side and never sent to the client. The player connects normally
                                  and the webhook is posted when they join.
                                </span>
                              </label>
                            ) : null}

                            <label className="admin-field mt-3">
                              <span className="admin-label">Note (optional)</span>
                              <input
                                className="admin-input"
                                value={server.note}
                                onChange={(event) => updateServer(server.id, { note: event.target.value })}
                                placeholder="Optional label for this server"
                                maxLength={120}
                                autoComplete="off"
                              />
                            </label>

                            <label className="admin-field mt-3">
                              <span className="admin-label">History viewers (optional)</span>
                              <textarea
                                className="admin-input min-h-[4.5rem] resize-y font-mono text-[0.78rem]"
                                value={server.viewers}
                                onChange={(event) => updateServer(server.id, { viewers: event.target.value })}
                                placeholder="Discord user IDs, separated by commas or new lines"
                                spellCheck={false}
                                autoComplete="off"
                                rows={2}
                              />
                              <span className="admin-hint">
                                Discord user IDs allowed to see this server&apos;s connection history in their
                                dashboard. Users can find their ID under Dashboard → Overview. Up to{" "}
                                {MAX_SERVER_VIEWERS} users per server; admins can always see every server.
                              </span>
                            </label>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                ) : null}

                {/* Save bar ------------------------------------------------- */}
                <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[rgba(79,195,247,0.2)] bg-[rgba(7,7,23,0.92)] p-4 shadow-[0_24px_60px_-30px_rgba(26,26,255,0.9)] backdrop-blur">
                  <div className="min-w-0 text-sm">
                    {status.kind === "saved" ? (
                      <p className="flex items-center gap-2 text-[#7ce8ad]">
                        <Check size={15} aria-hidden="true" />
                        {status.message}
                      </p>
                    ) : status.kind === "error" ? (
                      <p className="flex items-start gap-2 text-[#ff9caf]" role="alert">
                        <TriangleAlert size={15} aria-hidden="true" className="mt-0.5 flex-none" />
                        {status.message}
                      </p>
                    ) : (
                      <p className="text-[#8f9dba]">Changes apply to the public site and client config on save.</p>
                    )}
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    <Save size={16} aria-hidden="true" />
                    {saving ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>
            ) : null}

            {/* Connections --------------------------------------------- */}
            {activeTab === "connections" ? (
              <article
                id="admin-panel-connections"
                role="tabpanel"
                aria-labelledby="admin-tab-connections"
                className="card p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">Connections</p>
                    <h2 className="mt-3 font-display text-xl font-semibold text-white">
                      Tracked-server joins, last 7 days
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#8f9dba]">
                      Every time a player joins a tracked server, the join is saved here for one week and
                      then removed automatically. Cancelled connections never join, so they are not listed.
                    </p>
                  </div>
                  <span className="icon-tile">
                    <Activity size={19} aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#8593b0]">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(79,195,247,0.16)] bg-[rgba(8,8,25,0.55)] px-2.5 py-1.5">
                      <Database size={13} aria-hidden="true" className="text-[#4fc3f7]" />
                      {connStorage === "mongodb" ? "Storage: MongoDB (auto-expires after 7 days)" : "Storage: in-memory (MongoDB not configured)"}
                    </span>
                    <span>
                      {connections.length} stored connection{connections.length === 1 ? "" : "s"}
                      {connRefreshedAt ? ` · refreshed ${new Date(connRefreshedAt).toLocaleTimeString("en-GB", { timeZone: "UTC" })} UTC` : ""}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => void refreshConnections()}
                    disabled={connLoading}
                  >
                    <RefreshCw size={14} aria-hidden="true" className={connLoading ? "animate-spin" : ""} />
                    {connLoading ? "Refreshing…" : "Refresh"}
                  </button>
                </div>

                {connError ? (
                  <p className="mt-3 flex items-start gap-2 rounded-xl border border-[rgba(255,23,68,0.28)] bg-[rgba(255,23,68,0.08)] px-3.5 py-3 text-xs leading-relaxed text-[#ffb3c0]" role="alert">
                    <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                    {connError}
                  </p>
                ) : null}
                {connStorage === "memory" ? (
                  <p className="mt-3 flex items-start gap-2 rounded-xl border border-[rgba(255,193,7,0.25)] bg-[rgba(255,193,7,0.07)] px-3.5 py-3 text-xs leading-relaxed text-[#ffe0a3]">
                    <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 flex-none" />
                    <span>
                      MongoDB is not configured on this deployment, so connections are only kept in memory and
                      reset when the server restarts. Set <code className="font-mono">MONGODB_URI</code> to
                      persist them for the full 7 days.
                    </span>
                  </p>
                ) : null}

                {summaries.length === 0 ? (
                  <div className="mt-5 rounded-2xl border border-dashed border-[rgba(79,195,247,0.2)] bg-[rgba(8,8,25,0.5)] px-6 py-10 text-center">
                    <Server size={26} aria-hidden="true" className="mx-auto text-[#4fc3f7]" />
                    <p className="mt-3 font-display text-lg font-semibold text-white">No tracked servers yet</p>
                    <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#8d9bb8]">
                      Add a tracked server first. Joins on tracked servers will show up here.
                    </p>
                    <button type="button" className="btn btn-primary btn-sm mt-5" onClick={() => selectTab("servers")}>
                      <Server size={14} aria-hidden="true" />
                      Go to tracked servers
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {summaries.map((summary) => {
                        const active = connFilter === summary.key;
                        const action = summary.action ?? "none";
                        return (
                          <button
                            key={summary.key}
                            type="button"
                            onClick={() => setConnFilter(active ? "all" : summary.key)}
                            aria-pressed={active}
                            className={`rounded-2xl border p-4 text-left transition ${
                              active
                                ? "border-[rgba(79,195,247,0.6)] bg-[rgba(26,26,255,0.16)]"
                                : "border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] hover:border-[rgba(79,195,247,0.4)]"
                            }`}
                          >
                            <p className="break-words font-mono text-sm font-semibold leading-snug text-white">
                              {serverAddress(summary.host, summary.port)}
                            </p>
                            <span className={`mt-2 inline-flex rounded-md border px-2 py-0.5 text-[0.62rem] font-semibold ${actionBadgeClass(action)}`}>
                              {actionLabel(action)}
                            </span>
                            <p className="mt-3 font-display text-3xl font-bold leading-none text-white">
                              {summary.total}
                              <span className="ml-2 font-sans text-xs font-medium text-[#8f9dba]">
                                join{summary.total === 1 ? "" : "s"} in 7 days
                              </span>
                            </p>
                            <p className="mt-2 text-xs text-[#8593b0]">
                              {summary.lastJoinedAt ? `Last join ${formatIsoUtc(summary.lastJoinedAt)}` : "No joins recorded yet"}
                            </p>
                            {summary.unlisted ? (
                              <p className="mt-2 font-mono text-[0.62rem] uppercase tracking-[0.08em] text-[#ffcf7a]">
                                Rule removed — old joins
                              </p>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <label className="relative w-full min-w-0 sm:w-auto sm:max-w-xs sm:flex-1">
                        <span className="sr-only">Search connections</span>
                        <Search
                          size={14}
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7f8dab]"
                        />
                        <input
                          className="admin-input admin-input-search"
                          value={connSearch}
                          onChange={(event) => setConnSearch(event.target.value)}
                          placeholder="Search player or server"
                          spellCheck={false}
                          autoComplete="off"
                        />
                      </label>
                      {connFilter !== "all" ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(79,195,247,0.25)] bg-[rgba(79,195,247,0.08)] px-2.5 py-1.5 text-xs font-medium text-[#9fdcff] transition hover:border-[rgba(79,195,247,0.5)] hover:text-white"
                          onClick={() => setConnFilter("all")}
                        >
                          Clear filter
                          {filterSummary
                            ? ` (${serverAddress(filterSummary.host, filterSummary.port)})`
                            : ""}
                        </button>
                      ) : null}
                      <p className="ml-auto font-mono text-[0.66rem] uppercase tracking-[0.1em] text-[#7483a1]">
                        Showing {filteredConnections.length} of {connections.length}
                      </p>
                    </div>

                    {filteredConnections.length === 0 ? (
                      <div className="mt-4 rounded-2xl border border-dashed border-[rgba(79,195,247,0.2)] bg-[rgba(8,8,25,0.5)] px-6 py-10 text-center">
                        <Users size={26} aria-hidden="true" className="mx-auto text-[#4fc3f7]" />
                        <p className="mt-3 font-display text-lg font-semibold text-white">
                          {connections.length === 0 ? "No connections in the last 7 days" : "No connections match your filters"}
                        </p>
                        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#8d9bb8]">
                          {connections.length === 0
                            ? "When a player joins an allowed tracked server, the join appears here with the player, server and time."
                            : "Try a different search or clear the server filter."}
                        </p>
                      </div>
                    ) : (
                      <ul className="mt-4 space-y-2.5">
                        {filteredConnections.map((connection) => {
                          const remaining = secondsUntil(connection.expiresAt, nowMs ?? Date.now());
                          return (
                            <li
                              key={connection.id}
                              className="rounded-2xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="flex flex-wrap items-center gap-2 font-display text-base font-semibold text-white">
                                    <span className="break-all">{connection.playerName}</span>
                                    <span className={`rounded-md border px-2 py-0.5 text-[0.62rem] font-semibold ${actionBadgeClass(connection.action)}`}>
                                      {actionLabel(connection.action)}
                                    </span>
                                  </p>
                                  <p className="mt-1 break-all font-mono text-xs text-[#9fdcff]">
                                    {serverAddress(connection.host, connection.port)}
                                  </p>
                                  {connection.playerUuid ? (
                                    <p className="mt-0.5 break-all font-mono text-[0.66rem] text-[#7483a1]">
                                      UUID {connection.playerUuid}
                                    </p>
                                  ) : null}
                                </div>
                                <div className="text-right">
                                  <p className="text-xs font-medium text-[#e3edfc]">{formatIsoUtc(connection.joinedAt)}</p>
                                  <p className="mt-1 text-[0.68rem] text-[#8593b0]">
                                    Expires in {formatDuration(remaining)} ({formatIsoUtc(connection.expiresAt)})
                                  </p>
                                  {connection.action === "webhook" ? (
                                    <p
                                      className={`mt-1 inline-flex items-center gap-1 text-[0.68rem] font-medium ${
                                        connection.notified ? "text-[#7ce8ad]" : "text-[#ffcf7a]"
                                      }`}
                                    >
                                      {connection.notified ? (
                                        <Check size={12} aria-hidden="true" />
                                      ) : (
                                        <TriangleAlert size={12} aria-hidden="true" />
                                      )}
                                      {connection.notified ? "Webhook sent" : connection.notified === false ? "Webhook failed" : "Webhook not sent"}
                                    </p>
                                  ) : null}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </>
                )}
              </article>
            ) : null}

            <p className="flex items-start gap-2 text-xs leading-relaxed text-[#7f8dab]">
              <BellRing size={14} aria-hidden="true" className="mt-0.5 flex-none text-[#4fc3f7]" />
              Webhook notifications are sent from the website when the client reports a join, so the
              webhook URL never leaves the server. Actions: {actionOptions.map((option) => option.label).join(", ")}.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function SessionRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <li className="flex items-start justify-between gap-3 rounded-xl border border-[rgba(79,195,247,0.1)] bg-[rgba(8,8,25,0.4)] px-3.5 py-2.5">
      <span className="text-xs text-[#8593b0]">{label}</span>
      <span className={`min-w-0 break-words text-right text-xs font-medium text-[#e3edfc] ${mono ? "font-mono" : ""}`}>
        {value}
      </span>
    </li>
  );
}
