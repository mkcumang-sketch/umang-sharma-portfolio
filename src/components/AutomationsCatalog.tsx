"use client";

import { createElement, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Lock,
  PhoneCall,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { AutomationItem, AutomationStats } from "@/data/automations";
import {
  getCategoryIcon,
  getCategoryMeta,
  orderCategories,
  slugifyAppCategory,
} from "@/lib/automation-categories";

type CallbackState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

// Six compact tabs per section fit cleanly inside desktop viewports so sticky overlapping works effortlessly.
const DEFAULT_VISIBLE_PER_SECTION = 6;

function buildOverviewText(item: AutomationItem): string {
  const cleanTitle = item.name.replace(/^TRUV\s*—\s*/i, "").trim();
  const meta = getCategoryMeta(item.category);
  const tier =
    item.nodes >= 40
      ? "multi-branch enterprise orchestration"
      : item.nodes >= 18
        ? "multi-step production workflow"
        : "focused modular pipeline";
  return `${cleanTitle} is a ${tier} engineered with ${item.nodes} nodes and triggered via ${item.triggers.join(", ")}. ${meta.tagline}`;
}

function buildUseCaseHighlights(item: AutomationItem): string[] {
  const triggerLabel = item.triggers.slice(0, 2).join(" & ");
  const complexity =
    item.nodes >= 40
      ? "Handles high-branch logic, retries, and structured routing."
      : item.nodes >= 18
        ? "Combines multi-step transformation, validation, and delivery."
        : "Lightweight setup ideal for fast, low-maintenance deployment.";
  return [
    `Triggered automatically via ${triggerLabel} with zero manual handoffs.`,
    complexity,
    `Adapted to your existing ${item.category} credentials and approval rules.`,
  ];
}

function buildTabTag(item: AutomationItem): string {
  const firstTrigger = item.triggers[0] ?? "Trigger";
  return `${firstTrigger} · ${item.nodes} nodes`;
}

export function AutomationsCatalog({
  items,
  categories,
  stats,
  initialAppSlug = "",
  initialQuery = "",
  initialSuggest = false,
}: {
  items: readonly AutomationItem[];
  categories: readonly string[];
  triggers: readonly string[];
  stats: AutomationStats;
  initialAppSlug?: string;
  initialQuery?: string;
  initialSuggest?: boolean;
}) {
  const orderedCategories = useMemo(
    () => orderCategories(categories),
    [categories],
  );

  const initialCategory = useMemo(() => {
    if (!initialAppSlug) return "ALL";
    const matched = orderedCategories.find(
      (cat) => slugifyAppCategory(cat) === initialAppSlug.toLowerCase(),
    );
    return matched ?? "ALL";
  }, [initialAppSlug, orderedCategories]);

  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    () => new Set(),
  );

  // Centered Pop-Up Modal (replaces side drawer)
  const [activeItem, setActiveItem] = useState<AutomationItem | null>(null);

  // Quick Callback / Suggest Custom Automation Modal
  const [callbackOpen, setCallbackOpen] = useState(initialSuggest);
  const [callbackWorkflow, setCallbackWorkflow] = useState<AutomationItem | null>(
    null,
  );
  const [suggestMode, setSuggestMode] = useState(initialSuggest);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadNote, setLeadNote] = useState(
    initialSuggest && initialQuery
      ? `Custom automation request: ${initialQuery}`
      : "",
  );
  const [leadWebsite, setLeadWebsite] = useState(""); // honeypot
  const [callbackState, setCallbackState] = useState<CallbackState>({
    status: "idle",
  });

  // Top solid white scroll progress bar (GPU transform only)
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  // Apply slim monochrome scrollbar while on /automations
  useEffect(() => {
    document.documentElement.classList.add("automations-scroll");
    return () => {
      document.documentElement.classList.remove("automations-scroll");
    };
  }, []);

  // Slight search debounce (100ms)
  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedQuery(query), 100);
    return () => window.clearTimeout(id);
  }, [query]);

  // When arriving from /?app=<slug>, smoothly jump to the selected app section
  useEffect(() => {
    if (!initialAppSlug || initialCategory === "ALL") return;
    const id = window.setTimeout(() => {
      const target = document.getElementById(
        `app-${slugifyAppCategory(initialCategory)}`,
      );
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => window.clearTimeout(id);
  }, [initialAppSlug, initialCategory]);

  // Close modal/popup on Escape & lock background scroll when centered modal is open
  useEffect(() => {
    if (!activeItem && !callbackOpen) return;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (callbackOpen) setCallbackOpen(false);
        else if (activeItem) setActiveItem(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeItem, callbackOpen]);

  const maxNodes = useMemo(
    () => items.reduce((max, item) => Math.max(max, item.nodes), 1),
    [items],
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return map;
  }, [items]);

  // Group filtered items section-wise in canonical app order
  const sections = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const buckets = new Map<string, AutomationItem[]>();

    for (const item of items) {
      if (q) {
        const hit =
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.triggers.some((t) => t.toLowerCase().includes(q));
        if (!hit) continue;
      }
      const list = buckets.get(item.category);
      if (list) list.push(item);
      else buckets.set(item.category, [item]);
    }

    return orderedCategories
      .filter((cat) => buckets.has(cat))
      .map((category, idx) => ({
        indexLabel: String(idx + 1).padStart(2, "0"),
        category,
        slug: slugifyAppCategory(category),
        meta: getCategoryMeta(category),
        items: (buckets.get(category) ?? []).sort(
          (a, b) => b.nodes - a.nodes || a.name.localeCompare(b.name),
        ),
      }));
  }, [items, orderedCategories, debouncedQuery]);

  const totalMatches = useMemo(
    () => sections.reduce((sum, s) => sum + s.items.length, 0),
    [sections],
  );

  function handleSelectApp(category: string) {
    setSelectedCategory(category);
    if (category === "ALL") {
      document
        .getElementById("first-app")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const slug = slugifyAppCategory(category);
    const target = document.getElementById(`app-${slug}`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (debouncedQuery.trim()) {
      setQuery("");
      setDebouncedQuery("");
      window.setTimeout(() => {
        document
          .getElementById(`app-${slug}`)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  }

  function handleScrollToFirstApp() {
    document
      .getElementById("first-app")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function toggleExpandSection(slug: string) {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  function openCallbackForItem(item: AutomationItem) {
    setSuggestMode(false);
    setCallbackWorkflow(item);
    setActiveItem(null);
    setCallbackState({ status: "idle" });
    setCallbackOpen(true);
  }

  function openSuggestPopup(prefill?: string) {
    setCallbackWorkflow(null);
    setSuggestMode(true);
    setLeadNote(
      prefill?.trim()
        ? `Custom automation request: ${prefill.trim()}`
        : "Custom automation request: ",
    );
    setCallbackState({ status: "idle" });
    setCallbackOpen(true);
  }

  async function handleCallbackSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCallbackState({ status: "submitting" });

    const trimmedNote = leadNote.trim();
    const composedMessage = callbackWorkflow
      ? `Callback request for ${callbackWorkflow.id} — ${callbackWorkflow.name} (${callbackWorkflow.category}, ${callbackWorkflow.nodes} nodes).${trimmedNote ? ` Note: ${trimmedNote}` : ""}`
      : suggestMode
        ? trimmedNote.length >= 10
          ? trimmedNote
          : `Custom automation request: ${trimmedNote || "Requested from /automations."}`
        : trimmedNote.length >= 10
          ? `Callback request from Automations index. Note: ${trimmedNote}`
          : "Callback request from the Automations index for custom deployment.";

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: leadName.trim(),
          email: leadEmail.trim(),
          phone: leadPhone.trim(),
          scopes: ["AUTOMATION / N8N"],
          message: composedMessage,
          website: leadWebsite,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!response.ok) {
        setCallbackState({
          status: "error",
          message:
            payload?.message ??
            "Could not submit right now. Please check your details and try again.",
        });
        return;
      }

      setCallbackState({
        status: "success",
        message: "Request received! Umang will reach out shortly.",
      });
      setLeadName("");
      setLeadPhone("");
      setLeadEmail("");
      setLeadNote("");
      setLeadWebsite("");
    } catch {
      setCallbackState({
        status: "error",
        message: "Network error while sending request. Please try again.",
      });
    }
  }

  const modalComplexityPct = activeItem
    ? Math.max(8, Math.round((activeItem.nodes / maxNodes) * 100))
    : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="automations-scroll relative min-h-screen w-full overflow-x-clip bg-[#000000] text-white">
        {/* Top solid white scroll progress bar */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="pointer-events-none fixed left-0 right-0 top-0 z-[85] h-[2px] origin-left bg-white will-change-transform"
        />

        {/* Compact Top Hero / Header (scrolls naturally away before sticky app icon bar) */}
        <section className="relative border-b border-white/15 bg-[#000000] px-5 pt-7 pb-8 sm:px-6 lg:px-10 lg:pt-10 lg:pb-10">
          <div className="mx-auto max-w-[1440px]">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 border border-white/15 bg-[#050507] px-3.5 py-2 editorial-index text-[10px] text-[#F5F0E6] transition-colors duration-150 hover:border-white hover:bg-white hover:text-black"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                BACK HOME
              </Link>

              <span className="border border-white/15 bg-[#050507] px-3 py-1.5 font-mono-label text-[9px] uppercase tracking-[0.16em] text-[#F5F0E6]/75">
                {stats.totalWorkflows} Systems · {stats.totalNodes.toLocaleString()} Nodes ·{" "}
                {orderedCategories.length} Apps
              </span>
            </div>

            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-3xl">
                <p className="editorial-index mb-2 text-[#F5F0E6]/65">
                  ■ PRIVATE AUTOMATION DECK
                </p>
                <h1 className="font-display text-4xl font-bold uppercase leading-[1.04] tracking-[0.02em] text-white sm:text-6xl">
                  AUTOMATIONS BY APP
                </h1>
                <p className="mt-3 max-w-xl text-sm text-[#F5F0E6]/75 sm:text-base">
                  Pick an app icon to jump straight in, or scroll to glide through each stacked section. Click any tab to inspect full details.
                </p>
              </div>

              <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
                <div className="relative flex-1 sm:w-80">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F5F0E6]/50"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search app, trigger, or workflow..."
                    aria-label="Search automations"
                    className="w-full border border-white/15 bg-[#050507] py-2.5 pl-10 pr-9 text-sm text-white placeholder:text-[#F5F0E6]/40 outline-none transition-colors duration-150 focus:border-white"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#F5F0E6]/60 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openSuggestPopup(query)}
                  className="shrink-0 cursor-pointer border border-white bg-white px-5 py-2.5 editorial-index text-[10px] font-medium text-black transition-colors duration-150 hover:bg-[#F5F0E6]"
                >
                  SUGGEST WORKFLOW →
                </button>
              </div>
            </div>

            {/* Minimal Scroll Down Icon jumping directly to first app section */}
            <div className="mt-7 flex items-center justify-between border-t border-white/10 pt-5">
              <p className="font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#F5F0E6]/60">
                Private library —{" "}
                <Link
                  href="/contact"
                  className="text-white underline underline-offset-4 hover:text-[#F5F0E6]"
                >
                  contact
                </Link>{" "}
                for custom deployment.
              </p>

              <button
                type="button"
                onClick={handleScrollToFirstApp}
                aria-label="Scroll to first app section"
                className="group inline-flex cursor-pointer items-center gap-2.5 editorial-index text-[10px] text-white/80 transition-colors duration-150 hover:text-white"
              >
                <span className="hidden sm:inline">FIRST APP</span>
                <span className="flex h-8 w-8 items-center justify-center border border-white/20 bg-white/[0.04] transition-colors duration-150 group-hover:border-white group-hover:bg-white group-hover:text-black">
                  <ChevronDown
                    className="scroll-bounce-cue h-4 w-4"
                    aria-hidden="true"
                  />
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Sticky App Icon Selector Bar (~64px height → aligns with sticky top-16 sections) */}
        <div className="sticky top-0 z-[70] h-16 border-b border-white/15 bg-[#030306] px-4 sm:px-6 lg:px-10">
          <div className="mx-auto flex h-full max-w-[1440px] items-center gap-3">
            <nav
              aria-label="Select app category"
              className="automations-scroll flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === "ALL"}
                onClick={() => handleSelectApp("ALL")}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 border px-3 py-2 font-mono-label text-[9px] uppercase tracking-[0.14em] transition-colors duration-150 ${
                  selectedCategory === "ALL"
                    ? "border-white bg-white text-black"
                    : "border-white/15 bg-[#050507] text-[#F5F0E6]/80 hover:border-white/50 hover:text-white"
                }`}
              >
                <span>All</span>
                <span
                  className={
                    selectedCategory === "ALL"
                      ? "text-black/70"
                      : "text-[#F5F0E6]/50"
                  }
                >
                  {stats.totalWorkflows}
                </span>
              </button>

              {orderedCategories.map((cat) => {
                const Icon = getCategoryIcon(cat);
                const active = selectedCategory === cat;
                const count = categoryCounts.get(cat) ?? 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectApp(cat)}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-2 border px-3 py-2 font-mono-label text-[9px] uppercase tracking-[0.12em] transition-colors duration-150 ${
                      active
                        ? "border-white bg-white text-black"
                        : "border-white/15 bg-[#050507] text-[#F5F0E6]/80 hover:border-white/50 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{cat}</span>
                    <span
                      className={active ? "text-black/70" : "text-[#F5F0E6]/50"}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>

            <span className="hidden shrink-0 border-l border-white/10 pl-3 font-mono-label text-[9px] uppercase tracking-[0.14em] text-[#F5F0E6]/65 md:inline">
              {totalMatches} shown
            </span>
          </div>
        </div>

        {/* Main Section-by-Section Overlapping Sticky Deck */}
        <main id="first-app" className="scroll-mt-16 w-full">
          {sections.length === 0 ? (
            <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-6 lg:px-10">
              <div className="border border-white/15 bg-[#050507] p-12 text-center">
                <p className="font-display text-3xl uppercase text-white">
                  NO MATCHING AUTOMATIONS
                </p>
                <p className="mt-2 text-sm text-[#F5F0E6]/70">
                  Nothing matched &ldquo;{debouncedQuery.trim()}&rdquo;. Suggest it and we can build it custom.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => openSuggestPopup(query)}
                    className="cursor-pointer border border-white bg-white px-6 py-3 editorial-index text-[10px] font-medium text-black transition-colors duration-150 hover:bg-[#F5F0E6]"
                  >
                    SUGGEST CUSTOM AUTOMATION →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setSelectedCategory("ALL");
                    }}
                    className="cursor-pointer border border-white/20 bg-transparent px-6 py-3 editorial-index text-[10px] text-[#F5F0E6] transition-colors duration-150 hover:border-white hover:text-white"
                  >
                    RESET SEARCH
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full">
              {sections.map((section, sectionIdx) => {
                const Icon = getCategoryIcon(section.category);
                const isExpanded =
                  expandedSections.has(section.slug) ||
                  Boolean(debouncedQuery.trim());
                const visibleItems = isExpanded
                  ? section.items
                  : section.items.slice(0, DEFAULT_VISIBLE_PER_SECTION);
                const hasMore =
                  section.items.length > DEFAULT_VISIBLE_PER_SECTION &&
                  !debouncedQuery.trim();
                const isEven = sectionIdx % 2 === 0;
                const bgHex = isEven ? "#050507" : "#0A0B0F";
                const stickyTopPx = 64 + Math.min(sectionIdx, 6) * 4;

                return (
                  <section
                    key={section.slug}
                    id={`app-${section.slug}`}
                    style={{
                      zIndex: 10 + sectionIdx,
                      backgroundColor: bgHex,
                      top: !isExpanded ? `${stickyTopPx}px` : undefined,
                    }}
                    className={`auto-section-cv scroll-mt-16 w-full border-t border-white/15 px-5 py-8 sm:px-6 sm:py-10 lg:px-10 ${
                      !isExpanded
                        ? "relative md:sticky md:min-h-[calc(100vh-4rem)]"
                        : "relative"
                    }`}
                  >
                    <div className="mx-auto max-w-[1440px]">
                      {/* Section Header: Left index + title + count, Right prominent monochrome App Icon */}
                      <div
                        style={{ backgroundColor: bgHex }}
                        className={`mb-7 flex items-start justify-between gap-4 border-b border-white/15 pb-5 ${
                          isExpanded ? "sticky top-16 z-20 -mx-5 px-5 pt-4 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10" : ""
                        }`}
                      >
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono-label text-[11px] font-medium tracking-[0.16em] text-white">
                              {section.indexLabel}
                            </span>
                            <span className="text-[#F5F0E6]/35">—</span>
                            <span className="border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono-label text-[9px] uppercase tracking-[0.14em] text-[#F5F0E6]/75">
                              {section.items.length} Workflows
                            </span>
                          </div>
                          <h2 className="font-display text-3xl font-bold uppercase tracking-[0.02em] text-white sm:text-4xl lg:text-5xl">
                            {section.category}
                          </h2>
                          <p className="max-w-2xl text-sm text-[#F5F0E6]/70">
                            {section.meta.tagline}
                          </p>
                        </div>

                        <div
                          aria-hidden="true"
                          className="flex h-12 w-12 shrink-0 items-center justify-center border border-white/15 bg-white/5 text-white sm:h-16 sm:w-16"
                        >
                          <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
                        </div>
                      </div>

                      {/* Automations as sleek sharp-edged interactive Tabs */}
                      <div
                        role="list"
                        aria-label={`${section.category} automations`}
                        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
                      >
                        {visibleItems.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            role="listitem"
                            onClick={() => setActiveItem(item)}
                            className="auto-card-cv group flex h-full cursor-pointer flex-col justify-between border border-white/10 bg-[#000000] px-4 py-4 text-left transition-colors duration-150 hover:border-white/60 hover:bg-white/5 focus-visible:border-white focus-visible:outline-none sm:px-5"
                          >
                            <div className="mb-3 flex items-center justify-between gap-2">
                              <span className="font-mono-label text-[9px] uppercase tracking-[0.14em] text-[#F5F0E6]/60">
                                {item.id}
                              </span>
                              <span className="font-mono-label text-[9px] uppercase tracking-[0.1em] text-[#F5F0E6]/50">
                                {buildTabTag(item)}
                              </span>
                            </div>

                            <div className="flex items-end justify-between gap-3">
                              <h3 className="font-display line-clamp-2 text-base font-bold uppercase leading-[1.2] tracking-[0.02em] text-white sm:text-lg">
                                {item.name}
                              </h3>
                              <ArrowRight
                                className="mb-0.5 h-4 w-4 shrink-0 text-white/40 transition-colors duration-150 group-hover:text-white"
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* Bold Monochrome Expand CTA */}
                      {hasMore && (
                        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
                          <span className="font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#F5F0E6]/55">
                            Showing {visibleItems.length} of {section.items.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleExpandSection(section.slug)}
                            className="inline-flex cursor-pointer items-center gap-2 border border-white bg-white px-6 py-3 editorial-index text-[10px] font-medium text-black transition-colors duration-150 hover:bg-[#F5F0E6]"
                          >
                            {isExpanded
                              ? "Collapse section ↑"
                              : "You must have to see →"}
                          </button>
                        </div>
                      )}
                    </div>
                  </section>
                );
              })}

              {/* Bottom Custom Build CTA Sheet */}
              <div
                style={{ zIndex: 10 + sections.length + 1 }}
                className="relative border-t border-white/15 bg-[#000000] px-5 py-16 sm:px-6 lg:px-10"
              >
                <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-5 border border-white/15 bg-[#050507] p-8 sm:flex-row sm:items-center">
                  <div>
                    <p className="editorial-index mb-2 text-[#F5F0E6]/65">
                      ■ CUSTOM BUILD
                    </p>
                    <h2 className="font-display text-3xl font-bold uppercase text-white">
                      DON&apos;T SEE YOUR WORKFLOW?
                    </h2>
                    <p className="mt-1 text-sm text-[#F5F0E6]/70">
                      Describe your stack and we&apos;ll scope a custom automation.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openSuggestPopup(query)}
                    className="shrink-0 cursor-pointer border border-white bg-white px-6 py-3.5 editorial-index text-[10px] font-medium text-black transition-colors duration-150 hover:bg-[#F5F0E6]"
                  >
                    SUGGEST CUSTOM AUTOMATION →
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Centered Pop-Up Modal (replaces side drawer — 2-col details + 1-col Contact Us panel) */}
        <AnimatePresence>
          {activeItem && (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby="automation-modal-title"
            >
              {/* Dark solid scrim (no heavy blur) */}
              <motion.button
                type="button"
                aria-label="Close automation modal"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                onClick={() => setActiveItem(null)}
                className="absolute inset-0 cursor-pointer bg-black/80"
              />

              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 8 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="relative z-10 max-h-[90vh] w-full max-w-4xl overflow-y-auto border border-white/20 bg-[#050507] text-white"
              >
                {/* Top Close Bar */}
                <button
                  type="button"
                  onClick={() => setActiveItem(null)}
                  aria-label="Close popup"
                  className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-white/20 bg-[#000000] text-white transition-colors duration-150 hover:border-white hover:bg-white hover:text-black"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>

                <div className="grid grid-cols-1 md:grid-cols-3">
                  {/* Left / Main (2 Columns): Automation Details */}
                  <div className="space-y-6 p-6 pr-14 sm:p-8 sm:pr-16 md:col-span-2 md:pr-8">
                    <div className="flex items-center gap-3">
                      <div
                        aria-hidden="true"
                        className="flex h-11 w-11 shrink-0 items-center justify-center border border-white/15 bg-white/5 text-white"
                      >
                        {createElement(getCategoryIcon(activeItem.category), {
                          className: "h-5 w-5",
                        })}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-label text-[10px] tracking-[0.14em] text-white">
                            {activeItem.id}
                          </span>
                          <span className="text-[#F5F0E6]/35">·</span>
                          <span className="font-mono-label text-[10px] uppercase tracking-[0.12em] text-[#F5F0E6]/75">
                            {activeItem.category}
                          </span>
                        </div>
                        <p className="font-mono-label text-[9px] uppercase tracking-[0.14em] text-[#F5F0E6]/50">
                          {activeItem.author} · {activeItem.brand}
                        </p>
                      </div>
                    </div>

                    <h2
                      id="automation-modal-title"
                      className="font-display text-2xl font-bold uppercase leading-[1.12] tracking-[0.02em] text-white sm:text-3xl"
                    >
                      {activeItem.name}
                    </h2>

                    <p className="text-sm leading-[1.7] text-[#F5F0E6]/85 sm:text-[15px]">
                      {buildOverviewText(activeItem)}
                    </p>

                    {/* Tools / Nodes Used */}
                    <div className="space-y-3 border-t border-white/10 pt-5">
                      <div className="flex items-center justify-between editorial-index text-[10px]">
                        <span className="text-[#F5F0E6]/65">
                          ■ TRIGGERS &amp; COMPLEXITY
                        </span>
                        <span className="text-white">
                          {activeItem.nodes} NODES
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden border border-white/10 bg-[#0A0B0F]">
                        <div
                          className="h-full bg-white"
                          style={{ width: `${modalComplexityPct}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {activeItem.triggers.map((trigger) => (
                          <span
                            key={trigger}
                            className="border border-white/20 bg-white/5 px-3 py-1 font-mono-label text-[10px] uppercase tracking-[0.12em] text-[#F5F0E6]"
                          >
                            {trigger}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Use-case Highlights */}
                    <div className="space-y-2.5 border-t border-white/10 pt-5">
                      <p className="editorial-index text-[10px] text-[#F5F0E6]/65">
                        ■ USE-CASE HIGHLIGHTS
                      </p>
                      <ul className="space-y-2 text-sm text-[#F5F0E6]/80">
                        {buildUseCaseHighlights(activeItem).map((point) => (
                          <li key={point} className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className="mt-2 block h-1.5 w-1.5 shrink-0 bg-white"
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Right Side (1 Column): Contact Us Panel */}
                  <div className="flex flex-col justify-between gap-6 border-t border-white/10 bg-[#0A0B0F] p-6 sm:p-8 md:col-span-1 md:border-l md:border-t-0 md:pt-16">
                    <div className="space-y-4">
                      <p className="editorial-index text-[10px] text-[#F5F0E6]/65">
                        ■ CONTACT US
                      </p>
                      <h3 className="font-display text-2xl font-bold uppercase leading-[1.1] text-white">
                        WANT THIS BUILT?
                      </h3>
                      <p className="text-sm leading-[1.6] text-[#F5F0E6]/75">
                        Deploy this automation tailored to your apps, credentials, and team approvals.
                      </p>

                      <div className="space-y-2 border-t border-white/10 pt-4">
                        <div className="flex items-center gap-2 font-mono-label text-[10px] uppercase tracking-[0.12em] text-white">
                          <span
                            aria-hidden="true"
                            className="inline-block h-2 w-2 bg-white"
                          />
                          Available for Custom Builds
                        </div>
                        <p className="font-mono-label text-[10px] uppercase tracking-[0.1em] text-[#F5F0E6]/60">
                          TRUV Tech &amp; Consultancy · Kanpur, IN
                        </p>
                        <div className="flex items-start gap-2 pt-1 text-xs text-[#F5F0E6]/65">
                          <Lock
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white"
                            aria-hidden="true"
                          />
                          <span>Private library — custom deployment on request.</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <Link
                        href={`/contact?ref=${encodeURIComponent(activeItem.id)}&workflow=${encodeURIComponent(activeItem.name)}`}
                        className="inline-flex w-full items-center justify-center gap-2 border border-white bg-white px-4 py-3 editorial-index text-[10px] font-medium text-black transition-colors duration-150 hover:bg-[#F5F0E6]"
                      >
                        CONTACT US
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openCallbackForItem(activeItem)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-white/25 bg-transparent px-4 py-3 editorial-index text-[10px] text-[#F5F0E6] transition-colors duration-150 hover:border-white hover:bg-white hover:text-black"
                      >
                        <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                        DROP YOUR NUMBER
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Floating Side "Drop Your Number" Trigger Button */}
        <button
          type="button"
          onClick={() => {
            setCallbackState({ status: "idle" });
            setCallbackOpen((prev) => !prev);
          }}
          aria-expanded={callbackOpen}
          className="popup-pill fixed bottom-6 right-5 z-[65] inline-flex cursor-pointer items-center gap-2.5 border border-white/25 bg-[#0A0B0F] px-5 py-3 editorial-index text-[10px] font-medium text-white transition-colors duration-150 hover:border-white hover:bg-white hover:text-black"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{callbackOpen ? "CLOSE" : "DROP YOUR NUMBER"}</span>
        </button>

        {/* Centered Callback / Suggest Custom Automation Modal */}
        <AnimatePresence>
          {callbackOpen && (
            <div
              className="fixed inset-0 z-[105] flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Request a callback"
            >
              <motion.button
                type="button"
                aria-label="Close callback popup"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                onClick={() => setCallbackOpen(false)}
                className="absolute inset-0 cursor-pointer bg-black/80"
              />

              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="relative z-10 w-full max-w-md border border-white/20 bg-[#050507] p-6"
              >
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <p className="inline-flex items-center gap-1.5 editorial-index text-[9px] text-[#F5F0E6]/70">
                      <Sparkles className="h-3 w-3 text-white" aria-hidden="true" />
                      {suggestMode ? "CUSTOM REQUEST" : "QUICK CALLBACK"}
                    </p>
                    <h3 className="font-display mt-1 text-2xl font-bold uppercase text-white">
                      {suggestMode ? "SUGGEST AUTOMATION" : "DROP YOUR NUMBER"}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCallbackOpen(false)}
                    aria-label="Close callback popup"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 text-white/80 hover:border-white hover:bg-white hover:text-black"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {callbackWorkflow && (
                  <div className="mt-3 flex items-start justify-between gap-2 border border-white/20 bg-white/5 px-3 py-2">
                    <p className="font-mono-label text-[10px] leading-snug text-[#F5F0E6]">
                      Interested in: {callbackWorkflow.id} — {callbackWorkflow.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => setCallbackWorkflow(null)}
                      aria-label="Clear selected workflow"
                      className="cursor-pointer text-[#F5F0E6]/70 hover:text-white"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {callbackState.status === "success" ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <div className="flex h-12 w-12 items-center justify-center border border-white bg-white text-black">
                      <Check className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <p className="font-display text-xl uppercase text-white">
                      REQUEST RECEIVED
                    </p>
                    <p className="text-xs text-[#F5F0E6]/75">
                      {callbackState.message}
                    </p>
                  </div>
                ) : (
                  <form
                    onSubmit={handleCallbackSubmit}
                    className="mt-4 space-y-3"
                    noValidate
                  >
                    <div className="hidden" aria-hidden="true">
                      <label htmlFor="cb-website">Website</label>
                      <input
                        id="cb-website"
                        name="website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={leadWebsite}
                        onChange={(e) => setLeadWebsite(e.target.value)}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cb-name"
                        className="font-mono-label mb-1 block text-[9px] uppercase tracking-[0.16em] text-[#F5F0E6]/80"
                      >
                        YOUR NAME *
                      </label>
                      <input
                        id="cb-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        placeholder="Full name"
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                        className="w-full border border-white/15 bg-[#000000] px-3 py-2.5 text-xs text-white placeholder:text-[#F5F0E6]/35 outline-none focus:border-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cb-phone"
                        className="font-mono-label mb-1 block text-[9px] uppercase tracking-[0.16em] text-[#F5F0E6]/80"
                      >
                        WHATSAPP / PHONE *
                      </label>
                      <input
                        id="cb-phone"
                        type="tel"
                        required
                        maxLength={25}
                        placeholder="+91 98XXX XXXXX"
                        value={leadPhone}
                        onChange={(e) => setLeadPhone(e.target.value)}
                        className="w-full border border-white/15 bg-[#000000] px-3 py-2.5 text-xs text-white placeholder:text-[#F5F0E6]/35 outline-none focus:border-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cb-email"
                        className="font-mono-label mb-1 block text-[9px] uppercase tracking-[0.16em] text-[#F5F0E6]/80"
                      >
                        EMAIL *
                      </label>
                      <input
                        id="cb-email"
                        type="email"
                        required
                        maxLength={254}
                        placeholder="you@company.com"
                        value={leadEmail}
                        onChange={(e) => setLeadEmail(e.target.value)}
                        className="w-full border border-white/15 bg-[#000000] px-3 py-2.5 text-xs text-white placeholder:text-[#F5F0E6]/35 outline-none focus:border-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cb-note"
                        className="font-mono-label mb-1 block text-[9px] uppercase tracking-[0.16em] text-[#F5F0E6]/80"
                      >
                        QUICK NOTE (OPTIONAL)
                      </label>
                      <textarea
                        id="cb-note"
                        rows={2}
                        maxLength={1000}
                        placeholder="Describe the automation or tool..."
                        value={leadNote}
                        onChange={(e) => setLeadNote(e.target.value)}
                        className="w-full border border-white/15 bg-[#000000] px-3 py-2 text-xs text-white placeholder:text-[#F5F0E6]/35 outline-none focus:border-white"
                      />
                    </div>

                    {callbackState.status === "error" && (
                      <p
                        role="alert"
                        className="border border-white/30 bg-white/5 px-3 py-2 font-mono-label text-[10px] text-[#F5F0E6]"
                      >
                        {callbackState.message}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={callbackState.status === "submitting"}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-white bg-white px-4 py-3 editorial-index text-[10px] font-medium text-black transition-colors duration-150 hover:bg-[#F5F0E6] disabled:opacity-60"
                    >
                      {callbackState.status === "submitting"
                        ? "SENDING..."
                        : "SEND REQUEST"}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </form>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
