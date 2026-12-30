"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import type {
  PortfolioCapability,
  PortfolioProject,
} from "@/lib/portfolio-data";

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Discovery",
    detail: "Map workflows, constraints, failure modes, and security boundaries.",
  },
  {
    step: "02",
    title: "Build",
    detail: "Ship clean typed systems, guarded automations, and modular UI.",
  },
  {
    step: "03",
    title: "Deploy",
    detail: "Zero-trust env configuration, least-privilege DB roles, CI gates.",
  },
  {
    step: "04",
    title: "Scale",
    detail: "Audit logs, rate limits, runbooks, and measurable observability.",
  },
] as const;

function findRelatedProject(
  cap: PortfolioCapability,
  projects: PortfolioProject[],
): PortfolioProject | null {
  const hay = `${cap.title} ${cap.description}`.toLowerCase();
  const terms = [
    "shopify",
    "automation",
    "n8n",
    "warehouse",
    "scanner",
    "security",
    "compliance",
    "devops",
    "crm",
    "real estate",
    "web",
  ];
  for (const term of terms) {
    if (!hay.includes(term)) continue;
    const match = projects.find((p) =>
      `${p.title} ${p.category} ${p.summary} ${p.stackTags.join(" ")}`
        .toLowerCase()
        .includes(term),
    );
    if (match) return match;
  }
  return projects.at(0) ?? null;
}

export function CapabilitiesChapters({
  capabilities,
  projects = [],
}: {
  capabilities: PortfolioCapability[];
  projects?: PortfolioProject[];
}) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="bg-[#050505]">
      <section className="border-b border-white/[0.12] px-4 py-12 sm:px-6 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-[1440px]">
          <p className="editorial-index mb-6 text-[#F5F0E6]/65">
            {String(capabilities.length).padStart(2, "0")} Numbered Disciplines
          </p>

          <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
            {capabilities.map((cap, idx) => {
              const isOpen = idx === openIndex;
              const evidence = findRelatedProject(cap, projects);
              return (
                <div key={cap.id} className="bg-[#050505]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    className="group flex w-full cursor-pointer items-center justify-between gap-6 py-7 text-left transition-colors duration-150 hover:bg-white/[0.03] focus-visible:bg-white/[0.04] focus-visible:outline-none sm:px-3"
                  >
                    <div className="flex min-w-0 items-baseline gap-5 sm:gap-8">
                      <span className="font-mono-label text-[12px] text-[#F5F0E6]/65">
                        {cap.indexLabel}
                      </span>
                      <h2 className="font-display text-2xl font-bold tracking-[-0.035em] text-[#FFFFFF] sm:text-4xl">
                        {cap.title}
                      </h2>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#F5F0E6]/65 transition-transform duration-150 ${
                        isOpen ? "rotate-180 text-[#FFFFFF]" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen && (
                    <div className="grid grid-cols-1 gap-8 border-t border-white/[0.08] pb-8 pt-6 sm:px-3 lg:grid-cols-12">
                      <div className="space-y-4 lg:col-span-7">
                        <p className="editorial-index text-[#F5F0E6]/55">
                          Description
                        </p>
                        <p className="max-w-2xl text-[15px] leading-[1.65] text-[#F5F0E6]/85">
                          {cap.description}
                        </p>
                      </div>

                      <div className="space-y-4 border-t border-white/[0.12] pt-4 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                        <p className="editorial-index text-[#F5F0E6]/55">
                          Project Evidence &amp; Stack
                        </p>
                        {evidence ? (
                          <div className="space-y-3">
                            <p className="font-display text-xl font-bold text-[#FFFFFF]">
                              {evidence.title}
                            </p>
                            <p className="font-mono-label text-[11px] text-[#F5F0E6]/70">
                              {evidence.stackTags.slice(0, 6).join(" · ")}
                            </p>
                            <Link
                              href={`/work/${encodeURIComponent(evidence.slug)}`}
                              className="inline-flex items-center gap-1.5 rounded-[2px] border border-white/[0.24] px-3.5 py-2 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[#FFFFFF] transition-colors duration-150 hover:border-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#050505]"
                            >
                              View Relevant Build
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        ) : (
                          <p className="text-sm text-[#F5F0E6]/65">
                            Available on custom engagement.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-b border-white/[0.12] px-4 py-20 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <p className="editorial-index mb-3 text-[#F5F0E6]/65">
            ■ DELIVERY CADENCE
          </p>
          <h2 className="font-display mb-10 text-3xl font-bold tracking-[-0.04em] text-[#FFFFFF] sm:text-5xl">
            Discovery → Scale
          </h2>
          <div className="grid grid-cols-1 gap-px border border-white/[0.12] bg-white/[0.12] sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((p) => (
              <div key={p.step} className="bg-[#050505] p-6">
                <p className="editorial-index text-[#F5F0E6]/65">{p.step}</p>
                <h3 className="font-display mt-3 text-2xl font-bold tracking-[-0.03em] text-[#FFFFFF]">
                  {p.title}
                </h3>
                <p className="mt-2 text-sm leading-[1.6] text-[#F5F0E6]/70">
                  {p.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
