export const site = {
  name: "SuperClient",
  url: "https://www.superclient.org",
  title: "SuperClient — Minecraft & Roblox game client",
  description:
    "SuperClient is a fast, free game client for Minecraft and Roblox with 35 toggleable modules, a clean in-game overlay and Discord presence. It is a client, not a server host.",
  discord: "https://discord.gg/superclient",
  github: "https://github.com/superclient-official",
  version: "1.1.1",
  minecraftVersion: "1.21.11",
  fabricVersion: "0.18.1",
  openMenuKey: "Right Shift",
} as const;

export const navLinks = [
  { label: "Features", href: "/#features" },
  { label: "Showcase", href: "/#showcase" },
  { label: "Modules", href: "/#modules" },
  { label: "Platforms", href: "/#platforms" },
  { label: "Docs", href: "/docs" },
  { label: "FAQ", href: "/#faq" },
] as const;

export type ModuleCategory = "movement" | "combat" | "visual" | "utility";

export type ModuleInfo = {
  name: string;
  description: string;
  category: ModuleCategory;
};

export const categoryMeta: Record<
  ModuleCategory,
  { label: string; plural: string; blurb: string; color: string }
> = {
  movement: {
    label: "Movement",
    plural: "Movement",
    blurb: "Get around faster, higher and safer.",
    color: "#4fc3f7",
  },
  combat: {
    label: "Combat",
    plural: "Combat",
    blurb: "Stay in the fight when it matters.",
    color: "#ff5c7a",
  },
  visual: {
    label: "Visual",
    plural: "Visual",
    blurb: "See players, paths and gear more clearly.",
    color: "#8f9bff",
  },
  utility: {
    label: "Utility",
    plural: "Utility",
    blurb: "The quality-of-life tools that do the boring bits.",
    color: "#7dd3fc",
  },
};

export const modules: ModuleInfo[] = [
  // Movement — 15
  { name: "AirJump", description: "Lets you jump in mid-air.", category: "movement" },
  { name: "AutoJump", description: "Automatically jumps.", category: "movement" },
  { name: "AutoSprint", description: "Automatically sprints while moving forward.", category: "movement" },
  { name: "Blink", description: "Suspends your movement packets and sends them all at once on disable.", category: "movement" },
  { name: "ClickTP", description: "Teleports you to the block you right-click on.", category: "movement" },
  { name: "FastClimb", description: "Allows you to climb faster.", category: "movement" },
  { name: "Flight", description: "FLYYYY! No Fall is recommended with this module.", category: "movement" },
  { name: "GUIMove", description: "Allows you to perform various actions while in GUIs.", category: "movement" },
  { name: "Jesus", description: "Walk on liquids and powder snow like Jesus.", category: "movement" },
  { name: "NoFall", description: "Negates all fall damage.", category: "movement" },
  { name: "NoSlow", description: "Allows you to move normally when using objects that slow you.", category: "movement" },
  { name: "Parkour", description: "Automatically jumps at the edges of blocks.", category: "movement" },
  { name: "SafeWalk", description: "Prevents you from walking off blocks.", category: "movement" },
  { name: "Scaffold", description: "Automatically places blocks under you.", category: "movement" },
  { name: "Spider", description: "Allows you to climb walls like a spider.", category: "movement" },
  // Combat — 1
  { name: "AutoTotem", description: "Automatically keeps a Totem of Undying in your offhand.", category: "combat" },
  // Visual — 5
  { name: "ArmorHUD", description: "Shows your armor pieces and their durability on the HUD.", category: "visual" },
  { name: "ESP", description: "Draws boxes around entities.", category: "visual" },
  { name: "Nametags", description: "Shows customizable nametags with health and equipment.", category: "visual" },
  { name: "Tracers", description: "Draws lines to entities.", category: "visual" },
  { name: "Trajectories", description: "Shows the predicted path of held projectiles.", category: "visual" },
  // Utility — 14
  { name: "AirPlace", description: "Places blocks where your crosshair is pointing in mid-air.", category: "utility" },
  { name: "AutoClicker", description: "Automatically clicks.", category: "utility" },
  { name: "AutoEat", description: "Automatically eats food when you are hungry or low on health.", category: "utility" },
  { name: "AutoReconnect", description: "Automatically reconnects when disconnected from a server.", category: "utility" },
  { name: "AutoRespawn", description: "Automatically respawns after death.", category: "utility" },
  { name: "AutoTool", description: "Automatically switches to the best tool while mining.", category: "utility" },
  { name: "ChestSwap", description: "Automatically swaps between a chestplate and an elytra.", category: "utility" },
  { name: "Coordinates", description: "Shows your coordinates, direction and biome on the HUD.", category: "utility" },
  { name: "DiscordPresence", description: "Shows SuperClient as your Discord Rich Presence.", category: "utility" },
  { name: "FastUse", description: "Allows you to use items at very high speeds.", category: "utility" },
  { name: "Fullbright", description: "Increases client-side light level so caves and night are bright.", category: "utility" },
  { name: "NameProtect", description: "Hides player names and skins.", category: "utility" },
  { name: "Reach", description: "Gives you super long arms.", category: "utility" },
  { name: "SpeedMine", description: "Allows you to quickly mine blocks.", category: "utility" },
];

