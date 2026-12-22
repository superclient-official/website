import Image from "next/image";
import Link from "next/link";
import { Github } from "lucide-react";
import { DiscordIcon } from "@/components/icons";
import { site } from "@/lib/content";

const productLinks = [
  { label: "Features", href: "/#features" },
  { label: "Showcase", href: "/#showcase" },
  { label: "Modules", href: "/#modules" },
  { label: "Platforms", href: "/#platforms" },
  { label: "Documentation", href: "/docs" },
];

const communityLinks = [
  { label: "Discord server", href: site.discord, external: true },
  { label: "GitHub organization", href: site.github, external: true },
  { label: "Admin login", href: "/login?next=/admin" },
];

const legalLinks = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
];

export function SiteFooter() {
  return (
    <footer className="relative mt-8 border-t border-[rgba(79,195,247,0.1)] bg-[rgba(4,4,13,0.72)]">
      <div className="container-x py-14 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_0.65fr_0.65fr_0.6fr]">
          <div className="max-w-sm">
            <Link href="/" className="brand" aria-label="SuperClient home">
              <Image src="/logo.png" alt="" width={118} height={64} className="brand-logo" />
              <span className="brand-name">
                Super<span>Client</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-[#8f9dba]">
              The Minecraft &amp; Roblox game client with 35 modules, a clean overlay and Discord presence.
            </p>
            <p className="mt-3 text-sm font-medium leading-relaxed text-[#ff9eb0]">
              SuperClient is not a server host. We don&apos;t rent servers or run your worlds.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <a
                href={site.discord}
                target="_blank"
                rel="noreferrer"
                aria-label="SuperClient on Discord"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[rgba(79,195,247,0.18)] bg-[rgba(13,13,46,0.65)] text-[#a9b7d5] transition hover:border-[rgba(88,101,242,0.65)] hover:text-white"
              >
                <DiscordIcon className="text-lg" />
              </a>
              <a
                href={site.github}
                target="_blank"
                rel="noreferrer"
                aria-label="SuperClient on GitHub"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[rgba(79,195,247,0.18)] bg-[rgba(13,13,46,0.65)] text-[#a9b7d5] transition hover:border-[rgba(79,195,247,0.55)] hover:text-white"
              >
                <Github size={18} aria-hidden="true" />
              </a>
            </div>
          </div>

          <FooterColumn title="Product" links={productLinks} />
          <FooterColumn title="Community" links={communityLinks} />
          <FooterColumn title="Legal" links={legalLinks} />
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[rgba(79,195,247,0.1)] pt-6 text-xs text-[#7685a3] md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} SuperClient. All rights reserved.</p>
          <p className="font-mono text-[0.66rem] uppercase tracking-[0.12em] text-[#6b7a99]">
            Game client for Minecraft &amp; Roblox · Not a hosting provider
          </p>
        </div>
        <p className="mt-3 text-[0.7rem] leading-relaxed text-[#5f6d8b]">
          Not affiliated with Mojang Studios, Microsoft, Roblox Corporation or Discord Inc.
        </p>
      </div>
    </footer>
  );
}

type FooterLink = { label: string; href: string; external?: boolean };

function FooterColumn({ title, links }: { title: string; links: readonly FooterLink[] }) {
  return (
    <div>
      <h2 className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[#4fc3f7]">
        {title}
      </h2>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.label}>
            {link.external ? (
              <a href={link.href} target="_blank" rel="noreferrer" className="footer-link">
                {link.label} <span aria-hidden="true">↗</span>
              </a>
            ) : (
              <Link href={link.href} className="footer-link">
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
