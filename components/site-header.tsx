"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Home, LayoutDashboard, LogOut, Menu, ShieldCheck, X } from "lucide-react";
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
                  </div>

                  <div className="p-1.5">
                    <Link href="/dashboard" className="menu-item" role="menuitem" onClick={() => setAccountOpen(false)}>
                      <LayoutDashboard size={16} aria-hidden="true" />
                      Dashboard
                    </Link>
                    {session.isAdmin ? (
                      <Link href="/admin" className="menu-item" role="menuitem" onClick={() => setAccountOpen(false)}>
                        <ShieldCheck size={16} aria-hidden="true" />
                        Admin panel
                      </Link>
                    ) : null}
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
          ) : null}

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
                  <Link href="/dashboard" className="btn btn-primary w-full" onClick={closeMobile}>
                    <LayoutDashboard size={16} aria-hidden="true" />
                    Open dashboard
                  </Link>
                  {session.isAdmin ? (
                    <Link href="/admin" className="btn btn-ghost w-full" onClick={closeMobile}>
                      <ShieldCheck size={16} aria-hidden="true" />
                      Admin panel
                    </Link>
                  ) : null}
                  <Link href="/" className="btn btn-ghost w-full" onClick={closeMobile}>
                    <Home size={16} aria-hidden="true" />
                    Home
                  </Link>
                  <form action="/api/auth/logout" method="post">
                    <button type="submit" className="btn btn-danger w-full">
                      <LogOut size={16} aria-hidden="true" />
                      Sign out
                    </button>
                  </form>
                </div>
              </div>
            ) : null}
          </div>

          <p className="mt-6 text-center font-mono text-[0.66rem] uppercase tracking-[0.14em] text-[#6f7d9b]">
            Minecraft · Game client
          </p>
        </div>
      ) : null}
    </>
  );
}
