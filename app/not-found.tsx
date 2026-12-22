import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <section className="relative overflow-hidden pb-24 pt-[calc(var(--header-height)+4.5rem)] md:pb-32 md:pt-[calc(var(--header-height)+7rem)]">
      <div
        aria-hidden="true"
        className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-40 h-72 w-[34rem] max-w-full -translate-x-1/2 rounded-full bg-[rgba(26,26,255,0.24)] blur-[120px]"
      />
      <div className="container-x relative flex flex-col items-center text-center">
        <Image src="/logo.png" alt="" width={710} height={383} sizes="180px" className="h-auto w-44 drop-shadow-[0_0_28px_rgba(26,26,255,0.65)]" />
        <p className="eyebrow eyebrow-center mt-6">Error 404</p>
        <h1 className="mt-4 font-display text-[clamp(2.4rem,6vw,4.2rem)] font-bold leading-[1.02] tracking-[-0.045em] text-white">
          This chunk didn&apos;t load.
        </h1>
        <p className="mt-4 max-w-md text-[0.98rem] leading-[1.75] text-[#9aa8c5]">
          The page you&apos;re looking for doesn&apos;t exist or has moved. Let&apos;s get you back
          to familiar territory.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to home
          </Link>
          <Link href="/docs" className="btn btn-ghost">
            Read the docs
          </Link>
        </div>
      </div>
    </section>
  );
}
