import type { Metadata } from "next";
import { site } from "@/lib/content";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that apply when you use the SuperClient website, admin area and community links.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-[rgba(79,195,247,0.09)] pb-12 pt-[calc(var(--header-height)+3.25rem)] md:pt-[calc(var(--header-height)+4.5rem)]">
        <div aria-hidden="true" className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
        <div className="container-x relative">
          <div className="max-w-3xl">
            <p className="eyebrow">Legal</p>
            <h1 className="mt-4 font-display text-[clamp(2.4rem,5vw,3.8rem)] font-bold leading-[1.03] tracking-[-0.04em] text-white">
              Terms of <span className="text-gradient">Service</span>
            </h1>
            <p className="mt-4 text-sm text-[#8f9dba]">Last updated: 23 December 2026</p>
          </div>
        </div>
      </section>

      <section className="pb-24 pt-10 md:pb-28 md:pt-12">
        <div className="container-x">
          <div className="prose-sc max-w-3xl">
            <p>
              These terms apply when you use <strong>superclient.org</strong> (the &ldquo;site&rdquo;),
              including the admin area and any links to our Discord and GitHub. By using the site, you
              agree to these terms. If you do not agree, please do not use the site.
            </p>

            <h2>What SuperClient is</h2>
            <p>
              SuperClient is a game client for Minecraft and Roblox. The site exists to tell you about
              the client, provide documentation and give authorized team members access to an admin
              area.
            </p>
            <div className="callout callout-red">
              <strong>SuperClient is not a server host.</strong> We do not sell, rent, operate or
              manage Minecraft or Roblox servers, server hardware, server panels or world hosting.
              Nothing on this site is an offer of hosting services.
            </div>

            <h2>Accounts and admin access</h2>
            <ul>
              <li>
                You may browse the site without an account. Signing in uses Discord OAuth and is
                intended for team members.
              </li>
              <li>
                Admin access is granted at sign-in when your Discord account is a member of the
                configured SuperClient server and holds one of the configured admin roles.
              </li>
              <li>
                You are responsible for your Discord account and for keeping your access secure. Do
                not share admin access or attempt to bypass the role check.
              </li>
              <li>
                We may change, limit, suspend or revoke access to the admin area at any time, for any
                reason, including if a role is removed or these terms are breached.
              </li>
            </ul>

            <h2>Acceptable use</h2>
            <p>When using the site, you agree not to:</p>
            <ul>
              <li>Probe, scan, disrupt or overload the site or its authentication flow;</li>
              <li>Attempt to access the admin area without the required Discord role, or use another person&apos;s session;</li>
              <li>Upload or transmit malicious code, spam or unlawful content through any site feature;</li>
              <li>Misrepresent your affiliation with SuperClient or use the site for fraudulent purposes;</li>
              <li>Violate any law or the rights of others.</li>
            </ul>

            <h2>Third-party games, platforms and links</h2>
            <p>
              SuperClient is not affiliated with, endorsed by or sponsored by Mojang Studios,
              Microsoft, Roblox Corporation or Discord Inc. Minecraft, Roblox and Discord are the
              property of their respective owners and are governed by their own terms. You are
              responsible for complying with the rules of any game, server or platform you use.
              Using third-party game modifications may violate those rules and is done at your own
              risk.
            </p>
            <p>
              Our site links to Discord and GitHub. We do not control those services and are not
              responsible for their content, availability or practices.
            </p>

            <h2>No hosting; availability</h2>
            <p>
              We do not provide server hosting of any kind. The site is provided on an
              &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis. We may modify, suspend or
              discontinue any part of the site at any time without notice. We do not guarantee that
              the site will be uninterrupted, error-free or free of harmful components.
            </p>

            <h2>Intellectual property</h2>
            <p>
              The SuperClient name, logo, site design and documentation are owned by SuperClient or
              its licensors and may not be copied or used without permission, except as necessary to
              view the site normally or as allowed by the license of any linked repository.
            </p>

            <h2>Disclaimer and limitation of liability</h2>
            <p>
              To the fullest extent permitted by law, SuperClient and its team are not liable for any
              indirect, incidental, special, consequential or punitive damages, or for any loss of
              data, profits, game accounts or access, arising from your use of the site or reliance
              on its content. Nothing in these terms limits liability that cannot be limited by
              applicable law.
            </p>

            <h2>Changes to these terms</h2>
            <p>
              We may update these terms from time to time. The &ldquo;last updated&rdquo; date at the
              top reflects the latest version. Continuing to use the site after changes take effect
              means you accept the updated terms.
            </p>

            <h2>Contact</h2>
            <p>
              Questions about these terms can be sent to us in the{" "}
              <a href={site.discord} target="_blank" rel="noreferrer">
                SuperClient Discord
              </a>
              . See also our <a href="/privacy">Privacy Policy</a>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
