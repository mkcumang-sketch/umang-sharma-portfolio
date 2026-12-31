import type { Metadata } from "next";
import { headers } from "next/headers";
import { AutomationsCatalog } from "@/components/AutomationsCatalog";
import { Footer } from "@/components/Footer";
import {
  AUTOMATION_CATEGORIES,
  AUTOMATION_STATS,
  AUTOMATION_TRIGGERS,
  AUTOMATIONS,
} from "@/data/automations";
import { getPortfolioData } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "Automations — Umang Sharma",
  description:
    "Audited index of 448 canonical (736 total) automation systems and engineered workflows by Umang Sharma / TRUV Tech & Consultancy.",
};

export const instant = false;

export default async function AutomationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const hdrs = await headers();
  void hdrs.get("x-nonce");
  const [data, resolvedParams] = await Promise.all([
    getPortfolioData(),
    searchParams,
  ]);

  const rawApp = resolvedParams.app;
  const rawQuery = resolvedParams.q;
  const rawSuggest = resolvedParams.suggest;

  const initialAppSlug = typeof rawApp === "string" ? rawApp : "";
  const initialQuery = typeof rawQuery === "string" ? rawQuery : "";
  const initialSuggest = rawSuggest === "1";

  return (
    <div className="relative bg-[var(--bg)] text-[var(--fg)]">
      <AutomationsCatalog
        items={AUTOMATIONS}
        categories={AUTOMATION_CATEGORIES}
        triggers={AUTOMATION_TRIGGERS}
        stats={AUTOMATION_STATS}
        initialAppSlug={initialAppSlug}
        initialQuery={initialQuery}
        initialSuggest={initialSuggest}
        contactEmail={data.settings.contactEmail}
        location={data.settings.location}
        socialLinks={data.settings.socialLinks}
      />
      <Footer settings={data.settings} />
    </div>
  );
}
