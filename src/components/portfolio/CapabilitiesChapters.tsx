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
    <div className="bg-[var(--bg)]">
      <section className="border-b border-[var(--border)] px-4 py-12 sm:px-6 md:px-10 lg:px-12 lg:py-20">
        <div className="mx-auto max-w-360">
          <p className="editorial-index mb-6 text-[var(--muted)]">
            {String(capabilities.length).padStart(2, "0")} Numbered Disciplines
          </p>

          <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {capabilities.map((cap, idx) => {
              const isOpen = idx === openIndex;
              const evidence = findRelatedProject(cap, projects);
              return (
                <div key={cap.id} className="bg-[var(--bg)]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    className="group flex w-full cursor-pointer items-center justify-between gap-6 py-7 text-left transition-colors duration-150 hover:bg-[var(--surface)] focus-visible:bg-[var(--surface)] focus-visible:outline-none sm:px-3"
                  >
                    <div className="flex min-w-0 items-baseline gap-5 sm:gap-8">
                      <span className="font-mono-label text-[12px] text-[var(--muted)]">
                        {cap.indexLabel}
                      </span>
                      <h2 className="font-display text-2xl font-bold tracking-[-0.035em] text-[var(--fg)] sm:text-4xl">
                        {cap.title}
                      </h2>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[var(--muted)] transition-transform duration-150 ${
                        isOpen ? "rotate-180 text-[var(--fg)]" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen && (
                    <div className="grid grid-cols-1 gap-8 border-t border-[var(--border-faint)] pb-8 pt-6 sm:px-3 lg:grid-cols-12">
                      <div className="space-y-4 lg:col-span-7">
                        <p className="editorial-index text-[var(--fg-subtle)]">
                          Description
                        </p>
                        <p className="max-w-2xl text-[15px] leading-[1.65] text-[var(--fg-soft)]">
                          {cap.description}
                        </p>
                      </div>

                      <div className="space-y-4 border-t border-[var(--border)] pt-4 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                        <p className="editorial-index text-[var(--fg-subtle)]">
                          Project Evidence &amp; Stack
                        </p>
                        {evidence ? (
                          <div className="space-y-3">
                            <p className="font-display text-xl font-bold text-[var(--fg)]">
                              {evidence.title}
                            </p>
                            <p className="font-mono-label text-[11px] text-[var(--muted)]">
                              {evidence.stackTags.slice(0, 6).join(" · ")}
                            </p>
                            <Link
                              href={`/work/${encodeURIComponent(evidence.slug)}`}
                              className="inline-flex items-center gap-1.5 rounded-xs border border-[var(--border-strong)] px-3.5 py-2 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[var(--fg)] transition-colors duration-150 hover:border-[var(--cta-bg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                            >
                              View Relevant Build
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        ) : (
                          <p className="text-sm text-[var(--muted)]">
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

      <section className="border-b border-[var(--border)] px-4 py-16 sm:px-6 sm:py-20 md:px-10 lg:px-12">
        <div className="mx-auto max-w-360">
          <p className="editorial-index mb-3 text-[var(--muted)]">
            ■ DELIVERY CADENCE
          </p>
          <h2 className="font-display mb-10 text-3xl font-bold tracking-[-0.04em] text-[var(--fg)] sm:text-5xl">
            Discovery → Scale
          </h2>
          <div className="grid grid-cols-1 gap-px border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((p) => (
              <div key={p.step} className="bg-[var(--bg)] p-6">
                <p className="editorial-index text-[var(--muted)]">{p.step}</p>
                <h3 className="font-display mt-3 text-2xl font-bold tracking-[-0.03em] text-[var(--fg)]">
                  {p.title}
                </h3>
                <p className="mt-2 text-sm leading-[1.6] text-[var(--muted)]">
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
