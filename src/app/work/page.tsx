import type { Metadata } from "next";
import { headers } from "next/headers";
import { StackDeck, StackLayer } from "@/components/StackDeck";
import { PageShell } from "@/components/portfolio/PageShell";
import { WorkGridClient } from "@/components/portfolio/WorkGridClient";
import { getPortfolioData } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "Work — Umang Sharma",
  description:
    "Selected production systems, n8n automations, Shopify engineering, and full-stack platforms by Umang Sharma.",
};

export const instant = false;

export default async function WorkPage() {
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
                ■ ARCHIVE / {String(data.projects.length).padStart(2, "0")} BUILDS
              </p>
              <h1 className="font-display text-5xl font-bold uppercase text-[#F5F5F5] sm:text-7xl lg:text-8xl">
                SELECTED WORK
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-[1.65] tracking-[0.01em] text-[#A1A1AA] md:text-base">
                Systems, automation pipelines, and custom web builds.
              </p>
            </div>
          </div>
        </StackLayer>
        <StackLayer zClass="z-20" bgClass="bg-[#050508]">
          <WorkGridClient projects={data.projects} />
        </StackLayer>
      </StackDeck>
    </PageShell>
  );
}
