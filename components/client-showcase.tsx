"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  Eye,
  LayoutGrid,
  MousePointerClick,
  Radio,
  Search,
  type LucideIcon,
} from "lucide-react";
import { EspPreview } from "@/components/esp-preview";
import { PresencePreview } from "@/components/presence-preview";
import { modules, site, type ModuleCategory } from "@/lib/content";

type ShowcaseTabId = "client" | "visuals" | "discord";
type ClientView = ModuleCategory | "settings";

type ShowcaseTab = {
  id: ShowcaseTabId;
  label: string;
  icon: LucideIcon;
  kicker: string;
  title: string;
  body: string;
  bullets: string[];
};

function buildTabs(moduleCount: number): ShowcaseTab[] {
  return [
  {
    id: "client",
    label: "Client menu",
    icon: LayoutGrid,
    kicker: "Client menu",
    title: "Every module, one keystroke away.",
    body: "Open the overlay with Right Shift and everything is right where you expect it. Search, toggle modules, and right-click any module for its settings. Resize or drag the window and SuperClient remembers your layout.",
    bullets: [
      `Search all ${moduleCount} modules by name or description`,
      "Click to toggle, right-click for per-module settings",
      "Movement, Combat, Visual and Utility tabs plus Settings",
    ],
  },
  {
    id: "visuals",
    label: "Visual overlay",
    icon: Eye,
    kicker: "Visual overlay",
    title: "See more. Miss less.",
    body: "ESP boxes, tracers, nametags and trajectories draw cleanly over your game so you always know where everyone is. Pair them with ArmorHUD and Coordinates for a HUD that keeps the useful info in view.",
    bullets: [
      "ESP boxes and Tracers with per-entity colors",
      "Customizable Nametags with health and equipment",
      "ArmorHUD, Coordinates and projectile Trajectories",
    ],
  },
  {
    id: "discord",
    label: "Discord presence",
    icon: Radio,
    kicker: "Discord presence",
    title: "Let them know what you're running.",
    body: "The built-in DiscordPresence module connects straight to Discord IPC and shows SuperClient as your Rich Presence. No extra tools, no configuration maze — just toggle it on and your friends see what you're playing.",
    bullets: [
      "Shows SuperClient as your Discord activity",
      "Works with the desktop Discord app over local IPC",
      "Toggle it on or off with a single click",
    ],
  },
  ];
}

