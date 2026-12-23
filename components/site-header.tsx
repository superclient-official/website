"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Home, LayoutDashboard, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import { DiscordIcon } from "@/components/icons";
import { navLinks } from "@/lib/content";
import type { Session } from "@/lib/session";
import { discordAvatarUrl, displayName } from "@/lib/user";

type SiteHeaderProps = {
  session: Session | null;
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/docs") return pathname === "/docs" || pathname.startsWith("/docs/");
  return false;
}

export function SiteHeader({ session }: SiteHeaderProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      <header
        className="site-header"
        data-scrolled={scrolled ? "true" : "false"}
        data-menu-open={mobileOpen ? "true" : "false"}
      >
      <div className="container-x site-header-inner">
        <Link href="/" className="brand" aria-label="SuperClient home" onClick={closeMobile}>
          <Image
            src="/logo.png"
            alt=""
            width={102}
            height={55}
            priority
            className="brand-logo"
          />
          <span className="brand-name">
            Super<span>Client</span>
          </span>
        </Link>

        <nav className="nav-desktop" aria-label="Primary">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="nav-link"
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="auth-slot">
          {session ? (
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                className="account-button"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                aria-label={`Account menu for ${displayName(session)}`}
                onClick={() => setAccountOpen((open) => !open)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={discordAvatarUrl(session, 64)}
                  alt=""
                  width={32}
                  height={32}
                  className="account-avatar"
                  referrerPolicy="no-referrer"
                />
                <span className="account-name">{displayName(session)}</span>
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  className={`mr-1 text-[#8fa0c2] transition-transform duration-200 ${accountOpen ? "rotate-180" : ""}`}
                />
              </button>

              {accountOpen ? (
                <div className="account-menu" role="menu" aria-label="Account">
                  <div className="border-b border-[rgba(79,195,247,0.12)] px-2.5 pb-3 pt-2">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={discordAvatarUrl(session, 128)}
                        alt={`${displayName(session)}'s Discord avatar`}
                        width={44}
                        height={44}
                        className="h-11 w-11 rounded-full border border-[rgba(79,195,247,0.35)] bg-[#0d0d2e] object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{displayName(session)}</p>
                        <p className="truncate font-mono text-[0.7rem] text-[#8fa0c2]">@{session.username}</p>
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {session.isAdmin ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[rgba(43,213,118,0.3)] bg-[rgba(43,213,118,0.1)] px-1.5 py-0.5 text-[0.64rem] font-semibold text-[#7ce8ad]">
                          <ShieldCheck size={12} aria-hidden="true" />
                          Admin access
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-md border border-[rgba(255,23,68,0.28)] bg-[rgba(255,23,68,0.08)] px-1.5 py-0.5 text-[0.64rem] font-semibold text-[#ff9caf]">
                          No admin role
                        </span>
                      )}
                      <span className="font-mono text-[0.62rem] uppercase tracking-[0.08em] text-[#6f7d9b]">
                        Signed in with Discord
                      </span>
                    </div>
                  </div>

                  <div className="p-1.5">
                    {session.isAdmin ? (
                      <Link href="/admin" className="menu-item" role="menuitem" onClick={() => setAccountOpen(false)}>
                        <LayoutDashboard size={16} aria-hidden="true" />
                        Admin panel
                      </Link>
                    ) : (
                      <p className="px-2.5 py-2 text-[0.76rem] leading-relaxed text-[#7d8ba9]">
                        An admin role in the SuperClient Discord is required to open the admin panel.
                      </p>
                    )}
                    <Link href="/" className="menu-item" role="menuitem" onClick={() => setAccountOpen(false)}>
                      <Home size={16} aria-hidden="true" />
                      Home
                    </Link>
                    <form action="/api/auth/logout" method="post">
                      <button type="submit" className="menu-item menu-item-danger" role="menuitem">
                        <LogOut size={16} aria-hidden="true" />
                        Sign out
                      </button>
                    </form>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <Link href="/login?next=/admin" className="btn btn-discord login-header-btn">
              <DiscordIcon className="text-base" />
              <span>
                Login<span className="login-long"> with</span> Discord
              </span>
            </Link>
          )}

          <button
            type="button"
            className="mobile-toggle"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
      </header>

      {/* Kept outside <header>: the header's backdrop-filter would otherwise act as
          the containing block for this fixed-position panel and collapse it. */}
      {mobileOpen ? (
        <div id="mobile-menu" className="mobile-menu">
          <nav aria-label="Mobile">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className="mobile-link" onClick={closeMobile}>
                {link.label}
                <span aria-hidden="true" className="font-mono text-sm text-[#4fc3f7]">
                  ↗
                </span>
              </Link>
            ))}
          </nav>

          <div className="mt-6">
            {session ? (
              <div className="rounded-2xl border border-[rgba(79,195,247,0.16)] bg-[rgba(9,9,28,0.75)] p-4">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={discordAvatarUrl(session, 128)}
                    alt=""
                    width={48}
                    height={48}
                    className="h-12 w-12 rounded-full border border-[rgba(79,195,247,0.35)] object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{displayName(session)}</p>
                    <p className="truncate font-mono text-xs text-[#8fa0c2]">@{session.username}</p>
                  </div>
                </div>
                <div className="mt-4 grid gap-2">
                  {session.isAdmin ? (
                    <Link href="/admin" className="btn btn-primary w-full" onClick={closeMobile}>
                      <LayoutDashboard size={16} aria-hidden="true" />
                      Open admin panel
                    </Link>
                  ) : (
                    <p className="rounded-lg border border-[rgba(255,23,68,0.24)] bg-[rgba(255,23,68,0.07)] px-3 py-2 text-xs leading-relaxed text-[#ffabba]">
                      This Discord account doesn&apos;t have an admin role in the SuperClient server.
                    </p>
                  )}
                  <form action="/api/auth/logout" method="post">
                    <button type="submit" className="btn btn-danger w-full">
                      <LogOut size={16} aria-hidden="true" />
                      Sign out
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <Link href="/login?next=/admin" className="btn btn-discord w-full" onClick={closeMobile}>
                <DiscordIcon className="text-base" />
                Login with Discord
              </Link>
            )}
          </div>

          <p className="mt-6 text-center font-mono text-[0.66rem] uppercase tracking-[0.14em] text-[#6f7d9b]">
            Minecraft &amp; Roblox · Game client
          </p>
        </div>
      ) : null}
    </>
  );
}
