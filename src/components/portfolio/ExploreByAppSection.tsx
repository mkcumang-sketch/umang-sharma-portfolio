"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, Search } from "lucide-react";
import { BrandIcon } from "@/components/BrandIcon";
import type { AutomationItem } from "@/data/automations";
import {
  getCategoryBrandSlug,
  getCategoryMeta,
  orderCategories,
  slugifyAppCategory,
  type AppGroupFilter,
} from "@/lib/automation-categories";

const GROUP_FILTERS: readonly AppGroupFilter[] = [
  "ALL",
  "AI & DATA",
  "MESSAGING",
  "OPS & DOCS",
  "PLATFORMS",
];

/**
 * Asymmetric Swiss editorial integration selector for the Home page (/).
 * Authentic monochrome brand silhouettes via simple-icons + hairline dividers.
 */
export function ExploreByAppSection({
  items,
  categories,
}: {
  items: readonly AutomationItem[];
  categories: readonly string[];
}) {
  const router = useRouter();
  const [activeGroup, setActiveGroup] = useState<AppGroupFilter>("ALL");
  const [query, setQuery] = useState("");

  const appEntries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }

    return orderCategories(categories).map((category) => {
      const meta = getCategoryMeta(category);
      return {
        category,
        slug: slugifyAppCategory(category),
        group: meta.group,
        brandSlug: meta.brandSlug,
        count: counts.get(category) ?? 0,
      };
    });
  }, [items, categories]);

  const visibleApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return appEntries.filter((app) => {
      if (activeGroup !== "ALL" && app.group !== activeGroup) return false;
      if (!q) return true;
      return app.category.toLowerCase().includes(q);
    });
  }, [appEntries, activeGroup, query]);

  const liveQueryMatchCount = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.length;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.triggers.some((t) => t.toLowerCase().includes(q)),
    ).length;
  }, [items, query]);

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/automations");
      return;
    }
    router.push(`/automations?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <section
      id="explore-apps"
      className="scroll-mt-16 border-b border-[var(--border)] bg-[var(--bg)] px-4 py-16 sm:px-6 sm:py-20 md:px-10 lg:px-12 lg:py-28"
    >
      <div className="mx-auto max-w-360">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="flex flex-col justify-between gap-8 lg:col-span-5">
            <div className="space-y-5">
              <p className="editorial-index text-[var(--muted)]">
                ■ INDEX / INTEGRATIONS
              </p>
              <h2 className="display-heading font-bold uppercase text-[var(--fg)]">
                {items.length} Automation Systems
              </h2>
              <p className="max-w-md text-[15px] leading-[1.6] text-[var(--muted)]">
                Filter by integration surface or search directly across triggers, protocols, and workflow specifications.
              </p>
            </div>

            <div className="space-y-5 border-t border-[var(--border)] pt-6">
              <form onSubmit={handleSearchSubmit} className="space-y-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search integration, trigger, or workflow..."
                    aria-label="Search an app or automation"
                    className="w-full rounded-xs border border-[var(--border)] bg-[var(--surface)] py-3 pl-10 pr-4 font-sans text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none transition-colors duration-150 focus:border-[var(--fg)]"
                  />
                </div>

                {query.trim() && liveQueryMatchCount === 0 ? (
                  <Link
                    href={`/automations?q=${encodeURIComponent(query.trim())}&suggest=1`}
                    className="inline-flex w-full items-center justify-between rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-4 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)] transition-colors duration-150 hover:bg-transparent hover:text-[var(--fg)]"
                  >
                    <span>Suggest This Automation</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <button
                    type="submit"
                    className="inline-flex w-full cursor-pointer items-center justify-between rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-4 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)] transition-colors duration-150 hover:bg-transparent hover:text-[var(--fg)]"
                  >
                    <span>
                      {query.trim()
                        ? `Inspect ${liveQueryMatchCount} Matches`
                        : "Open Full Index"}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </form>

              <div
                role="tablist"
                aria-label="Filter integrations by domain"
                className="flex flex-wrap gap-1.5"
              >
                {GROUP_FILTERS.map((group) => {
                  const active = activeGroup === group;
                  return (
                    <button
                      key={group}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveGroup(group)}
                      className={`cursor-pointer rounded-xs border px-3 py-1.5 font-mono-label text-[11px] uppercase tracking-[0.06em] transition-colors duration-150 ${
                        active
                          ? "border-[var(--cta-bg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                          : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {group}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border)] pt-4 font-mono-label text-[11px] text-[var(--muted)]">
                <span>{visibleApps.length} / {appEntries.length} Surfaces</span>
                <a
                  href="#capabilities"
                  aria-label="Scroll to next section"
                  className="inline-flex items-center gap-1.5 text-[var(--fg)] transition-opacity duration-150 hover:opacity-75"
                >
                  <span>NEXT</span>
                  <ChevronDown
                    className="scroll-bounce-cue h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </div>

          {/* Right 7 columns: hairline-divided 2-col integration ledger */}
          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 gap-px border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2">
              {visibleApps.map((app) => (
                <Link
                  key={app.slug}
                  href={`/automations?app=${encodeURIComponent(app.slug)}`}
                  className="group flex items-center justify-between gap-4 bg-[var(--bg)] px-4 py-3.5 transition-colors duration-150 hover:bg-[var(--surface)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xs border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]">
                      <BrandIcon
                        slug={getCategoryBrandSlug(app.category)}
                        className="h-4 w-4"
                      />
                    </span>
                    <span className="truncate font-display text-sm font-medium tracking-[-0.01em] text-[var(--fg)]">
                      {app.category}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono-label text-[12px] text-[var(--muted)] group-hover:text-[var(--fg)]">
                      {String(app.count).padStart(3, "0")}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 text-[var(--fg-subtle)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--fg)]"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
