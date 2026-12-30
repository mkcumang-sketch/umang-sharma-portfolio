"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PortfolioProject } from "@/lib/portfolio-data";
import { SafeMediaImage } from "./SafeMediaImage";

type CategoryFilter =
  | "ALL"
  | "SYSTEMS"
  | "AUTOMATION"
  | "COMMERCE"
  | "WEB_APPS";

const FILTERS: Array<{ id: CategoryFilter; label: string }> = [
  { id: "ALL", label: "ALL" },
  { id: "SYSTEMS", label: "SYSTEMS" },
  { id: "AUTOMATION", label: "AUTOMATION" },
  { id: "COMMERCE", label: "E-COMMERCE" },
  { id: "WEB_APPS", label: "WEB APPS" },
];

function matchesCategory(
  project: PortfolioProject,
  filter: CategoryFilter,
): boolean {
  if (filter === "ALL") return true;
  const hay =
    `${project.category} ${project.summary} ${project.stackTags.join(" ")}`.toLowerCase();
  if (filter === "AUTOMATION") {
    return (
      hay.includes("n8n") ||
      hay.includes("automation") ||
      hay.includes("webhook") ||
      hay.includes("workflow")
    );
  }
  if (filter === "COMMERCE") {
    return (
      hay.includes("shopify") ||
      hay.includes("commerce") ||
      hay.includes("storefront") ||
      hay.includes("liquid")
    );
  }
  if (filter === "SYSTEMS") {
    return (
      hay.includes("warehouse") ||
      hay.includes("compliance") ||
      hay.includes("security") ||
      hay.includes("infrastructure") ||
      hay.includes("crm")
    );
  }
  return (
    hay.includes("web") ||
    hay.includes("react") ||
    hay.includes("next.js") ||
    hay.includes("platform") ||
    hay.includes("real estate")
  );
}

