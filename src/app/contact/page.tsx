import type { Metadata } from "next";
import { headers } from "next/headers";
import { ContactSection } from "@/components/portfolio/ContactSection";
import { PageShell } from "@/components/portfolio/PageShell";
import { getPortfolioData } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "Start a Project — Umang Sharma",
  description:
    "Send a project inquiry for AI automation, Shopify engineering, full-stack systems, or DevOps.",
};

export const instant = false;

export default async function ContactPage({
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

  const rawRef = resolvedParams.ref;
  const rawWorkflow = resolvedParams.workflow;
  const prefillRef = typeof rawRef === "string" ? rawRef.trim().slice(0, 40) : "";
  const prefillWorkflow =
    typeof rawWorkflow === "string" ? rawWorkflow.trim().slice(0, 160) : "";

  return (
    <PageShell settings={data.settings}>
      <section className="border-b border-[var(--border)] bg-[var(--bg)] px-4 pt-12 pb-10 sm:px-6 md:px-10 lg:px-12 lg:pt-20">
        <div className="mx-auto max-w-360">
          <p className="editorial-index mb-3 text-[var(--muted)]">
            ■ DIRECT INQUIRY
          </p>
          <h1 className="display-heading font-bold uppercase text-[var(--fg)]">
            Start a Project
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-[1.6] text-[var(--muted)]">
            Scope your next automation system, storefront, or custom engineering build.
          </p>
        </div>
      </section>

      <ContactSection
        location={data.settings.location}
        contactMedia={data.settings.contactMedia}
        contactVideoUrl={data.settings.contactVideoUrl}
        showBackgroundVideo
        availabilityText={data.settings.availabilityText}
        availabilityActive={data.settings.availabilityActive}
        prefillRef={prefillRef}
        prefillWorkflow={prefillWorkflow}
      />
    </PageShell>
  );
}
