import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DiscordIcon } from "@/components/icons";
import { categoryCounts, categoryOrder, modules, site } from "@/lib/content";
import { getSiteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "How to use SuperClient: opening the overlay, chat commands, modules, settings, Discord presence and the add-on API.",
  alternates: { canonical: "/docs" },
};

const toc = [
  { id: "getting-started", label: "Getting started" },
  { id: "overlay", label: "Opening the overlay" },
  { id: "commands", label: "Chat commands" },
  { id: "modules", label: "Modules" },
  { id: "settings", label: "Settings" },
  { id: "discord-presence", label: "Discord presence" },
  { id: "addons", label: "Add-on API" },
  { id: "support", label: "Support" },
];

const entrypointExample = `"entrypoints": {
  "superclient": [
    "com.example.myaddon.MySuperClientAddon"
  ]
}`;

const apiExample = `public final class MySuperClientAddon implements SuperClientEntrypoint {
    @Override
    public void onInitializeSuperClient(SuperClientAPI api) {
        api.registerCategory("myaddon", "My Addon", "*");
        api.registerModule(new MyModule());
        api.openWindow("socials");

        // Add /superclient hello [name] and its alias /superclient hi
        api.registerCommand(SuperClientCommand.builder("hello")
                .description("Say hello")
                .alias("hi")
                .executor(ctx -> ctx.reply("Hello, " + ctx.arg(0, "world") + "!"))
                .build());
    }
}`;

const commandExample = `api.registerCommand(SuperClientCommand.builder("hello")
        .description("Say hello")
        .usage("/superclient hello [name]")
        .alias("hi")
        .executor(ctx -> {
            String target = ctx.arg(0, "world");
            ctx.reply("Hello, " + target + "!");
        })
        .build());

// Shorthand when you only need a name, description and executor:
api.registerCommand("ping", "Show your connection status", ctx -> {
    ctx.reply("Pong! You are " + ctx.minecraft().getCurrentServer().ip + ".");
});`;

