import { headers } from "next/headers";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  AUTOMATION_CATEGORIES,
  AUTOMATION_STATS,
  AUTOMATIONS,
} from "@/data/automations";
import { getPortfolioData } from "@/lib/portfolio-data";
import { StackDeck, StackLayer } from "@/components/StackDeck";
import { AboutSection } from "@/components/portfolio/AboutSection";
import { CapabilitiesSection } from "@/components/portfolio/CapabilitiesSection";
import { ContactSection } from "@/components/portfolio/ContactSection";
import { CustomCursor } from "@/components/portfolio/CustomCursor";
import { ExperienceSection } from "@/components/portfolio/ExperienceSection";
import { ExploreByAppSection } from "@/components/portfolio/ExploreByAppSection";
import { Footer } from "@/components/Footer";
import { HeroSection } from "@/components/portfolio/HeroSection";
import { ImpactCounters } from "@/components/portfolio/ImpactCounters";
import { MotionProvider } from "@/components/portfolio/MotionProvider";
import { Navbar } from "@/components/portfolio/Navbar";
import { Preloader } from "@/components/portfolio/Preloader";
import { ShowcaseSlab3D } from "@/components/portfolio/ShowcaseSlab3D";
import { StatementFlip } from "@/components/portfolio/StatementFlip";
import { WorkSection } from "@/components/portfolio/WorkSection";

// Nonce-based CSP requires per-request dynamic rendering rather than static prerendering.
export const instant = false;

export default async function HomePage() {
  const requestHeaders = await headers();
  void requestHeaders.get("x-nonce");

  const data = await getPortfolioData();
  const uniqueTags = new Set(
    data.projects.flatMap((p) => p.stackTags.map((t) => t.toLowerCase())),
  );
  const featuredLead = data.projects.find((p) => p.featured) ?? data.projects.at(0);

  return (
    <MotionProvider>
      <Preloader />
      <CustomCursor />
      <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--fg)]">
        <Navbar />
        <main className="relative overflow-x-clip">
          <StackDeck>
            {/* Layer 1 (z-10): Pinned Hero marquee + cutout */}
            <HeroSection settings={data.settings} />

            {/* Layer 2 (z-20): About slides up over Hero */}
            <StackLayer zClass="z-20" bgClass="bg-[var(--bg)]">
              <AboutSection settings={data.settings} />
            </StackLayer>

            {/* Layer 3 (z-30): Selected Work slides up over About */}
            <StackLayer zClass="z-30" bgClass="bg-[var(--bg)]">
              <WorkSection projects={data.projects} />
              <ShowcaseSlab3D
                eyebrow="3D ARCHITECTURAL SHOWCASE"
                title={featuredLead?.title ?? "PRODUCTION SYSTEMS"}
                description={
                  featuredLead?.summary ??
                  "Explicit architecture, zero-trust automation pipelines, and custom full-stack software built for real operations."
                }
                href={
                  featuredLead
                    ? `/work/${encodeURIComponent(featuredLead.slug)}`
                    : "/work"
                }
                ctaLabel="EXPLORE CASE STUDY"
                imageUrl={featuredLead?.coverMediaUrl}
                imageAlt={featuredLead?.coverMediaAlt}
              />
            </StackLayer>

            {/* Layer 4 (z-40): Explore by App & Category + Capabilities & 736 Automations Preview */}
            <StackLayer zClass="z-40" bgClass="bg-[var(--bg)]">
              <ExploreByAppSection
                items={AUTOMATIONS}
                categories={AUTOMATION_CATEGORIES}
              />
              <CapabilitiesSection capabilities={data.capabilities} />
              <ImpactCounters
                metrics={[
                  {
                    label: "RECORDED BUILDS",
                    value: data.projects.length,
                    detail:
                      "Production systems, commerce storefronts, and automation suites documented in the archive.",
                  },
                  {
                    label: "AUTOMATION SYSTEMS",
                    value: AUTOMATION_STATS.totalWorkflows,
                    detail: `Indexed across ${AUTOMATION_STATS.categoriesCount} categories in the read-only catalog.`,
                  },
                  {
                    label: "ENGINEERED NODES",
                    value: AUTOMATION_STATS.totalNodes,
                    detail: `Spanning ${AUTOMATION_STATS.triggersCount} trigger types across all automation systems.`,
                  },
                  {
                    label: "STACK TECHNOLOGIES",
                    value: uniqueTags.size,
                    detail:
                      "Distinct languages, frameworks, infrastructure tools, and platforms across projects.",
                  },
                ]}
              />
              <div className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-6 sm:px-6 lg:px-10">
                <div className="mx-auto flex max-w-360 flex-wrap items-center justify-between gap-4">
                  <p className="editorial-index text-[11px] text-[var(--muted)]">
                    ■ {AUTOMATION_STATS.totalWorkflows.toLocaleString()} AUTOMATION
                    SYSTEMS · {AUTOMATION_STATS.totalNodes.toLocaleString()} NODES
                    · {AUTOMATION_STATS.categoriesCount} INTEGRATIONS
                  </p>
                  <Link
                    href="/automations"
                    data-cursor="link"
                    className="inline-flex items-center gap-2 rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)] transition-colors duration-150 hover:bg-transparent hover:text-[var(--fg)]"
                  >
                    Explore Automations Index
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </StackLayer>

            {/* Layer 5 (z-50): Experience Highlight + Statement Flip + Contact */}
            <StackLayer zClass="z-50" bgClass="bg-[var(--bg)]">
              <StatementFlip />
              <ExperienceSection experiences={data.experiences} />
              <ContactSection
                location={data.settings.location}
                contactMedia={data.settings.contactMedia}
                contactVideoUrl={data.settings.contactVideoUrl}
                availabilityText={data.settings.availabilityText}
                availabilityActive={data.settings.availabilityActive}
              />
            </StackLayer>

            {/* Layer 6 (z-60): Cinematic Footer final overlapping sheet */}
            <Footer settings={data.settings} />
          </StackDeck>
        </main>
      </div>
    </MotionProvider>
  );
}
