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
  title: "Automation for Everything — Umang Sharma",
  description:
    "Interactive category-wise showcase of 736 automation systems and 13,167 engineered nodes by Umang Sharma / TRUV Tech & Consultancy.",
};

export const instant = false;

export default async function AutomationsPage() {
  const hdrs = await headers();
  void hdrs.get("x-nonce");
  const data = await getPortfolioData();

  return (
    <div className="relative bg-[#030306]">
      <AutomationsCatalog
        items={AUTOMATIONS}
        categories={AUTOMATION_CATEGORIES}
        triggers={AUTOMATION_TRIGGERS}
        stats={AUTOMATION_STATS}
      />
      <Footer settings={data.settings} />
    </div>
  );
}
