import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AboutSection } from "@/components/portfolio/AboutSection";
import { PageShell } from "@/components/portfolio/PageShell";
import { getPortfolioData } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "About — Umang Sharma",
  description:
    "Engineering philosophy, current roles, and production practice of Umang Sharma.",
};

export const instant = false;

const PRINCIPLES = [
  {
    code: "01",
    title: "Systems First",
    body: "Every build starts with explicit boundaries, failure modes, and data flow before a single component or workflow is wired.",
  },
  {
    code: "02",
    title: "Execution With Rigor",
    body: "Fast iteration paired with architecture review, strict schema validation, and verification so output stays production-grade.",
  },
  {
    code: "03",
    title: "Security By Default",
    body: "Least-privilege database roles, cryptographic webhook verification, strict CSP, and fail-closed guards enforced from day one.",
  },
  {
    code: "04",
    title: "Direct Ownership",
    body: "Clear communication and end-to-end accountability from discovery and schema design through deployment and monitoring.",
  },
] as const;

export default async function AboutPage() {
  const hdrs = await headers();
  void hdrs.get("x-nonce");
  const data = await getPortfolioData();
  const stackMatrix = Array.from(
    new Set(data.projects.flatMap((p) => p.stackTags)),
  ).sort();

  return (
    <PageShell settings={data.settings}>
      {/* Two-Column Editorial Introduction */}
      <section className="border-b border-[var(--border)] bg-[var(--bg)] px-4 pt-12 pb-14 sm:px-6 md:px-10 lg:px-12 lg:pt-24 lg:pb-20">
        <div className="mx-auto grid max-w-360 grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
          <div className="space-y-4 lg:col-span-7">
            <p className="editorial-index text-[var(--muted)]">
              ■ {data.settings.location}
            </p>
            <h1 className="display-heading font-bold uppercase text-[var(--fg)]">
              About Umang Sharma
            </h1>
          </div>
          <div className="space-y-4 border-t border-[var(--border)] pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <p className="editorial-index text-[var(--muted)]">
              CURRENT PRACTICE
            </p>
            <p className="text-[15px] leading-[1.65] text-[var(--fg-soft)] md:text-base">
              {data.settings.roleLine}. {data.settings.heroSubtitle}.
            </p>
          </div>
        </div>
      </section>

      <div className="border-b border-[var(--border)] bg-[var(--bg)]">
        <AboutSection settings={data.settings} />
      </div>

      {/* Operating Principles Ledger */}
      <section className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-16 sm:px-6 sm:py-20 md:px-10 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-360">
          <div className="mb-10 border-b border-[var(--border)] pb-5">
            <p className="editorial-index mb-3 text-[var(--muted)]">
              ■ OPERATING PRINCIPLES
            </p>
            <h2 className="display-heading font-bold uppercase text-[var(--fg)]">
              Architecture &amp; Execution
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-px border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 lg:grid-cols-4">
            {PRINCIPLES.map((p) => (
              <div
                key={p.code}
                className="flex flex-col justify-between gap-6 bg-[var(--bg)] p-7 transition-colors duration-150 hover:bg-[var(--surface)]"
              >
                <p className="editorial-index text-[var(--muted)]">{p.code}</p>
                <div className="space-y-2.5">
                  <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-[var(--fg)]">
                    {p.title}
                  </h3>
                  <p className="text-sm leading-[1.6] text-[var(--muted)]">
                    {p.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stack Matrix derived strictly from project records */}
      <section className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-16 sm:px-6 sm:py-20 md:px-10 lg:px-12">
        <div className="mx-auto max-w-360">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="editorial-index mb-3 text-[var(--muted)]">
                ■ STACK MATRIX
              </p>
              <h2 className="font-display text-3xl font-bold tracking-[-0.04em] text-[var(--fg)] sm:text-5xl">
                Tools in Production
              </h2>
            </div>
            <span className="font-mono-label text-[11px] text-[var(--muted)]">
              {stackMatrix.length} Recorded Technologies
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {stackMatrix.map((tech) => (
              <span
                key={tech}
                className="rounded-xs border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[var(--fg-cream)]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-14 sm:px-6 sm:py-16 md:px-10 lg:px-12">
        <div className="mx-auto flex max-w-360 flex-wrap items-center justify-between gap-6">
          <p className="font-display text-3xl font-bold tracking-[-0.04em] text-[var(--fg)] sm:text-4xl">
            Explore Production Builds
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/work"
              className="inline-flex items-center gap-2 rounded-xs border border-[var(--border-strong)] px-6 py-3 font-display text-xs font-medium uppercase tracking-[0.03em] text-[var(--fg-cream)] transition-colors duration-150 hover:border-[var(--fg)] hover:text-[var(--fg)]"
            >
              View Work
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-6 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)] transition-colors duration-150 hover:bg-transparent hover:text-[var(--fg)]"
            >
              Start a Project
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
