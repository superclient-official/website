import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Blocks,
  Check,
  Gamepad2,
  Github,
  Layers,
  LayoutGrid,
  Plus,
  Radio,
  ServerOff,
  ShieldCheck,
  SlidersHorizontal,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { ClientShowcase } from "@/components/client-showcase";
import { DiscordIcon } from "@/components/icons";
import { ModuleCatalog } from "@/components/module-catalog";
import { RotatingWord } from "@/components/rotating-word";
import { categoryCounts, categoryOrder, faqs, modules, site, stats } from "@/lib/content";

export const metadata: Metadata = {
  title: "SuperClient — Minecraft & Roblox game client, not a server host",
  description: site.description,
  alternates: { canonical: "/" },
};

type Feature = {
  icon: LucideIcon;
  title: string;
  copy: string;
  tone?: "red";
};

const features: Feature[] = [
  {
    icon: Gamepad2,
    title: "Built for two games",
    copy: "One client for Minecraft and Roblox. The same SuperClient look, the same module philosophy and the same Discord community — whichever game you're loading up.",
  },
  {
    icon: Layers,
    title: "35 modules, zero clutter",
    copy: "Flight, Scaffold, ESP, Tracers, AutoTotem and plenty more. Toggle what you need, leave the rest off, and search the whole list in a keystroke.",
  },
  {
    icon: SlidersHorizontal,
    title: "A control panel that makes sense",
    copy: "A draggable, resizable overlay with category tabs, instant search, per-module settings and keybinds. Right-click any module to make it yours.",
  },
  {
    icon: Zap,
    title: "Fast where it counts",
    copy: "The Minecraft build is a lightweight Fabric client for 1.21.11. Modules react immediately, toggle feedback is instant, and the menu stays out of your way.",
  },
  {
    icon: Radio,
    title: "Discord presence built in",
    copy: "Flip on DiscordPresence and your friends see SuperClient in your Discord activity. No extra apps, no fiddling — it connects over local Discord IPC.",
  },
  {
    icon: ServerOff,
    title: "A client — never a host",
    copy: "We don't rent servers, sell RAM or lock your world behind a panel. SuperClient runs on your PC beside the games you already play.",
    tone: "red",
  },
];

const heroWords = ["PvP", "building", "exploring", "flying", "mining", "trading"];
const ctaWords = ["flying", "building", "PvPing", "exploring", "mining", "trading"];

const moduleSummary = categoryOrder
  .map((category) => `${categoryCounts[category]} ${category}`)
  .join(" · ");

