import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardPanel } from "@/components/dashboard-panel";
import { listLinks } from "@/lib/account-links";
import { getSession } from "@/lib/auth";
import { listConnections } from "@/lib/connections";
import { buildDashboardHistory } from "@/lib/dashboard-schema";
import { loadSiteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your SuperClient dashboard: linked Minecraft accounts, server history and keys.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login?next=/dashboard");
  }

  const [loaded, linkList, connectionList] = await Promise.all([
    loadSiteConfig(),
    listLinks(session.id),
    listConnections(),
  ]);

  const history = buildDashboardHistory({
    session,
    config: loaded.config,
    links: linkList.links,
    connections: connectionList.connections,
  });

  return (
    <DashboardPanel
      session={session}
      links={linkList.links}
      linksStorage={linkList.storage}
      linksError={linkList.error}
      history={history}
      connectionsStorage={connectionList.storage}
      connectionsError={connectionList.error}
    />
  );
}
