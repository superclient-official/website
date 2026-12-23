import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/space-grotesk";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSession } from "@/lib/auth";
import { site } from "@/lib/content";
import { getSiteConfig } from "@/lib/site-config";

function siteDescription(moduleCount: number): string {
  return `SuperClient is a fast, free Minecraft game client with ${moduleCount} toggleable modules, a clean in-game overlay and Discord presence. A Roblox client is in development.`;
}

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSiteConfig();
  const description = siteDescription(config.moduleCount);

  return {
  metadataBase: new URL(site.url),
  title: {
    default: site.title,
    template: "%s | SuperClient",
  },
  description,
  applicationName: site.name,
  keywords: [
    "SuperClient",
    "Minecraft client",
    "Roblox client (in development)",
    "Fabric client",
    "Minecraft 1.21.11",
    "game client",
    "SuperClient Discord",
  ],
  authors: [{ name: "SuperClient", url: site.url }],
  creator: "SuperClient",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: site.url,
    siteName: site.name,
    title: site.title,
    description,
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "SuperClient — Minecraft game client.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: site.title,
    description,
    images: ["/opengraph-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050510",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [session, config] = await Promise.all([getSession(), getSiteConfig()]);

  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <SiteHeader session={session} />
        <main id="main-content" className="min-h-screen">
          {children}
        </main>
        <SiteFooter moduleCount={config.moduleCount} />
      </body>
    </html>
  );
}
