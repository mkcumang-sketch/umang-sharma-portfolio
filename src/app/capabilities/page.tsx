import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CapabilitiesChapters } from "@/components/portfolio/CapabilitiesChapters";
import { PageShell } from "@/components/portfolio/PageShell";
import { AUTOMATION_STATS } from "@/data/automations";
import { getPortfolioData } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "Capabilities — Umang Sharma",
  description:
    "Six engineering disciplines backed by production projects and workflow automation systems.",
};

export const instant = false;

export default async function CapabilitiesPage() {
  const hdrs = await headers();
  void hdrs.get("x-nonce");
  const data = await getPortfolioData();

  return (
    <PageShell settings={data.settings}>
      <section className="border-b border-white/[0.12] bg-[#050505] px-4 pt-14 pb-16 sm:px-6 lg:px-10 lg:pt-24">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="space-y-4 lg:col-span-7">
            <p className="editorial-index text-[#F5F0E6]/65">
              ■ DISCIPLINES / SYSTEMS
            </p>
            <h1 className="display-heading font-bold uppercase text-[#FFFFFF]">
              Capabilities
            </h1>
          </div>
          <div className="space-y-3 border-t border-white/[0.12] pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <p className="text-[15px] leading-[1.6] text-[#F5F0E6]/75">
              Engineering disciplines anchored in shipped code, workflow architecture, and live deployments.
            </p>
            <Link
              href="/automations"
              className="inline-flex items-center gap-1.5 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[#FFFFFF] underline underline-offset-4 hover:text-[#F5F0E6]"
            >
              {AUTOMATION_STATS.uniqueWorkflows} Canonical Systems ({AUTOMATION_STATS.totalWorkflows} Indexed)
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <CapabilitiesChapters
        capabilities={data.capabilities}
        projects={data.projects}
      />

      <section className="border-b border-white/[0.12] bg-[#050505] px-4 py-16 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-6">
          <p className="font-display text-3xl font-bold tracking-[-0.04em] text-[#FFFFFF] sm:text-4xl">
            Ready to scope a build?
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-6 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[#050505] transition-colors duration-150 hover:bg-transparent hover:text-[#FFFFFF]"
          >
            Start a Project
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
