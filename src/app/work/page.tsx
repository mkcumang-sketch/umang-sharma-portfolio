import type { Metadata } from "next";
import { headers } from "next/headers";
import { PageShell } from "@/components/portfolio/PageShell";
import { WorkGridClient } from "@/components/portfolio/WorkGridClient";
import { getPortfolioData } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "Work — Umang Sharma",
  description:
    "Editorial archive of production systems, automation suites, Shopify engineering, and web platforms by Umang Sharma.",
};

export const instant = false;

export default async function WorkPage() {
  const hdrs = await headers();
  void hdrs.get("x-nonce");
  const data = await getPortfolioData();

  return (
    <PageShell settings={data.settings}>
      <WorkGridClient projects={data.projects} />
    </PageShell>
  );
}