export default function HomePage() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      {/* Hero                                                               */}
      {/* ------------------------------------------------------------------ */}
      <section className="hero bg-grid">
        <div className="container-x">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-6">
            <div className="relative z-10">
              <div className="pill animate-rise flex-wrap justify-center">
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="ping-soft absolute inline-flex h-full w-full rounded-full bg-[#4fc3f7]" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4fc3f7]" />
                  </span>
                  Minecraft + Roblox client
                </span>
                <span className="whitespace-nowrap">
                  <span className="text-[#5f6d8c]">/</span>{" "}
                  <span className="text-[#ff9caf]">Not a server host</span>
                </span>
              </div>

              <h1 className="hero-title animate-rise delay-1">
                Minecraft &amp; Roblox clients that <span className="text-gradient">actually hit.</span>
              </h1>

              <p className="hero-sub animate-rise delay-2">
                <strong>SuperClient</strong> is a fast, free game client for Minecraft and Roblox — 35
                toggleable modules, a clean in-game overlay and Discord presence, all in one place.
                It&apos;s a client, not a host: you keep playing on your own worlds and servers while
                SuperClient runs on your PC.
              </p>

              <div className="mt-8 flex flex-wrap gap-3 animate-rise delay-3">
                <a href={site.discord} target="_blank" rel="noreferrer" className="btn btn-primary">
                  <DiscordIcon className="text-base" />
                  Get SuperClient
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
                <Link href="#showcase" className="btn btn-ghost">
                  <LayoutGrid size={16} aria-hidden="true" />
                  See it in action
                </Link>
              </div>

              <p className="rotating-line mt-5 animate-rise delay-3">
                <span>Built for</span>
                <RotatingWord words={heroWords} />
              </p>

              <div className="hero-stats animate-rise delay-4">
                {stats.map((stat) => (
                  <div key={stat.label}>
                    <div className="hero-stat-value">{stat.value}</div>
                    <div className="hero-stat-label">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative animate-rise delay-2">
              <div className="emblem-stage">
                <div className="emblem-glow" aria-hidden="true" />
                <div className="emblem-ring emblem-ring-one" aria-hidden="true">
                  <span className="emblem-orbit-dot" />
                </div>
                <div className="emblem-ring emblem-ring-two" aria-hidden="true" />
                <div className="emblem-ring emblem-ring-three" aria-hidden="true" />
                <div className="emblem-logo-wrap">
                  <Image
                    src="/logo.png"
                    alt="SuperClient logo"
                    width={710}
                    height={383}
                    priority
                    sizes="(max-width: 1024px) 60vw, 360px"
                    className="emblem-logo"
                  />
                </div>

                <div className="emblem-chip chip-1">
                  <span className="chip-dot" aria-hidden="true" />
                  Flight <b>ON</b>
                </div>
                <div className="emblem-chip emblem-chip-red chip-2">
                  <span className="chip-dot chip-dot-red" aria-hidden="true" />
                  AutoTotem <b>ON</b>
                </div>
                <div className="emblem-chip chip-3">
                  <span className="chip-dot" aria-hidden="true" />
                  Scaffold <b>ON</b>
                </div>
                <div className="emblem-chip chip-4">
                  <span className="chip-dot" aria-hidden="true" />
                  Minecraft 1.21.11 <b>+ Roblox</b>
                </div>
              </div>
            </div>
          </div>

          <div className="host-callout mt-14 animate-rise delay-4 md:mt-20">
            <span className="icon-tile icon-tile-red">
              <ServerOff size={22} aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-base font-semibold text-white sm:text-lg">
                SuperClient is a game client — not a server host.
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[#9eacc8]">
                We don&apos;t sell Minecraft or Roblox hosting, rent servers or run your worlds.
                SuperClient is software that runs on your machine alongside the games you already play.
              </p>
            </div>
            <span className="host-callout-tag">
              <ShieldCheck size={14} aria-hidden="true" />
              Client only · No hosting
            </span>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Features                                                           */}
      {/* ------------------------------------------------------------------ */}
      <section id="features" className="section-pad relative">
        <div className="container-x">
          <div className="max-w-2xl">
            <p className="eyebrow">Why SuperClient</p>
            <h2 className="section-title mt-4">
              Why play with <span className="text-gradient">SuperClient?</span>
            </h2>
            <p className="section-copy mt-5">
              A game client should feel fast, look clean and stay out of your way. SuperClient
              strips away the clunky menus and gives you the toggles, visuals and feedback you
              actually want — for Minecraft and Roblox.
            </p>
          </div>

          <div className="mt-11 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className="card card-interactive p-6">
                  <span className={`icon-tile ${feature.tone === "red" ? "icon-tile-red" : ""}`}>
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-[1.12rem] font-semibold text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-2.5 text-[0.9rem] leading-[1.7] text-[#96a3c0]">{feature.copy}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Showcase                                                           */}
      {/* ------------------------------------------------------------------ */}
      <section
        id="showcase"
        className="relative overflow-hidden border-y border-[rgba(79,195,247,0.09)] bg-[rgba(4,4,14,0.5)] py-20 md:py-28"
      >
        <div
          aria-hidden="true"
          className="bg-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-24 h-72 w-[42rem] max-w-full -translate-x-1/2 rounded-full bg-[rgba(26,26,255,0.18)] blur-[110px]"
        />
        <div className="container-x relative">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow eyebrow-center">See it in action</p>
            <h2 className="section-title mt-4">
              Your client, <span className="text-gradient">your way.</span>
            </h2>
            <p className="section-copy mx-auto mt-5 max-w-xl">
              Poke around the interface before you ever launch the game. Toggle modules, preview the
              overlay and see how SuperClient looks in Discord.
            </p>
          </div>

          <div className="mt-10">
            <ClientShowcase />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Modules                                                            */}
      {/* ------------------------------------------------------------------ */}
      <section id="modules" className="section-pad relative">
        <div className="container-x">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow">The arsenal</p>
              <h2 className="section-title mt-4">
                35 modules. <span className="text-gradient">Zero fluff.</span>
              </h2>
              <p className="section-copy mt-5">
                Every module is one click away and ready to keybind. Filter by category or search
                for exactly what you need — from movement and combat to visuals and quality-of-life
                utilities.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 lg:items-end">
              <Link href="/docs#modules" className="btn btn-ghost btn-sm">
                Read the module docs
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <p className="font-mono text-[0.64rem] uppercase tracking-[0.1em] text-[#6f7d9b]">
                {moduleSummary}
              </p>
            </div>
          </div>

          <div className="mt-9">
            <ModuleCatalog />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Platforms                                                          */}
      {/* ------------------------------------------------------------------ */}
      <section id="platforms" className="section-pad relative border-t border-[rgba(79,195,247,0.08)]">
        <div className="container-x">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow eyebrow-center">The platforms</p>
            <h2 className="section-title mt-4">
              One client. <span className="text-gradient">Two games.</span>
            </h2>
            <p className="section-copy mx-auto mt-5 max-w-xl">
              Whether you&apos;re loading up a Minecraft world or hopping into Roblox, SuperClient
              is built to be the only client you need open.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <article className="card platform-card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <span className="icon-tile">
                  <Blocks size={22} aria-hidden="true" />
                </span>
                <div className="flex flex-wrap justify-end gap-2">
                  <span className="pill">Fabric client</span>
                  <span className="pill">{site.minecraftVersion}</span>
                </div>
              </div>
              <div>
                <h3 className="font-display text-[1.85rem] font-bold text-white">Minecraft</h3>
                <p className="mt-3 text-[0.96rem] leading-[1.75] text-[#9eacc8]">
                  SuperClient v{site.version} runs as a Fabric client on Minecraft{" "}
                  {site.minecraftVersion}. Launch the game, press{" "}
                  <kbd className="rounded-md border border-[rgba(79,195,247,0.22)] bg-[rgba(13,13,46,0.8)] px-1.5 py-0.5 font-mono text-[0.8em] text-[#bfeaff]">
                    {site.openMenuKey}
                  </kbd>
                  , and your modules and overlay are right there.
                </p>
              </div>
              <ul className="platform-list">
                <li>
                  <Check size={15} aria-hidden="true" />
                  All 35 modules across four categories, searchable in-game
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  Draggable, resizable GUI with per-module settings and keybinds
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  Entrypoint API so add-on mods can register modules and windows
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  Runs alongside other Fabric mods
                </li>
              </ul>
              <div className="mt-auto flex flex-wrap gap-3 pt-1">
                <a href={site.discord} target="_blank" rel="noreferrer" className="btn btn-primary">
                  <DiscordIcon className="text-base" />
                  Get the build in Discord
                </a>
                <a href={site.github} target="_blank" rel="noreferrer" className="btn btn-ghost">
                  <Github size={16} aria-hidden="true" />
                  View on GitHub
                </a>
              </div>
            </article>

            <article className="card platform-card platform-card-red">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <span className="icon-tile icon-tile-red">
                  <Gamepad2 size={22} aria-hidden="true" />
                </span>
                <div className="flex flex-wrap justify-end gap-2">
                  <span className="pill">Roblox client</span>
                  <span className="pill">Builds via Discord</span>
                </div>
              </div>
              <div>
                <h3 className="font-display text-[1.85rem] font-bold text-white">Roblox</h3>
                <p className="mt-3 text-[0.96rem] leading-[1.75] text-[#9eacc8]">
                  SuperClient supports Roblox too. The Roblox build lives in the same Discord, with
                  the same team behind it and the same community around it — no second launcher,
                  no separate account to babysit.
                </p>
              </div>
              <ul className="platform-list">
                <li>
                  <Check size={15} aria-hidden="true" />
                  SuperClient for Roblox, from the same team
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  Latest Roblox builds and updates posted in Discord
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  One community for Minecraft, Roblox and everything in between
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  Support straight from the people building it
                </li>
              </ul>
              <div className="mt-auto flex flex-wrap gap-3 pt-1">
                <a href={site.discord} target="_blank" rel="noreferrer" className="btn btn-red">
                  <DiscordIcon className="text-base" />
                  Get the Roblox build
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              </div>
            </article>
          </div>

          <div className="host-callout mt-5">
            <span className="icon-tile icon-tile-red">
              <ServerOff size={22} aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-display text-base font-semibold text-white sm:text-lg">
                We don&apos;t host your worlds.
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#9eacc8]">
                SuperClient is not a hosting provider. There is no server panel, no rented RAM and
                no world tied to us. You play Minecraft and Roblox on your own accounts and
                servers — SuperClient just makes the client side better.
              </p>
            </div>
            <Link href="#faq" className="host-callout-tag transition hover:text-white">
              Read the FAQ
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* FAQ                                                                */}
      {/* ------------------------------------------------------------------ */}
      <section id="faq" className="section-pad relative border-t border-[rgba(79,195,247,0.08)]">
        <div className="container-x grid gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:gap-14">
          <div>
            <p className="eyebrow">FAQ</p>
            <h2 className="section-title mt-4">
              Questions, <span className="text-gradient">answered.</span>
            </h2>
            <p className="section-copy mt-5">
              Everything you need to know before you press {site.openMenuKey}. Still unsure?
              The Discord is the fastest place to reach us.
            </p>

            <div className="card mt-7 p-5">
              <p className="font-display text-base font-semibold text-white">
                Still wondering about something?
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#93a1be]">
                Ask in the SuperClient Discord — builds, updates and support all live there.
              </p>
              <a
                href={site.discord}
                target="_blank"
                rel="noreferrer"
                className="btn btn-discord btn-sm mt-4"
              >
                <DiscordIcon className="text-base" />
                Join the Discord
              </a>
            </div>
          </div>

          <div className="space-y-3">
            {faqs.map((faq) => (
              <details key={faq.question} className="faq-item">
                <summary>
                  <span>{faq.question}</span>
                  <span className="faq-plus" aria-hidden="true">
                    <Plus size={16} />
                  </span>
                </summary>
                <div className="faq-answer">{faq.answer}</div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Final CTA                                                          */}
      {/* ------------------------------------------------------------------ */}
      <section className="pb-24 pt-4 md:pb-28">
        <div className="container-x">
          <div className="cta-panel text-center">
            <Image
              src="/logo.png"
              alt=""
              width={710}
              height={383}
              sizes="74px"
              className="cta-logo"
            />
            <h2 className="relative mt-6 font-display text-[clamp(2.3rem,5.2vw,3.9rem)] font-bold leading-[1.02] text-white">
              Ready to dive in?
              <span className="mt-2 block text-[clamp(1.25rem,2.6vw,1.95rem)] font-semibold tracking-[-0.03em] text-[#c9d6ee]">
                Start <RotatingWord words={ctaWords} intervalMs={1900} className="rotating-big" />
              </span>
            </h2>
            <p className="relative mx-auto mt-5 max-w-xl text-[0.98rem] leading-[1.75] text-[#a5b3cf]">
              Grab the client, join the community and play your way. There&apos;s no server to
              rent — SuperClient is a game client for Minecraft and Roblox, not a host.
            </p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <a href={site.discord} target="_blank" rel="noreferrer" className="btn btn-primary">
                <DiscordIcon className="text-base" />
                Join the Discord
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <Link href="/login?next=/admin" className="btn btn-ghost">
                <ShieldCheck size={16} aria-hidden="true" />
                Admin login
              </Link>
            </div>
            <p className="relative mt-6 font-mono text-[0.64rem] uppercase tracking-[0.14em] text-[#71809e]">
              Minecraft + Roblox · 35 modules · Game client, never a host
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
