import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, LayoutDashboard, LogOut, ServerOff, ShieldAlert, ShieldCheck } from "lucide-react";
import { DiscordIcon } from "@/components/icons";
import { getAuthState, getSession } from "@/lib/auth";
import { site } from "@/lib/content";
import { safeNextPath } from "@/lib/session";
import { discordAvatarUrl, displayName } from "@/lib/user";

export const metadata: Metadata = {
  title: "Admin login",
  description: "Sign in with Discord to access the SuperClient admin area.",
  robots: { index: false, follow: false },
};

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const errorMessages: Record<string, string> = {
  config:
    "Discord login isn't fully configured on this deployment yet. Ask a site admin to check the environment variables.",
  cancelled: "Discord sign-in was cancelled before it finished. Try again whenever you're ready.",
  state: "That sign-in attempt expired or couldn't be verified. Please start again.",
  discord: "Discord couldn't complete the sign-in just now. Please try again in a moment.",
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const rawNext = typeof params.next === "string" ? params.next : undefined;
  const next = safeNextPath(rawNext, "/admin");
  const errorCode = typeof params.error === "string" ? params.error : "";
  const errorMessage = errorCode ? errorMessages[errorCode] ?? errorMessages.discord : "";

  const session = await getSession();
  const authState = getAuthState();
  const showDevSetupHint = process.env.NODE_ENV !== "production" && authState.missing.length > 0;
  const loginHref = `/api/auth/login?next=${encodeURIComponent(next)}`;

  return (
    <section className="relative overflow-hidden pb-24 pt-[calc(var(--header-height)+3.5rem)] md:pb-32 md:pt-[calc(var(--header-height)+5.5rem)]">
      <div
        aria-hidden="true"
        className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-36 h-80 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-[rgba(26,26,255,0.24)] blur-[120px]"
      />

      <div className="container-x relative">
        <div className="flex justify-center">
          <div className="auth-card animate-rise">
            <div className="flex flex-col items-center text-center">
              <Link href="/" className="inline-flex items-center gap-2.5" aria-label="SuperClient home">
                <Image src="/logo.png" alt="" width={112} height={60} className="h-11 w-auto" priority />
                <span className="font-display text-lg font-bold tracking-tight text-white">
                  Super<span className="text-[#4fc3f7]">Client</span>
                </span>
              </Link>
              <span className="pill mt-5">
                <ShieldCheck size={13} aria-hidden="true" />
                Admin area access
              </span>
            </div>

            {session ? (
              <SignedInPanel
                session={session}
                next={next}
                roleLabel={authState.adminRoleLabel}
              />
            ) : (
              <>
                <div className="mt-6 text-center">
                  <h1 className="font-display text-[clamp(1.9rem,4vw,2.35rem)] font-bold leading-[1.05] text-white">
                    Sign in with Discord
                  </h1>
                  <p className="mx-auto mt-3 max-w-sm text-[0.93rem] leading-[1.7] text-[#9aa8c5]">
                    This login is for the SuperClient admin area. Regular players don&apos;t need an
                    account to use the client — only Discord members with an admin role get past{" "}
                    <span className="font-mono text-[0.85em] text-[#bfeaff]">/admin</span>.
                  </p>
                </div>

                {errorMessage ? (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 rounded-xl border border-[rgba(255,23,68,0.3)] bg-[rgba(255,23,68,0.09)] px-3.5 py-3 text-left text-[0.83rem] leading-relaxed text-[#ffb3c0]"
                  >
                    <ShieldAlert size={17} aria-hidden="true" className="mt-0.5 flex-none text-[#ff6b85]" />
                    <span>{errorMessage}</span>
                  </div>
                ) : null}

                <a href={loginHref} className="btn btn-discord mt-6 w-full">
                  <DiscordIcon className="text-lg" />
                  Continue with Discord
                  <ArrowRight size={16} aria-hidden="true" />
                </a>

                {showDevSetupHint ? (
                  <div className="mt-4 rounded-xl border border-dashed border-[rgba(79,195,247,0.25)] bg-[rgba(8,8,25,0.6)] p-3.5 text-left">
                    <p className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.12em] text-[#4fc3f7]">
                      Local setup · missing env
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#91a0bd]">
                      Add these to <code className="font-mono text-[#bfeaff]">.env.local</code> to
                      enable the real Discord flow:{" "}
                      <span className="font-mono text-[0.72rem] text-[#ffb0be]">
                        {authState.missing.join(", ")}
                      </span>
                      . See <code className="font-mono text-[#bfeaff]">.env.example</code>.
                    </p>
                  </div>
                ) : null}

                <div className="mt-6 grid gap-2.5 rounded-xl border border-[rgba(79,195,247,0.12)] bg-[rgba(8,8,25,0.5)] p-4">
                  {[
                    "Reads your Discord username, avatar and roles in the SuperClient server",
                    "Never reads your messages, DMs or other servers",
                    "Stored in a secure, signed cookie for up to 7 days",
                  ].map((item) => (
                    <p key={item} className="flex items-start gap-2.5 text-left text-[0.82rem] leading-relaxed text-[#9fadca]">
                      <Check size={15} aria-hidden="true" className="mt-0.5 flex-none text-[#4fc3f7]" />
                      {item}
                    </p>
                  ))}
                </div>

                <div className="mt-6 flex flex-col items-center gap-2 text-center">
                  <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#a9b7d5] transition hover:text-white">
                    <ArrowLeft size={15} aria-hidden="true" />
                    Back to superclient.org
                  </Link>
                  <p className="font-mono text-[0.64rem] uppercase tracking-[0.12em] text-[#6d7b99]">
                    <ServerOff size={12} aria-hidden="true" className="mr-1.5 inline" />
                    Game client · Not a server host
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        <p className="mx-auto mt-6 max-w-md text-center text-xs leading-relaxed text-[#6f7d9b]">
          Trouble signing in? Make sure you&apos;ve joined the{" "}
          <a href={site.discord} target="_blank" rel="noreferrer" className="text-[#4fc3f7] underline decoration-[rgba(79,195,247,0.35)] underline-offset-2 hover:text-white">
            SuperClient Discord
          </a>{" "}
          and that your admin role has been assigned.
        </p>
      </div>
    </section>
  );
}

function SignedInPanel({
  session,
  next,
  roleLabel,
}: {
  session: NonNullable<Awaited<ReturnType<typeof getSession>>>;
  next: string;
  roleLabel: string;
}) {
  const destination = next.startsWith("/admin") ? next : "/admin";

  return (
    <div className="mt-6">
      <div className="rounded-2xl border border-[rgba(79,195,247,0.16)] bg-[rgba(8,8,25,0.62)] p-4">
        <div className="flex items-center gap-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={discordAvatarUrl(session, 128)}
            alt={`${displayName(session)}'s Discord avatar`}
            width={56}
            height={56}
            className="h-14 w-14 flex-none rounded-full border-2 border-[rgba(79,195,247,0.4)] bg-[#0d0d2e] object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0 text-left">
            <p className="truncate font-display text-lg font-semibold leading-tight text-white">
              {displayName(session)}
            </p>
            <p className="truncate font-mono text-xs text-[#8fa0c2]">@{session.username}</p>
            <p className="mt-1.5">
              {session.isAdmin ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(43,213,118,0.3)] bg-[rgba(43,213,118,0.1)] px-2 py-0.5 text-[0.68rem] font-semibold text-[#7ce8ad]">
                  <ShieldCheck size={12} aria-hidden="true" />
                  {roleLabel}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(255,23,68,0.3)] bg-[rgba(255,23,68,0.09)] px-2 py-0.5 text-[0.68rem] font-semibold text-[#ff9caf]">
                  <ShieldAlert size={12} aria-hidden="true" />
                  No admin role
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {session.isAdmin ? (
        <>
          <p className="mt-5 text-center text-sm leading-relaxed text-[#9fadca]">
            You&apos;re signed in and your Discord role matches. The admin panel is ready.
          </p>
          <Link href={destination} className="btn btn-primary mt-4 w-full">
            <LayoutDashboard size={17} aria-hidden="true" />
            Open the admin panel
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </>
      ) : (
        <>
          <div className="mt-5 rounded-xl border border-[rgba(255,23,68,0.28)] bg-[rgba(255,23,68,0.08)] p-3.5 text-left">
            <p className="text-sm font-semibold text-[#ffc2cc]">You&apos;re signed in, but not as an admin</p>
            <p className="mt-1.5 text-[0.83rem] leading-relaxed text-[#d9a2ad]">
              This Discord account doesn&apos;t hold the <strong className="font-semibold text-white">{roleLabel}</strong>{" "}
              role in the SuperClient server{session.inGuild ? "" : ", or it isn't a member of that server"}.
              Ask a server admin to assign the role, then sign in again.
            </p>
          </div>
          <a
            href={`/api/auth/login?next=${encodeURIComponent(next)}`}
            className="btn btn-discord mt-4 w-full"
          >
            <DiscordIcon className="text-lg" />
            Try another Discord account
          </a>
        </>
      )}

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Link href="/" className="btn btn-ghost w-full">
          <ArrowLeft size={15} aria-hidden="true" />
          Back home
        </Link>
        <form action="/api/auth/logout" method="post">
          <button type="submit" className="btn btn-danger w-full">
            <LogOut size={15} aria-hidden="true" />
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
