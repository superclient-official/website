import Image from "next/image";
import { modules, site } from "@/lib/content";

export function PresencePreview({
  version = site.version,
  moduleCount = modules.length,
}: {
  version?: string;
  moduleCount?: number;
}) {
  return (
    <div className="presence-card mx-auto w-full max-w-md" role="img" aria-label="Preview of SuperClient as a Discord Rich Presence activity">
      <div className="presence-banner" />
      <div className="presence-body">
        <div className="presence-avatar">
          <Image src="/icon-512.png" alt="" width={76} height={76} className="rounded-xl" />
        </div>

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-xl font-bold tracking-tight text-white">SuperClient</h3>
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#5865f2] text-[0.6rem] font-bold text-white" aria-hidden="true">
                ✓
              </span>
            </div>
            <p className="mt-0.5 font-mono text-[0.7rem] text-[#96a0b5]">
              @superclient <span className="mx-1 text-[#5d667a]">·</span>
              <span className="presence-dot" aria-hidden="true" />
              Online
            </p>
          </div>
          <span className="rounded-md bg-[#2d303c] px-2 py-1 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-[#bcc5d8]">
            App
          </span>
        </div>

        <div className="presence-activity">
          <div className="presence-activity-art">
            <Image src="/logo.png" alt="" width={74} height={40} />
          </div>
          <div className="min-w-0">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[#a4aec2]">Playing a game</p>
            <p className="mt-0.5 truncate text-[0.98rem] font-semibold text-white">SuperClient</p>
            <p className="truncate text-[0.84rem] text-[#b9c2d6]">Minecraft 1.21.11</p>
            <p className="truncate text-[0.8rem] text-[#8d97ac]">{moduleCount} modules loaded · v{version}</p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-[#232631] px-3 py-2">
          <span className="text-[0.72rem] text-[#96a0b5]">Rich Presence via DiscordPresence</span>
          <span className="font-mono text-[0.66rem] font-semibold text-[#4fc3f7]">superclient.org</span>
        </div>
      </div>
    </div>
  );
}
