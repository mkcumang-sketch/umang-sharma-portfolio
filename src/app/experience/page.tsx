import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { StackDeck, StackLayer } from "@/components/StackDeck";
import { ExperienceTimeline } from "@/components/portfolio/ExperienceTimeline";
import { PageShell } from "@/components/portfolio/PageShell";
import { AUTOMATION_STATS } from "@/data/automations";
import { getPortfolioData } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "Experience — Umang Sharma",
  description: "Roles, organisations, collaborations, and education timeline.",
};

export const instant = false;

export default async function ExperiencePage() {
  const hdrs = await headers();
  void hdrs.get("x-nonce");
  const data = await getPortfolioData();

  return (
    <PageShell settings={data.settings}>
      <StackDeck>
      <StackLayer first zClass="z-10" bgClass="bg-transparent" centerContent>
        <div className="px-5 pt-16 pb-16 sm:px-8 lg:px-12 lg:pt-24">
          <div className="mx-auto max-w-[1440px]">
            <p className="editorial-index mb-3 text-[#E11D48]">
              ■ TRACK RECORD
            </p>
            <h1 className="font-display text-5xl font-bold uppercase text-[#F5F5F5] sm:text-7xl lg:text-8xl">
              EXPERIENCE
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-[1.65] tracking-[0.01em] text-[#A1A1AA] md:text-base">
              Founder roles, DevOps execution, and technical builds.
            </p>
          </div>
        </div>
      </StackLayer>

      <StackLayer zClass="z-20" bgClass="bg-[#050508]">
        <div className="border-b border-[rgba(255,255,255,0.12)] bg-[#080B14]/70 px-5 py-5 sm:px-8 lg:px-12">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
            <p className="editorial-index text-[10px] text-[#A1A1AA]">
              ■ TRUV AUTOMATION INDEX: {AUTOMATION_STATS.totalWorkflows.toLocaleString()} SYSTEMS · {AUTOMATION_STATS.totalNodes.toLocaleString()} NODES · {AUTOMATION_STATS.categoriesCount} CATEGORIES
            </p>
            <Link
              href="/automations"
              className="inline-flex items-center gap-1.5 editorial-index text-[10px] text-[#E11D48] transition-colors hover:text-white"
            >
              EXPLORE AUTOMATIONS
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <ExperienceTimeline
          experiences={data.experiences}
          education={data.education}
        />
      </StackLayer>
      </StackDeck>
    </PageShell>
  );
}