const viewItems: { id: ClientView; label: string; icon: string }[] = [
  { id: "movement", label: "Movement", icon: "⚡" },
  { id: "combat", label: "Combat", icon: "⚔" },
  { id: "visual", label: "Visual", icon: "🛡" },
  { id: "utility", label: "Utility", icon: "⭐" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

const initialEnabled = new Set([
  "AutoSprint",
  "NoFall",
  "SafeWalk",
  "Flight",
  "Scaffold",
  "ESP",
  "Tracers",
  "AutoTotem",
  "Coordinates",
  "DiscordPresence",
]);

function ModuleRow({
  name,
  enabled,
  onToggle,
}: {
  name: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="sc-row"
      data-on={enabled ? "true" : "false"}
      aria-pressed={enabled}
      onClick={onToggle}
    >
      <span className="sc-row-name">{name}</span>
      <span className="sc-status">{enabled ? "ON" : "OFF"}</span>
    </button>
  );
}

function ClientWindowMock({ version, moduleCount }: { version: string; moduleCount: number }) {
  const [view, setView] = useState<ClientView>("movement");
  const [enabled, setEnabled] = useState<Set<string>>(() => new Set(initialEnabled));

  const toggle = (name: string) => {
    setEnabled((previous) => {
      const next = new Set(previous);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const visibleModules =
    view === "settings" ? [] : modules.filter((module) => module.category === view);

  return (
    <div className="space-y-3">
      <div className="sc-window">
        <div className="sc-titlebar">
          <Image src="/logo.png" alt="" width={42} height={23} className="sc-titlebar-logo" />
          <span className="sc-titlebar-title">SuperClient v{version}</span>
          <span className="hidden font-mono text-[0.62rem] text-[#8ea4c9] sm:inline">
            {enabled.size}/{moduleCount} ON
          </span>
          <span className="sc-close" aria-hidden="true">
            ×
          </span>
        </div>

        <div className="grid grid-cols-[6.7rem_minmax(0,1fr)] sm:grid-cols-[9.6rem_minmax(0,1fr)]">
          <div className="sc-sidebar p-1.5">
            {viewItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="sc-nav-item"
                data-active={view === item.id ? "true" : "false"}
                aria-pressed={view === item.id}
                onClick={() => setView(item.id)}
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
              </button>
            ))}
            <p className="mt-3 hidden border-t border-[rgba(26,26,255,0.22)] px-1 pt-2 font-mono text-[0.55rem] leading-relaxed text-[#666688] sm:block">
              Right Shift toggles the GUI
            </p>
          </div>

          <div className="min-w-0 p-1.5 sm:p-2">
            <div className="sc-search mb-1.5" aria-hidden="true">
              <Search size={12} />
              <span>Search modules...</span>
            </div>

            {view === "settings" ? (
              <div>
                {[
                  ["Open GUI Key", site.openMenuKey],
                  ["Toggle Messages", "ON"],
                  ["Message Location", "Chat"],
                  ["Toggle Sound", "ON"],
                  ["Debug Mode", "OFF"],
                  ["Version", version],
                ].map(([label, value]) => (
                  <div key={label} className="sc-settings-row">
                    <span>{label}</span>
                    <span>{value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="scroll-slim max-h-[16.9rem] overflow-y-auto pr-0.5">
                <div className="sc-section-label">
                  <span>{view}</span>
                  <span>{visibleModules.length}</span>
                </div>
                <div className="mt-1 space-y-0.5" role="group" aria-label={`${view} modules — click to toggle`}>
                  {visibleModules.map((module) => (
                    <ModuleRow
                      key={module.name}
                      name={module.name}
                      enabled={enabled.has(module.name)}
                      onToggle={() => toggle(module.name)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="flex items-center justify-center gap-2 text-center font-mono text-[0.66rem] uppercase tracking-[0.1em] text-[#7f8eac]">
        <MousePointerClick size={13} aria-hidden="true" className="text-[#4fc3f7]" />
        Live preview — click a module to toggle it
      </p>
    </div>
  );
}

export function ClientShowcase({
  version = site.version,
  moduleCount = modules.length,
}: {
  version?: string;
  moduleCount?: number;
}) {
  const tabs = buildTabs(moduleCount);
  const [active, setActive] = useState<ShowcaseTabId>("client");
  const activeTab = tabs.find((tab) => tab.id === active) ?? tabs[0];

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (index + direction + tabs.length) % tabs.length;
    setActive(tabs[nextIndex].id);
    document.getElementById(`showcase-tab-${tabs[nextIndex].id}`)?.focus();
  };

  return (
    <div>
      <div className="flex justify-center">
        <div className="showcase-tabs" role="tablist" aria-label="SuperClient showcase">
          {tabs.map((tab, index) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                id={`showcase-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={active === tab.id}
                aria-controls="showcase-panel"
                tabIndex={active === tab.id ? 0 : -1}
                className="showcase-tab"
                onClick={() => setActive(tab.id)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
              >
                <Icon size={16} aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        id="showcase-panel"
        role="tabpanel"
        aria-labelledby={`showcase-tab-${activeTab.id}`}
        className="mt-8 grid items-center gap-8 sm:mt-10 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-12"
      >
        <div key={`copy-${active}`} className="animate-rise">
          <p className="eyebrow">{activeTab.kicker}</p>
          <h3 className="mt-4 text-[clamp(1.7rem,3.1vw,2.35rem)] font-bold leading-[1.08] text-white">
            {activeTab.title}
          </h3>
          <p className="mt-4 text-[0.96rem] leading-[1.75] text-[#9eacc8]">{activeTab.body}</p>
          <ul className="mt-6 space-y-3">
            {activeTab.bullets.map((bullet) => (
              <li key={bullet} className="showcase-bullet">
                <Check size={16} aria-hidden="true" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
          <Link href="/docs" className="mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4fc3f7] transition hover:text-white">
            Read the docs
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div key={`visual-${active}`} className="min-w-0 animate-rise delay-1">
          {active === "client" ? <ClientWindowMock version={version} moduleCount={moduleCount} /> : null}
          {active === "visuals" ? <EspPreview /> : null}
          {active === "discord" ? <PresencePreview version={version} moduleCount={moduleCount} /> : null}
        </div>
      </div>
    </div>
  );
}
