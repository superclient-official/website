import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, ServerOff } from "lucide-react";
import { DiscordIcon } from "@/components/icons";
import { categoryCounts, categoryOrder, modules, site } from "@/lib/content";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "How to use SuperClient: opening the overlay, modules, settings, Discord presence, the add-on API and admin login.",
  alternates: { canonical: "/docs" },
};

const toc = [
  { id: "getting-started", label: "Getting started" },
  { id: "overlay", label: "Opening the overlay" },
  { id: "modules", label: "Modules" },
  { id: "settings", label: "Settings" },
  { id: "discord-presence", label: "Discord presence" },
  { id: "addons", label: "Add-on API" },
  { id: "admin-login", label: "Admin login" },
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
    }
}`;

export default function DocsPage() {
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
            <span className="pill">
              <BookOpen size={14} aria-hidden="true" />
              Docs · SuperClient v{site.version}
            </span>
            <h1 className="mt-5 font-display text-[clamp(2.5rem,5.6vw,4.2rem)] font-bold leading-[1.02] tracking-[-0.045em] text-white">
              SuperClient <span className="text-gradient">documentation.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-[1.02rem] leading-[1.8] text-[#9fadca]">
              Everything you need to go from download to fully configured: the overlay, all{" "}
              {modules.length} modules, settings, Discord Rich Presence, add-ons and the admin login.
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
              SuperClient is a <strong>game client</strong> for Minecraft and Roblox. It runs on your
              PC alongside the games you already play and adds a clean in-game overlay, modules, HUD
              elements and Discord presence.
            </p>
            <div className="callout callout-red">
              <strong>Not a server host.</strong> SuperClient does not rent servers, sell RAM or host
              Minecraft or Roblox worlds. There is no server panel to manage here — you keep playing
              on your own worlds and the servers you already use.
            </div>
            <ul>
              <li>
                <strong>Minecraft:</strong> SuperClient v{site.version} is a Fabric client for
                Minecraft {site.minecraftVersion} (Fabric Loader {site.fabricVersion}).
              </li>
              <li>
                <strong>Roblox:</strong> the SuperClient Roblox build is distributed through our
                Discord. Join the server and check the builds channel.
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

            <h2 id="modules" className="scroll-mt-28">
              Modules
            </h2>
            <p>
              The current Minecraft build registers <strong>{modules.length} modules</strong> across{" "}
              {categoryOrder.length} categories. Every module has a keybind you can change in its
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
              <code>SuperClientAPI</code> to register categories, modules, windows or screens, open
              windows, or read the client version and open-GUI key:
            </p>
            <pre className="code-block">
              <code>{apiExample}</code>
            </pre>
            <p>
              If an add-on throws while initializing, SuperClient logs the error and keeps loading
              the rest of your mods.
            </p>

            <h2 id="admin-login" className="scroll-mt-28">
              Admin login
            </h2>
            <p>
              The website has an admin area at{" "}
              <a href="/admin">superclient.org/admin</a>. It is only for members of the SuperClient
              Discord who hold one of the configured admin roles.
            </p>
            <ol>
              <li>
                Click <strong>Login with Discord</strong> in the top-right corner of the site.
              </li>
              <li>
                Authorize the <code>identify</code> and <code>guilds.members.read</code> scopes. We
                use them to read your username, avatar and roles in the SuperClient server.
              </li>
              <li>
                Once you&apos;re back, your avatar and username appear in the header. Open the account
                menu to visit the admin panel or sign out.
              </li>
              <li>
                If your Discord account doesn&apos;t have an admin role, <code>/admin</code> shows an
                access-denied page. Regular players never need to log in to use the client.
              </li>
            </ol>
            <div className="callout">
              <strong>For site maintainers:</strong> configure{" "}
              <code>DISCORD_CLIENT_ID</code>, <code>DISCORD_CLIENT_SECRET</code>,{" "}
              <code>DISCORD_GUILD_ID</code>, <code>DISCORD_ADMIN_ROLE_IDS</code>,{" "}
              <code>SESSION_SECRET</code> and <code>APP_URL</code>. The Discord redirect URI is{" "}
              <code>https://www.superclient.org/api/auth/callback/discord</code>. See{" "}
              <code>.env.example</code> and the project README for the full walkthrough.
            </div>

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
            <p className="mt-8 flex items-start gap-2.5 rounded-xl border border-[rgba(255,23,68,0.24)] bg-[rgba(46,8,20,0.3)] p-4 text-[0.86rem] text-[#d8a5b0]">
              <ServerOff size={17} aria-hidden="true" className="mt-0.5 flex-none text-[#ff7e96]" />
              <span>
                Reminder: SuperClient is a game client, not a server host. We can&apos;t help with
                rented servers, world hosting or server panels because we don&apos;t provide them.
              </span>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
