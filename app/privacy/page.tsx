import type { Metadata } from "next";
import { site } from "@/lib/content";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How SuperClient handles your information when you visit superclient.org and sign in with Discord.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-[rgba(79,195,247,0.09)] pb-12 pt-[calc(var(--header-height)+3.25rem)] md:pt-[calc(var(--header-height)+4.5rem)]">
        <div aria-hidden="true" className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
        <div className="container-x relative">
          <div className="max-w-3xl">
            <p className="eyebrow">Legal</p>
            <h1 className="mt-4 font-display text-[clamp(2.4rem,5vw,3.8rem)] font-bold leading-[1.03] tracking-[-0.04em] text-white">
              Privacy <span className="text-gradient">Policy</span>
            </h1>
            <p className="mt-4 text-sm text-[#8f9dba]">Last updated: 23 December 2026</p>
          </div>
        </div>
      </section>

      <section className="pb-24 pt-10 md:pb-28 md:pt-12">
        <div className="container-x">
          <div className="prose-sc max-w-3xl">
            <p>
              This policy explains what information is handled when you visit{" "}
              <strong>superclient.org</strong> (the &ldquo;site&rdquo;) and when you choose to sign in
              with Discord. SuperClient is a game client for Minecraft (with a Roblox client in
              development), and this site does not process game accounts, payments or in-game data.
            </p>

            <h2>Information we handle</h2>
            <h3>If you only browse the site</h3>
            <p>
              You can read every public page without signing in. Like most websites, our hosting
              provider may record standard technical request logs (such as IP address, browser type,
              requested URL and timestamp) to deliver and secure the site. We do not use advertising
              trackers or third-party analytics cookies on this site.
            </p>

            <h3>If you sign in with Discord</h3>
            <p>
              Signing in is optional and is only intended for authorized team members. When you
              authorize Discord, we receive:
            </p>
            <ul>
              <li>Your Discord user ID, username, display name and avatar;</li>
              <li>
                Your roles in the single SuperClient Discord server used to check access (using the{" "}
                <code>guilds.members.read</code> scope);
              </li>
              <li>An OAuth access token, which is used once during sign-in and is not stored in your session.</li>
            </ul>
            <p>
              We do <strong>not</strong> request or read your Discord messages, direct messages, email
              address, connections, or your membership in other servers. We do not receive your
              password.
            </p>

            <h2>How we use it</h2>
            <ul>
              <li>To show your avatar, display name and username in the site header and account menu;</li>
              <li>To check whether your Discord account holds one of the roles required for restricted parts of the site;</li>
              <li>To keep you signed in and protect the sign-in flow against forgery and CSRF.</li>
            </ul>
            <p>
              We do not sell your information, and we do not use it for advertising. Discord&apos;s own
              handling of your data is governed by Discord&apos;s privacy policy.
            </p>

            <h2>Cookies</h2>
            <p>SuperClient sets only the cookies needed to make login work:</p>
            <ul>
              <li>
                <code>sc_session</code> — an HTTP-only, signed session cookie containing your Discord
                ID, username, display name, avatar reference and whether you have access to
                restricted parts of the site. It lasts up to 7 days and is removed when you sign out.
              </li>
              <li>
                <code>sc_oauth_state</code> and <code>sc_oauth_next</code> — short-lived HTTP-only
                cookies (up to 10 minutes) used to verify the Discord sign-in request and remember
                where to send you afterwards.
              </li>
            </ul>
            <p>
              In production these cookies are marked <code>Secure</code> and <code>SameSite=Lax</code>.
              The session cookie is signed with HMAC-SHA256 so it cannot be modified without
              detection. It is not encrypted: it contains your own Discord profile details and an
              access flag, but no secrets or access tokens.
            </p>

            <h2>Sharing and processors</h2>
            <p>
              We share information only with the service providers needed to run the site: Discord
              (for OAuth sign-in and profile/role lookup) and our website hosting provider. We may
              disclose information if required by law or to protect the site and its users. We do not
              sell personal information.
            </p>

            <h2>Retention</h2>
            <p>
              Your session cookie remains in your browser until you sign out or it expires after 7
              days. Because session data is stored in the signed cookie rather than a database, we do
              not maintain a separate server-side profile of you. Technical server logs, if any, are
              kept only as long as needed for security and operations.
            </p>

            <h2>Your choices</h2>
            <ul>
              <li>
                <strong>Sign out</strong> from the account menu at any time to clear your session cookie.
              </li>
              <li>
                <strong>Clear cookies</strong> in your browser to remove the session and any other site data.
              </li>
              <li>
                <strong>Revoke access</strong> in Discord under Settings → Authorized Apps → SuperClient.
              </li>
              <li>
                To ask a question about this policy, reach us in the{" "}
                <a href={site.discord} target="_blank" rel="noreferrer">
                  SuperClient Discord
                </a>
                .
              </li>
            </ul>

            <h2>Security</h2>
            <p>
              We use HTTPS in production, HTTP-only signed cookies, OAuth state validation and
              server-side role checks. No method of transmission or storage is completely secure, so
              we cannot guarantee absolute security.
            </p>

            <h2>Children</h2>
            <p>
              The site is not directed to children under 13 (or the minimum age required to use
              Discord in your country). We do not knowingly collect information from children.
            </p>

            <h2>Changes</h2>
            <p>
              We may update this policy as the site changes. The &ldquo;last updated&rdquo; date at the
              top will reflect the latest revision. Material changes will be announced in Discord
              where practical.
            </p>

            <p className="mt-8 text-sm text-[#7f8dab]">
              SuperClient is not affiliated with Discord Inc., Mojang Studios, Microsoft or Roblox
              Corporation. See our <a href="/terms">Terms of Service</a>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
