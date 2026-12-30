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
      <section className="border-b border-white/[0.12] bg-[#050505] px-4 pt-14 pb-16 sm:px-6 lg:px-10 lg:pt-24">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="space-y-4 lg:col-span-7">
            <p className="editorial-index text-[#F5F0E6]/65">
              ■ TRACK RECORD
            </p>
            <h1 className="display-heading font-bold uppercase text-[#FFFFFF]">
              Experience
            </h1>
          </div>
          <div className="space-y-3 border-t border-white/[0.12] pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <p className="text-[15px] leading-[1.6] text-[#F5F0E6]/75">
              Founder roles, DevOps execution, and technical collaborations.
            </p>
            <Link
              href="/automations"
              className="inline-flex items-center gap-1.5 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[#FFFFFF] underline underline-offset-4 hover:text-[#F5F0E6]"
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
