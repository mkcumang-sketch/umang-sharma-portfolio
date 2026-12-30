"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, Search } from "lucide-react";
import type { AutomationItem } from "@/data/automations";
import {
  getCategoryIcon,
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
 * Interactive App Selector & Search section for the Home page (/).
 * Strict Black, White, and Cream White monochrome theme.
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
      className="scroll-mt-16 border-b border-white/10 bg-[#050507] px-5 py-20 sm:px-6 lg:px-12 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="editorial-index mb-3 text-[#F5F0E6]/65">
              ■ EXPLORE BY APP &amp; CATEGORY
            </p>
            <h2 className="font-display text-4xl font-bold uppercase text-white sm:text-5xl">
              {items.length} AUTOMATION SYSTEMS
            </h2>
          </div>

          <Link
            href="/automations"
            className="inline-flex items-center gap-2 editorial-index text-[10px] text-white transition-colors duration-150 hover:text-[#F5F0E6]"
          >
            OPEN FULL INDEX
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Sleek Search / Suggest Input */}
        <form
          onSubmit={handleSearchSubmit}
          className="mb-8 flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F5F0E6]/50"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search an app or describe the automation you need..."
              aria-label="Search an app or automation"
              className="w-full border border-white/15 bg-[#0A0B0F] py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-[#F5F0E6]/45 outline-none transition-colors duration-150 focus:border-white"
            />
          </div>

          {query.trim() && liveQueryMatchCount === 0 ? (
            <Link
              href={`/automations?q=${encodeURIComponent(query.trim())}&suggest=1`}
              className="inline-flex shrink-0 items-center justify-center gap-2 border border-white bg-white px-6 py-3.5 editorial-index text-[10px] font-medium text-black transition-colors duration-150 hover:bg-[#F5F0E6]"
            >
              SUGGEST THIS AUTOMATION
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <button
              type="submit"
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 border border-white bg-white px-6 py-3.5 editorial-index text-[10px] font-medium text-black transition-colors duration-150 hover:bg-[#F5F0E6]"
            >
              {query.trim()
                ? `VIEW ${liveQueryMatchCount} MATCHES`
                : "EXPLORE ALL"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </form>

        {/* Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter apps by category group"
          className="mb-6 flex flex-wrap gap-2"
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
                className={`cursor-pointer border px-3.5 py-2 editorial-index text-[10px] transition-colors duration-150 ${
                  active
                    ? "border-white bg-white text-black"
                    : "border-white/15 bg-transparent text-[#F5F0E6]/75 hover:border-white/50 hover:text-white"
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>

        {/* Clickable App Chips / Blocks */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {visibleApps.map((app) => {
            const Icon = getCategoryIcon(app.category);
            return (
              <Link
                key={app.slug}
                href={`/automations?app=${encodeURIComponent(app.slug)}`}
                className="group flex items-center justify-between gap-2 border border-white/10 bg-[#0A0B0F] px-3.5 py-3 transition-colors duration-150 hover:border-white/50 hover:bg-white/[0.04]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className="h-4 w-4 shrink-0 text-white"
                    aria-hidden="true"
                  />
                  <span className="truncate font-mono-label text-[10px] uppercase tracking-[0.08em] text-[#F5F0E6] group-hover:text-white">
                    {app.category}
                  </span>
                </div>
                <span className="shrink-0 font-mono-label text-[10px] text-[#F5F0E6]/55 group-hover:text-white">
                  {app.count}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Subtle pure-CSS scroll indicator guiding users down */}
        <div className="mt-10 flex justify-center">
          <a
            href="#capabilities"
            aria-label="Scroll to next section"
            className="inline-flex flex-col items-center gap-1.5 text-white/70 transition-colors hover:text-white"
          >
            <span className="font-mono-label text-[9px] uppercase tracking-[0.2em]">
              SCROLL
            </span>
            <ChevronDown
              className="scroll-bounce-cue h-4 w-4"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
    </section>
  );
}
