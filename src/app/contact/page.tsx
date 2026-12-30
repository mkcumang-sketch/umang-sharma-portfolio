import type { Metadata } from "next";
import { headers } from "next/headers";
import { StackDeck, StackLayer } from "@/components/StackDeck";
import { ContactSection } from "@/components/portfolio/ContactSection";
import { PageShell } from "@/components/portfolio/PageShell";
import { getPortfolioData } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "Start a Project — Umang Sharma",
  description:
    "Send a project inquiry for AI automation, Shopify engineering, full-stack systems, or DevOps.",
};

export const instant = false;

export default async function ContactPage() {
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
                ■ DIRECT INQUIRY
              </p>
              <h1 className="font-display text-5xl font-bold uppercase text-[#F5F5F5] sm:text-7xl lg:text-8xl">
                START A PROJECT
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-[1.65] tracking-[0.01em] text-[#A1A1AA] md:text-base">
                Scope your next system, storefront, or automation build.
              </p>
            </div>
          </div>
        </StackLayer>
        <StackLayer zClass="z-20" bgClass="bg-[#050508]">
          <ContactSection
            location={data.settings.location}
            contactMedia={data.settings.contactMedia}
            contactVideoUrl={data.settings.contactVideoUrl}
            showBackgroundVideo
            availabilityText={data.settings.availabilityText}
            availabilityActive={data.settings.availabilityActive}
          />
        </StackLayer>
      </StackDeck>
    </PageShell>
  );
}
