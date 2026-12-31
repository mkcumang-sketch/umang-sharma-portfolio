import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ExperienceTimeline } from "@/components/portfolio/ExperienceTimeline";
import { PageShell } from "@/components/portfolio/PageShell";
import { AUTOMATION_STATS } from "@/data/automations";
import { getPortfolioData } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "Experience — Umang Sharma",
  description: "Roles, organisations, and technical collaborations timeline.",
};

export const instant = false;

export default async function ExperiencePage() {
  const hdrs = await headers();
  void hdrs.get("x-nonce");
  const data = await getPortfolioData();

  return (
    <PageShell settings={data.settings}>
      <section className="border-b border-[var(--border)] bg-[var(--bg)] px-4 pt-12 pb-14 sm:px-6 md:px-10 lg:px-12 lg:pt-24">
        <div className="mx-auto grid max-w-360 grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="space-y-4 lg:col-span-7">
            <p className="editorial-index text-[var(--muted)]">
              ■ TRACK RECORD
            </p>
            <h1 className="display-heading font-bold uppercase text-[var(--fg)]">
              Experience
            </h1>
          </div>
          <div className="space-y-3 border-t border-[var(--border)] pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <p className="text-[15px] leading-[1.6] text-[var(--muted)]">
              Founder roles, DevOps execution, and technical collaborations.
            </p>
            <Link
              href="/automations"
              className="inline-flex items-center gap-1.5 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-cream)]"
            >
              {AUTOMATION_STATS.uniqueWorkflows} Canonical Workflows · {AUTOMATION_STATS.uniqueNodes.toLocaleString()} Nodes
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <ExperienceTimeline experiences={data.experiences} />
    </PageShell>
  );
}