export const categoryOrder: ModuleCategory[] = ["movement", "combat", "visual", "utility"];

export const categoryCounts = categoryOrder.reduce(
  (counts, category) => {
    counts[category] = modules.filter((module) => module.category === category).length;
    return counts;
  },
  {} as Record<ModuleCategory, number>,
);

export const stats = [
  { value: String(modules.length), label: "toggleable modules" },
  { value: "2", label: "games supported" },
  { value: `v${site.version}`, label: "current client build" },
] as const;

export const faqs = [
  {
    question: "Is SuperClient a server host?",
    answer:
      "No — and we want to be crystal clear about that. SuperClient is a game client for Minecraft and Roblox, not a hosting company. We don't rent servers, sell RAM or run your worlds. You keep playing on your own worlds and the servers you already use, with SuperClient running on your PC.",
  },
  {
    question: "What exactly is SuperClient?",
    answer:
      "SuperClient is a game client: software you run alongside Minecraft or Roblox to add a cleaner overlay and extra modules. For Minecraft it's a Fabric client with a draggable in-game menu, keybinds, per-module settings, HUD elements, visual overlays and Discord Rich Presence.",
  },
  {
    question: "Which games and versions are supported?",
    answer:
      "SuperClient supports Minecraft and Roblox. The current Minecraft build is v1.1.1 on Fabric for Minecraft 1.21.11. For the Roblox build, other Minecraft versions and the latest downloads, head to our Discord — builds and support live there.",
  },
  {
    question: "How much does SuperClient cost?",
    answer:
      "SuperClient is free to use. There is no server to rent and no hosting plan to buy — because we're a client, not a host. Join the Discord and grab the build for your platform.",
  },
  {
    question: "How do I open the SuperClient menu?",
    answer:
      "Press Right Shift in game. The overlay opens with category tabs for Movement, Combat, Visual and Utility, plus a Settings tab. Search for a module by name, left-click it to toggle it on or off, and right-click it to open its settings. You can rebind the open key from Settings, and the Socials button opens our links.",
  },
  {
    question: "Does it work alongside other Fabric mods?",
    answer:
      "Yes. The Minecraft client is built on Fabric and can run alongside other Fabric mods. It also exposes an entrypoint API (SuperClientAPI) so add-on mods can register categories, modules, windows and screens.",
  },
  {
    question: "How does the admin login work?",
    answer:
      "Click “Login with Discord” in the top-right corner. After Discord sends you back, your profile appears in the header and you can sign out at any time. If you're a member of the SuperClient Discord and hold one of the admin roles configured for the site, /admin unlocks. Everyone else is told they don't have access.",
  },
  {
    question: "Where do I get builds and support?",
    answer:
      "Join the SuperClient Discord for builds, announcements and support. The Minecraft project and organization live on GitHub at github.com/superclient-official.",
  },
] as const;

export const screenshotsNote =
  "Every module, toggle and overlay pictured on this site mirrors the real SuperClient interface.";
