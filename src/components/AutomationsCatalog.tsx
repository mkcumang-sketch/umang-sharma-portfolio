"use client";

import { useEffect, useMemo, useState } from "react";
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

const DEFAULT_VISIBLE_PER_SECTION = 9;

function buildOverviewText(item: AutomationItem): string {
  const cleanTitle = item.name.replace(/^TRUV\s*—\s*/i, "").trim();
  const meta = getCategoryMeta(item.category);
  const tier =
    item.nodes >= 40
      ? "multi-branch enterprise orchestration"
      : item.nodes >= 18
        ? "multi-step production workflow"
        : "focused modular pipeline";
  return `${cleanTitle} is a ${tier} (${item.nodes} nodes) triggered via ${item.triggers.join(", ")}. ${meta.tagline}`;
}

function buildOneLineSummary(item: AutomationItem): string {
  const triggerText = item.triggers.slice(0, 2).join(" · ");
  return `${item.nodes} nodes · ${triggerText}`;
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
  const orderedCategories = useMemo(() => orderCategories(categories), [categories]);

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
  const [expandedSections, setExpandedSections] = useState<Set<string>>(() => new Set());

  // Slide-over Detail Drawer
  const [activeItem, setActiveItem] = useState<AutomationItem | null>(null);

  // Floating "Drop Your Number" / Suggest Popup state
  const [callbackOpen, setCallbackOpen] = useState(initialSuggest);
  const [callbackWorkflow, setCallbackWorkflow] = useState<AutomationItem | null>(null);
  const [suggestMode, setSuggestMode] = useState(initialSuggest);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadNote, setLeadNote] = useState(
    initialSuggest && initialQuery ? `Custom automation request: ${initialQuery}` : "",
  );
  const [leadWebsite, setLeadWebsite] = useState(""); // honeypot
  const [callbackState, setCallbackState] = useState<CallbackState>({ status: "idle" });

  // Top solid white scroll progress bar
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  // Apply slim monochrome scrollbar to the viewport while on /automations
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

  // Close drawer/popup on Escape
  useEffect(() => {
    if (!activeItem && !callbackOpen) return;
    if (activeItem) document.body.style.overflow = "hidden";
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

  // Group filtered items section-wise in clean canonical order
  const sections = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const buckets = new Map<string, AutomationItem[]>();

    for (const item of items) {
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) continue;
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
  }, [items, orderedCategories, debouncedQuery, selectedCategory]);

  const totalMatches = useMemo(
    () => sections.reduce((sum, s) => sum + s.items.length, 0),
    [sections],
  );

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

  const drawerComplexityPct = activeItem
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

        {/* Sticky Minimal Header & Category Filter Bar (solid dark — zero heavy blur) */}
        <header className="sticky top-0 z-[70] border-b border-white/15 bg-[#030306] px-5 py-3.5 sm:px-6 lg:px-10">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Left: Back + Title + Counter */}
              <div className="flex items-center gap-3">
                <Link
                  href="/"
                  aria-label="Back to home"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-white/15 bg-[#0A0B0F] text-[#F5F0E6] transition-colors duration-150 hover:border-white hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-xl font-bold uppercase tracking-[0.03em] text-white sm:text-2xl">
                    AUTOMATIONS
                  </h1>
                  <span className="hidden border border-white/15 bg-[#0A0B0F] px-2.5 py-1 font-mono-label text-[9px] uppercase tracking-[0.14em] text-[#F5F0E6]/75 sm:inline-flex">
                    {stats.totalWorkflows} Systems · {stats.totalNodes.toLocaleString()} Nodes
                  </span>
                </div>
              </div>

              {/* Center: Instant Search Input */}
              <div className="relative order-3 w-full md:order-2 md:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#F5F0E6]/50"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search an app, tool, trigger, or workflow..."
                  aria-label="Search automations"
                  className="w-full border border-white/15 bg-[#0A0B0F] py-2 pl-9 pr-9 text-xs text-white placeholder:text-[#F5F0E6]/40 outline-none transition-colors duration-150 focus:border-white sm:text-sm"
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

              {/* Right: Live count + Suggest CTA */}
              <div className="order-2 flex items-center gap-2 md:order-3">
                <span className="font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#F5F0E6]/70">
                  {totalMatches} shown
                </span>
                <button
                  type="button"
                  onClick={() => openSuggestPopup(query)}
                  className="hidden cursor-pointer border border-white/20 bg-white/[0.06] px-3 py-1.5 editorial-index text-[9px] text-white transition-colors duration-150 hover:border-white hover:bg-white hover:text-black sm:inline-flex"
                >
                  SUGGEST
                </button>
              </div>
            </div>

            {/* Minimal Category Filter Tabs */}
            <nav
              aria-label="Filter by category"
              className="automations-scroll flex items-center gap-1.5 overflow-x-auto pb-1"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === "ALL"}
                onClick={() => setSelectedCategory("ALL")}
                className={`shrink-0 cursor-pointer border px-3 py-1.5 font-mono-label text-[9px] uppercase tracking-[0.14em] transition-colors duration-150 ${
                  selectedCategory === "ALL"
                    ? "border-white bg-white text-black"
                    : "border-white/15 bg-transparent text-[#F5F0E6]/75 hover:border-white/50 hover:text-white"
                }`}
              >
                All ({stats.totalWorkflows})
              </button>
              {orderedCategories.map((cat) => {
                const active = selectedCategory === cat;
                const count = categoryCounts.get(cat) ?? 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 cursor-pointer border px-3 py-1.5 font-mono-label text-[9px] uppercase tracking-[0.14em] transition-colors duration-150 ${
                      active
                        ? "border-white bg-white text-black"
                        : "border-white/15 bg-transparent text-[#F5F0E6]/75 hover:border-white/50 hover:text-white"
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </nav>
          </div>
        </header>

        {/* Main Section-by-Section Overlapping Sticky Deck */}
        <main className="mx-auto max-w-[1440px] px-5 pt-8 pb-20 sm:px-6 lg:px-10">
          {/* Compact Intro Notice */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-white/15 bg-[#050507] px-6 py-4">
            <p className="text-sm text-[#F5F0E6]/75">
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
              onClick={() => openSuggestPopup(query)}
              className="cursor-pointer border border-white bg-white px-4 py-2 editorial-index text-[10px] font-medium text-black transition-colors duration-150 hover:bg-[#F5F0E6]"
            >
              SUGGEST CUSTOM AUTOMATION →
            </button>
          </div>

          {sections.length === 0 ? (
            <div className="border border-white/15 bg-[#0A0B0F] p-12 text-center">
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
                  RESET FILTERS
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {sections.map((section, sectionIdx) => {
                const Icon = getCategoryIcon(section.category);
                const isExpanded =
                  expandedSections.has(section.slug) ||
                  Boolean(debouncedQuery.trim()) ||
                  selectedCategory !== "ALL";
                const visibleItems = isExpanded
                  ? section.items
                  : section.items.slice(0, DEFAULT_VISIBLE_PER_SECTION);
                const hiddenCount = Math.max(
                  0,
                  section.items.length - visibleItems.length,
                );
                const bgClass =
                  sectionIdx % 2 === 0 ? "bg-[#050507]" : "bg-[#0A0B0F]";

                return (
                  <section
                    key={section.slug}
                    id={`app-${section.slug}`}
                    style={{ zIndex: 10 + sectionIdx }}
                    className={`relative border border-t border-white/15 ${bgClass} p-6 sm:p-8 lg:p-10`}
                  >
                    {/* Pure CSS sticky header bar inside each category block */}
                    <div className="sticky top-[116px] z-10 -mx-6 -mt-6 mb-6 flex items-start justify-between gap-4 border-b border-white/15 px-6 py-5 sm:-mx-8 sm:-mt-8 sm:px-8 lg:-mx-10 lg:-mt-10 lg:px-10" style={{ backgroundColor: sectionIdx % 2 === 0 ? "#050507" : "#0A0B0F" }}>
                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono-label text-[10px] tracking-[0.16em] text-white">
                            {section.indexLabel}
                          </span>
                          <span className="text-[#F5F0E6]/35">—</span>
                          <span className="border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono-label text-[9px] uppercase tracking-[0.14em] text-[#F5F0E6]/75">
                            {section.items.length} Workflows
                          </span>
                        </div>
                        <h2 className="font-display text-2xl font-bold uppercase tracking-[0.02em] text-white sm:text-4xl">
                          {section.category}
                        </h2>
                        <p className="max-w-2xl text-sm text-[#F5F0E6]/70">
                          {section.meta.tagline}
                        </p>
                      </div>

                      {/* Right: Crisp Prominent Monochrome App Icon */}
                      <div
                        aria-hidden="true"
                        className="flex h-12 w-12 shrink-0 items-center justify-center border border-white/15 bg-white/5 text-white sm:h-14 sm:w-14"
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                    </div>

                    {/* Sharp-Edged Responsive Grid */}
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                      {visibleItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveItem(item)}
                          className="auto-card-cv group flex h-full cursor-pointer flex-col justify-between border border-white/10 bg-[#000000] p-5 text-left transition-colors duration-150 hover:border-white/50 focus-visible:border-white focus-visible:outline-none"
                        >
                          <div>
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#F5F0E6]/60">
                                {item.id}
                              </span>
                              <span className="font-mono-label text-[10px] text-[#F5F0E6]/50">
                                {item.nodes} nodes
                              </span>
                            </div>
                            <h3 className="font-display line-clamp-2 text-lg font-bold uppercase leading-[1.18] tracking-[0.02em] text-white">
                              {item.name}
                            </h3>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                            <p className="truncate font-mono-label text-[9px] uppercase tracking-[0.1em] text-[#F5F0E6]/65">
                              {buildOneLineSummary(item)}
                            </p>
                            <ArrowRight
                              className="h-4 w-4 shrink-0 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                              aria-hidden="true"
                            />
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* Expand / Collapse button when section exceeds default batch */}
                    {section.items.length > DEFAULT_VISIBLE_PER_SECTION &&
                      !debouncedQuery.trim() &&
                      selectedCategory === "ALL" && (
                        <div className="mt-6 flex justify-center">
                          <button
                            type="button"
                            onClick={() => toggleExpandSection(section.slug)}
                            className="cursor-pointer border border-white/20 bg-white/[0.04] px-6 py-2.5 editorial-index text-[10px] text-[#F5F0E6] transition-colors duration-150 hover:border-white hover:bg-white hover:text-black"
                          >
                            {isExpanded
                              ? `SHOW LESS`
                              : `SHOW ALL ${section.items.length} (+${hiddenCount} MORE)`}
                          </button>
                        </div>
                      )}
                  </section>
                );
              })}

              {/* Bottom Suggest Custom Automation CTA */}
              <div className="flex flex-col items-start justify-between gap-4 border border-white/15 bg-[#050507] p-8 sm:flex-row sm:items-center">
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
          )}
        </main>

        {/* Slide-Over Automation Detail Drawer */}
        <AnimatePresence>
          {activeItem && (
            <div
              className="fixed inset-0 z-[90] flex justify-end"
              role="dialog"
              aria-modal="true"
              aria-label={activeItem.name}
            >
              <motion.button
                type="button"
                aria-label="Close automation detail drawer"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => setActiveItem(null)}
                className="absolute inset-0 cursor-pointer bg-black/80"
              />

              <motion.aside
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", stiffness: 300, damping: 32 }}
                className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-white/15 bg-[#050507] p-6 sm:p-10"
              >
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="editorial-index text-[10px] text-white">
                        {activeItem.id}
                      </span>
                      <span className="border border-white/15 bg-[#0A0B0F] px-2.5 py-0.5 editorial-index text-[9px] text-[#F5F0E6]">
                        {activeItem.category}
                      </span>
                    </div>
                    <h2 className="font-display mt-3 text-3xl font-bold uppercase leading-[1.12] tracking-[0.02em] text-white sm:text-4xl">
                      {activeItem.name}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveItem(null)}
                    aria-label="Close drawer"
                    className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-white/15 text-white transition-colors duration-150 hover:border-white hover:bg-white hover:text-black"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex-1 space-y-8 py-8">
                  <div>
                    <div className="mb-2 flex items-center justify-between editorial-index text-[10px]">
                      <span className="text-[#F5F0E6]/65">COMPLEXITY</span>
                      <span className="text-white">{activeItem.nodes} NODES</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden border border-white/10 bg-[#0A0B0F]">
                      <div
                        className="h-full bg-white"
                        style={{ width: `${drawerComplexityPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <p className="editorial-index mb-3 text-[10px] text-[#F5F0E6]/65">
                      ■ TRIGGER FLOW
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeItem.triggers.map((trigger) => (
                        <span
                          key={trigger}
                          className="border border-white/20 bg-white/5 px-3 py-1.5 font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#F5F0E6]"
                        >
                          {trigger}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="editorial-index mb-3 text-[10px] text-[#F5F0E6]/65">
                      ■ OVERVIEW
                    </p>
                    <p className="text-[15px] leading-[1.7] text-[#F5F0E6]/85 md:text-base">
                      {buildOverviewText(activeItem)}
                    </p>
                  </div>

                  <div className="border-t border-white/10 pt-5">
                    <p className="editorial-index text-[10px] text-[#F5F0E6]/60">
                      ATTRIBUTION
                    </p>
                    <p className="mt-1 font-mono-label text-xs uppercase tracking-[0.14em] text-white">
                      {activeItem.author} · {activeItem.brand}
                    </p>
                  </div>

                  <div className="flex items-start gap-3 border border-white/10 bg-[#0A0B0F] p-4">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                    <p className="text-xs leading-[1.65] text-[#F5F0E6]/75">
                      Private library — contact for custom deployment.
                    </p>
                  </div>
                </div>

                <div className="border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={() => openCallbackForItem(activeItem)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-white bg-white px-6 py-4 editorial-index text-[11px] font-medium text-black transition-colors duration-150 hover:bg-[#F5F0E6]"
                  >
                    DROP YOUR NUMBER FOR THIS SETUP
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.aside>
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

        {/* Floating Side Callback Popup Card */}
        <AnimatePresence>
          {callbackOpen && (
            <motion.div
              role="dialog"
              aria-modal="false"
              aria-label="Request a callback"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="popup-glass-card fixed bottom-20 right-5 z-[90] w-[92vw] max-w-sm border border-white/20 bg-[#050507] p-5 shadow-2xl"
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
                  <div className="popup-pill flex h-12 w-12 items-center justify-center border border-white bg-white text-black">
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
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
