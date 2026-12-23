import { NextResponse } from "next/server";
import { publicSiteConfig } from "@/lib/config-schema";
import { getSiteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

/** Public runtime config for the website and the Minecraft client. Webhook URLs are never included. */
export async function GET() {
  const config = await getSiteConfig();
  return NextResponse.json(publicSiteConfig(config), {
    headers: { "Cache-Control": "no-store" },
  });
}
