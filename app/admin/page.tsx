import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, LogOut, ShieldAlert } from "lucide-react";
import { AdminPanel } from "@/components/admin-panel";
import { getAuthState, getSession } from "@/lib/auth";
import { listConnections } from "@/lib/connections";
import { loadSiteConfig } from "@/lib/site-config";
import type { Session } from "@/lib/session";
import { discordAvatarUrl, displayName } from "@/lib/user";

export const metadata: Metadata = {
  title: "Admin",
  description: "SuperClient admin panel.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login?next=/admin");
  }

  const authState = getAuthState();

  if (!session.isAdmin) {
    return <AccessDenied session={session} roleLabel={authState.adminRoleLabel} />;
  }

  const [loaded, connections] = await Promise.all([loadSiteConfig(), listConnections()]);

  return (
    <AdminPanel
      session={session}
      roleLabel={authState.adminRoleLabel}
      initialConfig={loaded.config}
      storage={loaded.storage}
      storageError={loaded.error}
      initialConnections={connections.connections}
      connectionsStorage={connections.storage}
      connectionsError={connections.error}
    />
  );
}

function AccessDenied({ session, roleLabel }: { session: Session; roleLabel: string }) {
  return (
    <section className="relative overflow-hidden pb-24 pt-[calc(var(--header-height)+3.5rem)] md:pb-32 md:pt-[calc(var(--header-height)+5.5rem)]">
      <div
        aria-hidden="true"
        className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-36 h-80 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-[rgba(255,23,68,0.16)] blur-[120px]"
      />
      <div className="container-x relative">
        <div className="flex justify-center">
          <div className="auth-card animate-rise">
            <div className="flex flex-col items-center text-center">
              <span className="icon-tile icon-tile-red h-14 w-14 rounded-2xl">
                <ShieldAlert size={26} aria-hidden="true" />
              </span>
              <h1 className="mt-5 font-display text-[clamp(2rem,4.4vw,2.7rem)] font-bold leading-[1.04] text-white">
                This area is for admins.
              </h1>
              <p className="mt-3 max-w-md text-[0.94rem] leading-[1.75] text-[#9aa8c5]">
                You&apos;re signed in, but this Discord account doesn&apos;t hold the required{" "}
                <strong className="font-semibold text-white">{roleLabel}</strong> role in the
                SuperClient Discord server. That role is what unlocks{" "}
                <span className="font-mono text-[0.86em] text-[#bfeaff]">superclient.org/admin</span>.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-[rgba(79,195,247,0.16)] bg-[rgba(8,8,25,0.62)] p-4">
              <div className="flex items-center gap-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={discordAvatarUrl(session, 128)}
                  alt={`${displayName(session)}'s Discord avatar`}
                  width={52}
                  height={52}
                  className="flex-none rounded-full border-2 border-[rgba(255,23,68,0.35)] bg-[#0d0d2e] object-cover"
                  style={{ width: 52, height: 52 }}
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0 text-left">
                  <p className="truncate font-display text-base font-semibold text-white">
                    {displayName(session)}
                  </p>
                  <p className="truncate font-mono text-xs text-[#8fa0c2]">@{session.username}</p>
                  <p className="mt-1 font-mono text-[0.64rem] uppercase tracking-[0.08em] text-[#ff9caf]">
                    {session.inGuild ? "No matching admin role" : "Not detected in the SuperClient server"}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Link href="/" className="btn btn-primary w-full">
                <ArrowLeft size={16} aria-hidden="true" />
                Back to superclient.org
              </Link>
              <form action="/api/auth/logout?next=/login" method="post" className="w-full">
                <button type="submit" className="btn btn-danger w-full">
                  <LogOut size={15} aria-hidden="true" />
                  Sign out
                </button>
              </form>
            </div>

            <p className="mt-5 text-center text-xs leading-relaxed text-[#7d8ba9]">
              Think this is a mistake? Ask a server admin to check your Discord roles, then sign
              out and sign in again so the new role is picked up.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