function getSafeHref(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

export function WorkGridClient({ projects }: { projects: PortfolioProject[] }) {
  const [filter, setFilter] = useState<CategoryFilter>("ALL");

  const filtered = projects.filter((p) => matchesCategory(p, filter));
  const totalLabel = String(projects.length).padStart(2, "0");

  // Always prioritize ArabianScanner for featured hero treatment when visible
  const lead =
    filtered.find((p) => p.slug === "arabianscanner") ??
    filtered.at(0) ??
    projects.at(0) ??
    null;
  const rest = lead ? filtered.filter((p) => p.id !== lead.id) : filtered;
  const leadLiveUrl = lead ? getSafeHref(lead.liveUrl) : null;

  return (
    <div className="bg-[#050505]">
      {/* Masthead & Filters */}
      <section className="border-b border-white/[0.12] px-4 pt-14 pb-10 sm:px-6 lg:px-10 lg:pt-24">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="space-y-4">
              <p className="editorial-index text-[#F5F0E6]/65">
                ■ ARCHIVE / {totalLabel} RECORDED BUILDS
              </p>
              <h1 className="display-heading font-bold uppercase text-[#FFFFFF]">
                Selected Work
              </h1>
            </div>

            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Filter projects by category"
            >
              {FILTERS.map((f) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    aria-pressed={active}
                    className={`cursor-pointer rounded-[2px] border px-3.5 py-2 font-mono-label text-[11px] uppercase tracking-[0.06em] transition-colors duration-150 ${
                      active
                        ? "border-[#FFFFFF] bg-[#FFFFFF] text-[#050505]"
                        : "border-white/[0.12] bg-white/[0.03] text-[#F5F0E6]/70 hover:border-white/[0.24] hover:text-[#FFFFFF]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Asymmetric Case Study Slab (ArabianScanner priority) */}
      {lead && (
        <section className="border-b border-white/[0.12] px-4 py-12 sm:px-6 lg:px-10 lg:py-20">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Visual Column (7 cols) */}
            <div className="lg:col-span-7">
              <Link
                href={`/work/${encodeURIComponent(lead.slug)}`}
                className="group block overflow-hidden rounded-[3px] border border-white/[0.18] bg-[#050505]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <SafeMediaImage
                    src={lead.coverMediaUrl}
                    alt={lead.coverMediaAlt}
                    className="h-full w-full object-cover object-center grayscale contrast-110 transition-transform duration-300 group-hover:scale-[1.02]"
                    fallbackLabel={lead.slotCode}
                    fallbackTitle={lead.title}
                  />
                </div>
              </Link>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono-label text-[11px] text-[#F5F0E6]/65">
                <span>{lead.slotCode}</span>
                <span>
                  {lead.indexLabel} / {totalLabel}
                </span>
              </div>
            </div>

            {/* Specification Column (5 cols) */}
            <div className="flex flex-col justify-between gap-6 lg:col-span-5">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2 font-mono-label text-[11px]">
                  <span className="rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-2.5 py-0.5 font-medium text-[#050505]">
                    FEATURED
                  </span>
                  <span className="rounded-[2px] border border-white/[0.24] px-2.5 py-0.5 text-[#F5F0E6]">
                    {lead.status.replace("_", " ")}
                  </span>
                  <span className="text-[#F5F0E6]/65">{lead.category}</span>
                </div>

                <h2 className="font-display text-4xl font-bold leading-[1.02] tracking-[-0.04em] text-[#FFFFFF] sm:text-5xl">
                  {lead.title}
                </h2>

                <div className="divide-y divide-white/[0.12] border-y border-white/[0.12] text-sm">
                  <div className="py-3.5">
                    <p className="editorial-index mb-1 text-[#F5F0E6]/60">
                      Problem
                    </p>
                    <p className="leading-[1.6] text-[#F5F0E6]/85">
                      {lead.problem}
                    </p>
                  </div>
                  <div className="py-3.5">
                    <p className="editorial-index mb-1 text-[#F5F0E6]/60">
                      Architecture
                    </p>
                    <p className="leading-[1.6] text-[#F5F0E6]/85">
                      {lead.architecture}
                    </p>
                  </div>
                  <div className="py-3.5">
                    <p className="editorial-index mb-1 text-[#F5F0E6]/60">
                      My Contribution
                    </p>
                    <p className="leading-[1.6] text-[#F5F0E6]/85">
                      {lead.contribution}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {lead.stackTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-[2px] border border-white/[0.12] bg-white/[0.04] px-2.5 py-1 font-mono-label text-[11px] text-[#F5F0E6]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/work/${encodeURIComponent(lead.slug)}`}
                  className="inline-flex items-center gap-2 rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-5 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[#050505] transition-colors duration-150 hover:bg-transparent hover:text-[#FFFFFF]"
                >
                  Open Case Study
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                {leadLiveUrl && (
                  <a
                    href={leadLiveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-[2px] border border-white/[0.24] px-5 py-3 font-display text-xs font-medium uppercase tracking-[0.03em] text-[#F5F0E6] transition-colors duration-150 hover:border-[#FFFFFF] hover:text-[#FFFFFF]"
                  >
                    Live Deployment
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Asymmetric Editorial Archive Rows (replaces equal-sized 3-col cards) */}
      <section className="border-b border-white/[0.12] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-[1440px]">
          <p className="editorial-index mb-6 text-[#F5F0E6]/65">
            {rest.length} Additional Builds in View
          </p>

          <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
            {rest.map((project, idx) => {
              const reversed = idx % 2 === 1;
              return (
                <article
                  key={project.id}
                  className="grid grid-cols-1 gap-8 py-10 lg:grid-cols-12 lg:items-center lg:gap-12"
                >
                  <div
                    className={`lg:col-span-5 ${reversed ? "lg:order-2" : "lg:order-1"}`}
                  >
                    <Link
                      href={`/work/${encodeURIComponent(project.slug)}`}
                      className="group block overflow-hidden rounded-[3px] border border-white/[0.12] bg-[#050505]"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden">
                        <SafeMediaImage
                          src={project.coverMediaUrl}
                          alt={project.coverMediaAlt}
                          className="h-full w-full object-cover object-center grayscale contrast-110 transition-transform duration-300 group-hover:scale-[1.02]"
                          fallbackLabel={project.slotCode}
                          fallbackTitle={project.title}
                        />
                      </div>
                    </Link>
                  </div>

                  <div
                    className={`space-y-4 lg:col-span-7 ${reversed ? "lg:order-1" : "lg:order-2"}`}
                  >
                    <div className="flex flex-wrap items-center gap-3 font-mono-label text-[11px] text-[#F5F0E6]/65">
                      <span className="text-[#FFFFFF]">
                        {project.indexLabel} / {totalLabel}
                      </span>
                      <span>·</span>
                      <span>{project.category}</span>
                      <span className="rounded-[2px] border border-white/[0.18] px-2 py-0.5 text-[#F5F0E6]">
                        {project.status.replace("_", " ")}
                      </span>
                    </div>

                    <h3 className="font-display text-3xl font-bold leading-[1.04] tracking-[-0.035em] text-[#FFFFFF] sm:text-4xl">
                      <Link
                        href={`/work/${encodeURIComponent(project.slug)}`}
                        className="hover:underline underline-offset-4"
                      >
                        {project.title}
                      </Link>
                    </h3>

                    <p className="max-w-2xl text-[15px] leading-[1.6] text-[#F5F0E6]/80">
                      {project.summary}
                    </p>

                    <div className="grid grid-cols-1 gap-4 border-t border-white/[0.12] pt-4 text-xs sm:grid-cols-2">
                      <div>
                        <p className="editorial-index mb-1 text-[#F5F0E6]/55">
                          Contribution
                        </p>
                        <p className="leading-[1.55] text-[#F5F0E6]/75">
                          {project.contribution}
                        </p>
                      </div>
                      <div>
                        <p className="editorial-index mb-1 text-[#F5F0E6]/55">
                          Verified Stack
                        </p>
                        <p className="font-mono-label text-[11px] leading-[1.6] text-[#F5F0E6]">
                          {project.stackTags.slice(0, 5).join(" · ")}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/work/${encodeURIComponent(project.slug)}`}
                      className="inline-flex items-center gap-1.5 pt-2 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[#FFFFFF] transition-opacity duration-150 hover:opacity-75"
                    >
                      Inspect Full Specification
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