export default async function DocsPage() {
  const config = await getSiteConfig();

  return (
    <>
      <section className="relative overflow-hidden border-b border-[rgba(79,195,247,0.09)] pb-14 pt-[calc(var(--header-height)+3.25rem)] md:pb-16 md:pt-[calc(var(--header-height)+4.5rem)]">
        <div
          aria-hidden="true"
          className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/3 h-72 w-[36rem] rounded-full bg-[rgba(26,26,255,0.25)] blur-[120px]"
        />
        <div className="container-x relative">
          <div className="max-w-3xl">
<h1 className="font-display text-[clamp(2.5rem,5.6vw,4.2rem)] font-bold leading-[1.02] tracking-[-0.045em] text-white">
              SuperClient <span className="text-gradient">documentation.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-[1.02rem] leading-[1.8] text-[#9fadca]">
              Everything you need to go from download to fully configured: the overlay, chat
              commands, all {config.moduleCount} modules, settings, Discord Rich Presence and
              add-ons.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={site.discord} target="_blank" rel="noreferrer" className="btn btn-discord btn-sm">
                <DiscordIcon className="text-base" />
                Get builds in Discord
              </a>
              <a href={site.github} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                GitHub organization
                <ArrowRight size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-24 pt-12 md:pb-28 md:pt-16">
        <div className="container-x grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14">
          <aside className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:self-start">
            <div className="card p-4">
              <p className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-[#4fc3f7]">
                On this page
              </p>
              <nav aria-label="Documentation sections" className="mt-3 grid gap-1">
                {toc.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="rounded-lg px-2.5 py-1.5 text-[0.84rem] text-[#a3b1ce] transition hover:bg-[rgba(79,195,247,0.08)] hover:text-white"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          <div className="prose-sc min-w-0 max-w-3xl">
            <h2 id="getting-started" className="scroll-mt-28 !mt-0">
              Getting started
            </h2>
            <p>
              SuperClient is a <strong>game client</strong> for Minecraft. It runs on your PC alongside
              the game and adds a clean in-game overlay, modules, HUD elements and Discord presence.
              A Roblox client is in development and isn&apos;t released yet.
            </p>
            <div className="callout">
              <strong>Before you install.</strong> Make sure you have Minecraft {site.minecraftVersion}{" "}
              and Fabric Loader {site.fabricVersion} ready, then grab the latest SuperClient build
              from our Discord.
            </div>
            <ul>
              <li>
                <strong>Minecraft:</strong> SuperClient v{config.version} is a Fabric client for
                Minecraft {site.minecraftVersion} (Fabric Loader {site.fabricVersion}).
              </li>
              <li>
                <strong>Roblox:</strong> in development — not released yet. Join the Discord to hear
                when it drops.
              </li>
              <li>
                <strong>Opening the menu:</strong> press <code>{site.openMenuKey}</code> in game.
              </li>
            </ul>
            <p>
              Join the{" "}
              <a href={site.discord} target="_blank" rel="noreferrer">
                SuperClient Discord
              </a>{" "}
              for downloads, update announcements and support. The Minecraft project and organization
              live on{" "}
              <a href={site.github} target="_blank" rel="noreferrer">
                GitHub
              </a>
              .
            </p>

            <h2 id="overlay" className="scroll-mt-28">
              Opening the overlay
            </h2>
            <p>
              With SuperClient loaded, press <code>Right Shift</code> to toggle the client menu. The
              overlay is built to stay out of your way:
            </p>
            <ul>
              <li>
                <strong>Sidebar tabs</strong> switch between Movement, Combat, Visual and Utility
                modules, plus a Settings section.
              </li>
              <li>
                <strong>Search bar</strong> filters every module by name or description as you type.
              </li>
              <li>
                <strong>Click a module</strong> to toggle it on or off. Enabled modules are highlighted
                and marked <code>ON</code>.
              </li>
              <li>
                <strong>Right-click a module</strong> to open its settings window, including its
                keybind and module-specific options.
              </li>
              <li>
                <strong>Drag the title bar</strong> to move the window, or use the bottom-right handle
                to resize it. SuperClient remembers your layout.
              </li>
              <li>
                <strong>Socials</strong> (bottom-left) opens the window with links to Discord, GitHub,
                the website and these docs.
              </li>
            </ul>

            <h2 id="commands" className="scroll-mt-28">
              Chat commands
            </h2>
            <p>
              SuperClient has client-side chat commands. Open chat and type{" "}
              <code>/superclient &lt;command&gt;</code> (or the short form{" "}
              <code>/sc &lt;command&gt;</code>). Commands run locally, are never sent to the server,
              and work in any world or server.
            </p>
            <ul>
              <li>
                <code>/superclient help</code> — list every available command, including commands
                added by other mods.
              </li>
              <li>
                <code>/superclient help &lt;command&gt;</code> — show a command&apos;s usage and
                aliases.
              </li>
              <li>
                <code>/superclient link &lt;code&gt;</code> — link the Minecraft account you are
                playing on to your Discord account, using a one-time code from your{" "}
                <Link href="/dashboard">dashboard</Link>.
              </li>
            </ul>
            <p>
              Arguments are split on spaces. Wrap text in double quotes to keep it together as one
              argument (<code>/superclient hello &quot;big world&quot;</code>). Add-on mods can
              register their own commands through the <a href="#addons">Add-on API</a>.
            </p>

            <h2 id="modules" className="scroll-mt-28">
              Modules
            </h2>
            <p>
              The current Minecraft build registers <strong>{config.moduleCount} modules</strong> across{" "}
              {config.categoryCount} categories. Every module has a keybind you can change in its
              settings.
            </p>
            <div className="my-5 grid gap-3 sm:grid-cols-2">
              {categoryOrder.map((category) => (
                <div
                  key={category}
                  className="rounded-xl border border-[rgba(79,195,247,0.14)] bg-[rgba(8,8,25,0.55)] p-4"
                >
                  <p className="!m-0 flex items-center justify-between gap-2 font-display text-base font-semibold text-white">
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                    <span className="font-mono text-sm text-[#4fc3f7]">{categoryCounts[category]}</span>
                  </p>
                  <p className="!mb-0 !mt-2 text-[0.84rem] leading-relaxed text-[#8d9bb8]">
                    {modules
                      .filter((module) => module.category === category)
                      .map((module) => module.name)
                      .join(", ")}
                    .
                  </p>
                </div>
              ))}
            </div>
            <p>
              Want the full descriptions? The{" "}
              <Link href="/#modules">module catalog on the home page</Link> is filterable and
              searchable. Two useful pairings: <strong>Flight</strong> pairs well with{" "}
              <strong>NoFall</strong>, and <strong>ESP</strong> + <strong>Tracers</strong> make a
              strong visual combo.
            </p>

            <h2 id="settings" className="scroll-mt-28">
              Settings
            </h2>
            <p>
              The Settings tab holds client-wide options. Changes are saved when you close the menu or
              exit the game.
            </p>
            <ul>
              <li>
                <strong>Open GUI Key</strong> — the key that opens the overlay. Default:{" "}
                <code>Right Shift</code>. Click the row, then press the new key or mouse button.
              </li>
              <li>
                <strong>Toggle Messages</strong> — shows or hides chat notifications when modules are
                toggled.
              </li>
              <li>
                <strong>Message Location</strong> — choose where toggle notifications appear.
              </li>
              <li>
                <strong>Toggle Sound</strong> — enables or disables the module toggle sound effects.
              </li>
              <li>
                <strong>Debug Mode</strong> — writes extra diagnostic logs for troubleshooting.
              </li>
              <li>
                <strong>Version</strong> — shows the installed SuperClient version.
              </li>
            </ul>

            <h2 id="discord-presence" className="scroll-mt-28">
              Discord presence
            </h2>
            <p>
              Turn on the <strong>DiscordPresence</strong> module and SuperClient appears in your
              Discord activity. It talks directly to the desktop Discord app over local IPC — no
              separate program or account linking required.
            </p>
            <ul>
              <li>Make sure the Discord desktop app is running on the same PC.</li>
              <li>
                Toggle <code>DiscordPresence</code> on under the Utility tab. SuperClient connects and
                reconnects automatically.
              </li>
              <li>
                Your presence shows SuperClient along with the game you&apos;re playing. Toggle the
                module off to clear it.
              </li>
            </ul>

            <h2 id="addons" className="scroll-mt-28">
              Add-on API
            </h2>
            <p>
              Other Fabric mods can hook into SuperClient through the{" "}
              <code>superclient</code> entrypoint. Declare it in your mod metadata:
            </p>
            <pre className="code-block">
              <code>{entrypointExample}</code>
            </pre>
            <p>
              Then implement <code>SuperClientEntrypoint</code> and use{" "}
              <code>SuperClientAPI</code> to register categories, modules, windows, screens or chat
              commands, open windows, or read the client version and open-GUI key:
            </p>
            <pre className="code-block">
              <code>{apiExample}</code>
            </pre>
            <h3>Command API</h3>
            <p>
              <code>api.registerCommand(...)</code> adds a command under{" "}
              <code>/superclient &lt;name&gt;</code> (and <code>/sc</code>). A command has a name
              (1–32 characters: a–z, 0–9, <code>_</code>, <code>-</code>), an optional description
              and usage line, optional aliases, and an executor. Names and aliases must be unique —
              registering a duplicate throws <code>IllegalArgumentException</code>, which SuperClient
              logs without stopping your mod.
            </p>
            <pre className="code-block">
              <code>{commandExample}</code>
            </pre>
            <p>
              The executor receives a <code>CommandContext</code>:
            </p>
            <ul>
              <li>
                <code>ctx.args()</code>, <code>ctx.arg(i)</code>, <code>ctx.arg(i, fallback)</code>,{" "}
                <code>ctx.argCount()</code>, <code>ctx.joinedArgs(from)</code> and{" "}
                <code>ctx.rawArgs()</code> read the arguments the player typed.
              </li>
              <li>
                <code>ctx.reply(text)</code> sends a <code>[SuperClient]</code> chat line to the
                player; <code>ctx.sendUsage()</code> prints the command&apos;s usage line.{" "}
                <code>ctx.reply</code> is safe to call from background threads.
              </li>
              <li>
                <code>ctx.label()</code> is the name or alias the player used,{" "}
                <code>ctx.command()</code> is the registered command, and{" "}
                <code>ctx.minecraft()</code> is the <code>Minecraft</code> client instance.
              </li>
            </ul>
            <p>
              Use <code>api.unregisterCommand(nameOrAlias)</code> to remove a command,{" "}
              <code>api.getCommand(nameOrAlias)</code> to look one up and{" "}
              <code>api.getCommands()</code> to list them. Built-in commands (<code>help</code> and{" "}
              <code>link</code>) are registered before add-ons load. If an executor throws, the
              error is logged and the player sees a short failure message instead of the chat
              closing silently.
            </p>
            <p>
              If an add-on throws while initializing, SuperClient logs the error and keeps loading
              the rest of your mods.
            </p>

            <h2 id="support" className="scroll-mt-28">
              Support
            </h2>
            <p>
              Builds, announcements and help all live in the{" "}
              <a href={site.discord} target="_blank" rel="noreferrer">
                SuperClient Discord
              </a>
              . For the Minecraft project, check{" "}
              <a href={site.github} target="_blank" rel="noreferrer">
                github.com/superclient-official
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
