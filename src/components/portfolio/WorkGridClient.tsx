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
    <div className="bg-[var(--bg)]">
      {/* Masthead & Filters */}
      <section className="border-b border-[var(--border)] px-4 pt-12 pb-10 sm:px-6 md:px-10 lg:px-12 lg:pt-24">
        <div className="mx-auto max-w-360">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="space-y-4">
              <p className="editorial-index text-[var(--muted)]">
                ■ ARCHIVE / {totalLabel} RECORDED BUILDS
              </p>
              <h1 className="display-heading font-bold uppercase text-[var(--fg)]">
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
                    className={`min-h-[44px] cursor-pointer rounded-xs border px-3.5 py-2 font-mono-label text-[11px] uppercase tracking-[0.06em] transition-colors duration-150 ${
                      active
                        ? "border-[var(--cta-bg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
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
        <section className="border-b border-[var(--border)] px-4 py-12 sm:px-6 md:px-10 lg:px-12 lg:py-20">
          <div className="mx-auto grid max-w-360 grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Visual Column (7 cols) */}
            <div className="lg:col-span-7">
              <Link
                href={`/work/${encodeURIComponent(lead.slug)}`}
                className="group block overflow-hidden rounded-[3px] border border-[var(--border-medium)] bg-[var(--surface)]"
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
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono-label text-[11px] text-[var(--muted)]">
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
                  <span className="rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-2.5 py-0.5 font-medium text-[var(--cta-fg)]">
                    FEATURED
                  </span>
                  <span className="rounded-xs border border-[var(--border-strong)] px-2.5 py-0.5 text-[var(--fg-cream)]">
                    {lead.status.replace("_", " ")}
                  </span>
                  <span className="text-[var(--muted)]">{lead.category}</span>
                </div>

                <h2 className="font-display text-4xl font-bold leading-[1.02] tracking-[-0.04em] text-[var(--fg)] sm:text-5xl">
                  {lead.title}
                </h2>

                <div className="divide-y divide-[var(--border)] border-y border-[var(--border)] text-sm">
                  <div className="py-3.5">
                    <p className="editorial-index mb-1 text-[var(--fg-subtle)]">
                      Problem
                    </p>
                    <p className="leading-[1.6] text-[var(--fg-soft)]">
                      {lead.problem}
                    </p>
                  </div>
                  <div className="py-3.5">
                    <p className="editorial-index mb-1 text-[var(--fg-subtle)]">
                      Architecture
                    </p>
                    <p className="leading-[1.6] text-[var(--fg-soft)]">
                      {lead.architecture}
                    </p>
                  </div>
                  <div className="py-3.5">
                    <p className="editorial-index mb-1 text-[var(--fg-subtle)]">
                      My Contribution
                    </p>
                    <p className="leading-[1.6] text-[var(--fg-soft)]">
                      {lead.contribution}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {lead.stackTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-xs border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono-label text-[11px] text-[var(--fg-cream)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/work/${encodeURIComponent(lead.slug)}`}
                  className="inline-flex items-center gap-2 rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-5 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)] transition-colors duration-150 hover:bg-transparent hover:text-[var(--fg)]"
                >
                  Open Case Study
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                {leadLiveUrl && (
                  <a
                    href={leadLiveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xs border border-[var(--border-strong)] px-5 py-3 font-display text-xs font-medium uppercase tracking-[0.03em] text-[var(--fg-cream)] transition-colors duration-150 hover:border-[var(--fg)] hover:text-[var(--fg)]"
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
      <section className="border-b border-[var(--border)] px-4 py-12 sm:px-6 sm:py-14 md:px-10 lg:px-12 lg:py-20">
        <div className="mx-auto max-w-360">
          <p className="editorial-index mb-6 text-[var(--muted)]">
            {rest.length} Additional Builds in View
          </p>

          <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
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
                      className="group block overflow-hidden rounded-[3px] border border-[var(--border)] bg-[var(--surface)]"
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
                    <div className="flex flex-wrap items-center gap-3 font-mono-label text-[11px] text-[var(--muted)]">
                      <span className="text-[var(--fg)]">
                        {project.indexLabel} / {totalLabel}
                      </span>
                      <span>·</span>
                      <span>{project.category}</span>
                      <span className="rounded-xs border border-[var(--border-medium)] px-2 py-0.5 text-[var(--fg-cream)]">
                        {project.status.replace("_", " ")}
                      </span>
                    </div>

                    <h3 className="font-display text-3xl font-bold leading-[1.04] tracking-[-0.035em] text-[var(--fg)] sm:text-4xl">
                      <Link
                        href={`/work/${encodeURIComponent(project.slug)}`}
                        className="hover:underline underline-offset-4"
                      >
                        {project.title}
                      </Link>
                    </h3>

                    <p className="max-w-2xl text-[15px] leading-[1.6] text-[var(--fg-soft)]">
                      {project.summary}
                    </p>

                    <div className="grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-4 text-xs sm:grid-cols-2">
                      <div>
                        <p className="editorial-index mb-1 text-[var(--fg-subtle)]">
                          Contribution
                        </p>
                        <p className="leading-[1.55] text-[var(--muted)]">
                          {project.contribution}
                        </p>
                      </div>
                      <div>
                        <p className="editorial-index mb-1 text-[var(--fg-subtle)]">
                          Verified Stack
                        </p>
                        <p className="font-mono-label text-[11px] leading-[1.6] text-[var(--fg-cream)]">
                          {project.stackTags.slice(0, 5).join(" · ")}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/work/${encodeURIComponent(project.slug)}`}
                      className="inline-flex items-center gap-1.5 pt-2 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[var(--fg)] transition-opacity duration-150 hover:opacity-75"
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
