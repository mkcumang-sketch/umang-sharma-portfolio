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

type SortOption = "nodes-desc" | "name-asc" | "id-asc";

const BATCH_SIZE = 36;

type CallbackState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

const CATEGORY_PURPOSE = new Map<string, string>([
  ["Email Automation", "Inbox triage, classification, draft generation, and approval-gated replies."],
  ["WhatsApp", "Lead capture, qualification bots, automated replies, and follow-up flows."],
  ["OpenAI & LLMs", "Prompt orchestration, structured output parsing, memory, and agent routing."],
  ["AI Research & RAG", "Vector retrieval, scraping, semantic ranking, and citation-backed assistants."],
  ["Telegram", "Bot commands, voice/image assistants, real-time alerts, and RAG chat."],
  ["Google Drive & Sheets", "Spreadsheet sync, lead logs, reporting pipelines, and document automation."],
  ["PDF & Document Processing", "OCR extraction, invoice parsing, PII scrubbing, and branded PDF generation."],
  ["DevOps", "Uptime monitoring, disk watchdogs, Docker control, and execution diagnostics."],
  ["Security & AI Guardrails", "HMAC webhook guards, read-only SQL checks, invoice math, and PII scrubbing."],
  ["Integrations & Ops", "Cross-platform API sync, approvals, CRM routing, and back-office automation."],
  ["Slack", "Slash-command bots, security alerts, ticketing triage, and team KB chat."],
  ["Notion", "Knowledge-base assistants, page syncing, research logs, and vector indexing."],
  ["Airtable", "AI base chat, job intake, meeting summaries, and HubSpot/Obsidian bridges."],
  ["Database & Storage", "Conversational SQL, schema-only querying, Supabase, and MongoDB agents."],
  ["Social Media", "Multi-platform repurposing, trend digests, DM agents, and banner automation."],
  ["WordPress", "Automated drafting, tagging, categorization, and RAG content chatbots."],
  ["Forms & Surveys", "Interactive intake interviews, lead qualification, and automated routing."],
  ["HR & Recruitment", "CV screening, helpdesk assistants, policy Q&A, and hiring evaluations."],
  ["Discord", "AI bots, scheduled feeds, video summaries, and community notifications."],
  ["AI & Media", "Automated image generation, visual enrichment, and creative media pipelines."],
]);

function buildOverviewText(item: AutomationItem): string {
  const cleanTitle = item.name.replace(/^TRUV\s*—\s*/i, "").trim();
  const purpose =
    CATEGORY_PURPOSE.get(item.category) ??
    "Connects triggers, transformation logic, and downstream integrations into a repeatable flow.";
  const tier =
    item.nodes >= 40
      ? "multi-branch enterprise orchestration"
      : item.nodes >= 18
        ? "multi-step production workflow"
        : "focused modular pipeline";
  return `${cleanTitle} is a ${tier} (${item.nodes} nodes) triggered via ${item.triggers.join(", ")}. ${purpose}`;
}

export function AutomationsCatalog({
  items,
  categories,
  triggers,
  stats,
}: {
  items: readonly AutomationItem[];
  categories: readonly string[];
  triggers: readonly string[];
  stats: AutomationStats;
}) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedTrigger, setSelectedTrigger] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("nodes-desc");
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  // Slide-over Detail Drawer
  const [activeItem, setActiveItem] = useState<AutomationItem | null>(null);

  // Floating "Drop Your Number" Popup state
  const [callbackOpen, setCallbackOpen] = useState(false);
  const [callbackWorkflow, setCallbackWorkflow] = useState<AutomationItem | null>(null);
  const [suggestMode, setSuggestMode] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadNote, setLeadNote] = useState("");
  const [leadWebsite, setLeadWebsite] = useState(""); // honeypot
  const [callbackState, setCallbackState] = useState<CallbackState>({ status: "idle" });

  // Top glowing Cherry Red scroll progress bar
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  // Apply slim Cherry Red scrollbar to the document while on /automations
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
    if (activeItem) {
      document.body.style.overflow = "hidden";
    }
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

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const matched = items.filter((item) => {
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) return false;
      if (selectedTrigger !== "ALL" && !item.triggers.includes(selectedTrigger)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.triggers.some((t) => t.toLowerCase().includes(q))
      );
    });

    const sorted = [...matched];
    sorted.sort((a, b) => {
      if (sortBy === "nodes-desc") return b.nodes - a.nodes || a.name.localeCompare(b.name);
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      return a.id.localeCompare(b.id);
    });
    return sorted;
  }, [items, debouncedQuery, selectedCategory, selectedTrigger, sortBy]);

  const displayed = filtered.slice(0, visibleCount);
  const remaining = Math.max(0, filtered.length - displayed.length);

  function resetPagination() {
    setVisibleCount(BATCH_SIZE);
  }

  function openCallbackForItem(item: AutomationItem) {
    setSuggestMode(false);
    setCallbackWorkflow(item);
    setActiveItem(null);
    setCallbackState({ status: "idle" });
    setCallbackOpen(true);
  }

  function openSuggestToolPopup() {
    setCallbackWorkflow(null);
    setSuggestMode(true);
    setLeadNote((prev) => (prev.trim() ? prev : "Tool Suggestion: "));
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
          : `Tool Suggestion: ${trimmedNote || "Custom automation requested from /automations."}`
        : trimmedNote.length >= 10
          ? `Callback request from Automations catalog. Note: ${trimmedNote}`
          : "Callback request from the Automations catalog for custom deployment.";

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
        message: "Callback requested! Umang will reach out shortly.",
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
      <div className="automations-scroll relative min-h-screen w-full overflow-x-clip bg-[#030306] text-white">
        {/* Top glowing Cherry Red scroll progress bar */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="pointer-events-none fixed left-0 right-0 top-0 z-[85] h-[2px] origin-left bg-gradient-to-r from-[#C41E3A] via-[#E11D48] to-[#F5F0E6] shadow-[0_0_12px_rgba(225,29,72,0.6)] will-change-transform"
        />

        {/* Sticky Minimal Header & Category Filter Bar */}
        <header className="sticky top-0 z-[70] border-b border-white/10 bg-[#030306]/92 px-5 py-3.5 backdrop-blur-md sm:px-6 lg:px-10">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Left: Back + Title + Compact Counter */}
              <div className="flex items-center gap-3">
                <Link
                  href="/"
                  aria-label="Back to home"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-white/10 bg-[#07090F] text-[#F5F0E6] transition-colors duration-150 hover:border-[#C41E3A]/60 hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-xl font-bold uppercase tracking-[0.03em] text-white sm:text-2xl">
                    AUTOMATIONS
                  </h1>
                  <span className="hidden border border-white/10 bg-[#07090F] px-2.5 py-1 font-mono-label text-[9px] uppercase tracking-[0.14em] text-[#F5F0E6]/75 sm:inline-flex">
                    {stats.totalWorkflows} Systems · {stats.totalNodes.toLocaleString()} Nodes
                  </span>
                </div>
              </div>

              {/* Center: Lightweight Instant Search */}
              <div className="relative order-3 w-full md:order-2 md:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#F5F0E6]/50"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    resetPagination();
                  }}
                  placeholder="Search name, tool, trigger, or ID..."
                  aria-label="Search automations"
                  className="w-full border border-white/10 bg-[#07090F] py-2 pl-9 pr-9 text-xs text-white placeholder:text-[#F5F0E6]/40 outline-none transition-colors duration-150 focus:border-[#E11D48] sm:text-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      resetPagination();
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#F5F0E6]/60 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Right: Trigger + Sort */}
              <div className="order-2 flex items-center gap-2 md:order-3">
                <select
                  value={selectedTrigger}
                  onChange={(e) => {
                    setSelectedTrigger(e.target.value);
                    resetPagination();
                  }}
                  aria-label="Filter by trigger"
                  className="hidden border border-white/10 bg-[#07090F] px-2.5 py-2 font-mono-label text-[10px] uppercase tracking-[0.1em] text-[#F5F0E6] outline-none focus:border-[#E11D48] sm:block"
                >
                  <option value="ALL">All Triggers</option>
                  {triggers.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value as SortOption);
                    resetPagination();
                  }}
                  aria-label="Sort automations"
                  className="border border-white/10 bg-[#07090F] px-2.5 py-2 font-mono-label text-[10px] uppercase tracking-[0.1em] text-[#F5F0E6] outline-none focus:border-[#E11D48]"
                >
                  <option value="nodes-desc">Most Complex</option>
                  <option value="name-asc">A–Z</option>
                  <option value="id-asc">ID</option>
                </select>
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
                onClick={() => {
                  setSelectedCategory("ALL");
                  resetPagination();
                }}
                className={`shrink-0 cursor-pointer border px-3 py-1.5 font-mono-label text-[9px] uppercase tracking-[0.14em] transition-colors duration-150 ${
                  selectedCategory === "ALL"
                    ? "border-[#C41E3A] bg-[#C41E3A] text-white"
                    : "border-white/10 bg-[#07090F] text-[#F5F0E6]/70 hover:border-[#C41E3A]/60 hover:text-white"
                }`}
              >
                All ({stats.totalWorkflows})
              </button>
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                const count = categoryCounts.get(cat) ?? 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedCategory(cat);
                      resetPagination();
                    }}
                    className={`shrink-0 cursor-pointer border px-3 py-1.5 font-mono-label text-[9px] uppercase tracking-[0.14em] transition-colors duration-150 ${
                      active
                        ? "border-[#C41E3A] bg-[#C41E3A] text-white"
                        : "border-white/10 bg-[#07090F] text-[#F5F0E6]/70 hover:border-[#C41E3A]/60 hover:text-white"
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </nav>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto max-w-[1440px] px-5 pt-10 pb-20 sm:px-6 lg:px-10">
          {/* Compact Hero Summary Strip */}
          <div className="mb-8 flex flex-col justify-between gap-6 border border-white/10 bg-[#07090F] p-6 sm:flex-row sm:items-end md:p-8">
            <div className="space-y-2">
              <p className="editorial-index text-[#E11D48]">
                ■ EDITORIAL INDEX · {stats.categoriesCount} CATEGORIES
              </p>
              <h2 className="font-display text-3xl font-bold uppercase tracking-[0.02em] text-white sm:text-5xl">
                {stats.totalWorkflows} SYSTEMS · {stats.totalNodes.toLocaleString()} NODES
              </h2>
              <p className="text-sm text-[#F5F0E6]/70">
                Private library —{" "}
                <Link
                  href="/contact"
                  className="text-white underline underline-offset-4 hover:text-[#E11D48]"
                >
                  contact
                </Link>{" "}
                for custom deployment.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#F5F0E6]/60">
                {displayed.length} of {filtered.length} shown
              </span>
              <button
                type="button"
                onClick={openSuggestToolPopup}
                className="cursor-pointer border border-[#C41E3A]/60 bg-[#22060B] px-4 py-2 editorial-index text-[10px] text-[#F5F0E6] transition-colors duration-150 hover:bg-[#C41E3A] hover:text-white"
              >
                SUGGEST A TOOL →
              </button>
            </div>
          </div>

          {/* Fast 3-Column Editorial Bento Grid (36 cards per batch) */}
          {displayed.length === 0 ? (
            <div className="border border-white/10 bg-[#07090F] p-12 text-center">
              <p className="font-display text-2xl uppercase text-white">
                NO MATCHING AUTOMATIONS
              </p>
              <p className="mt-2 text-sm text-[#F5F0E6]/70">
                Try another keyword or clear your category/trigger filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedCategory("ALL");
                  setSelectedTrigger("ALL");
                  resetPagination();
                }}
                className="mt-6 cursor-pointer border border-[#C41E3A] bg-[#C41E3A] px-5 py-2.5 editorial-index text-[10px] text-white transition-colors duration-150 hover:bg-[#E11D48]"
              >
                RESET FILTERS
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {displayed.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveItem(item)}
                  className="auto-card-cv group flex h-full cursor-pointer flex-col justify-between border border-white/10 bg-[#07090F] p-5 text-left transition-colors duration-150 hover:border-[#C41E3A]/60 hover:bg-[#0A0B0F] focus-visible:border-[#E11D48] focus-visible:outline-none"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-label text-[10px] uppercase tracking-[0.12em] text-[#F5F0E6]/60">
                        {item.category}
                      </span>
                      <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#E11D48]">
                        {item.id}
                      </span>
                    </div>

                    <h3 className="font-display mt-3 line-clamp-2 text-xl font-bold uppercase leading-[1.15] tracking-[0.02em] text-white">
                      {item.name}
                    </h3>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="border border-white/10 bg-[#030306] px-2 py-0.5 font-mono-label text-[9px] uppercase tracking-[0.1em] text-[#F5F0E6]">
                        {item.nodes}n
                      </span>
                      {item.triggers.slice(0, 2).map((trigger) => (
                        <span
                          key={trigger}
                          className="border border-white/10 bg-[#030306] px-2 py-0.5 font-mono-label text-[9px] uppercase tracking-[0.1em] text-[#F5F0E6]/70"
                        >
                          {trigger}
                        </span>
                      ))}
                    </div>

                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#E11D48] opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Load More Pagination */}
          {remaining > 0 && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + BATCH_SIZE)}
                className="cursor-pointer border border-[#C41E3A]/60 bg-[#22060B] px-8 py-3.5 editorial-index text-[11px] font-medium text-white transition-colors duration-150 hover:border-[#C41E3A] hover:bg-[#C41E3A]"
              >
                LOAD MORE AUTOMATIONS ({remaining} REMAINING)
              </button>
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
                transition={{ duration: 0.18 }}
                onClick={() => setActiveItem(null)}
                className="absolute inset-0 cursor-pointer bg-black/75 backdrop-blur-sm"
              />

              <motion.aside
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", stiffness: 300, damping: 32 }}
                className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-white/15 bg-[#07090F] p-6 sm:p-10"
              >
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="editorial-index text-[10px] text-[#E11D48]">
                        {activeItem.id}
                      </span>
                      <span className="border border-white/10 bg-[#030306] px-2.5 py-0.5 editorial-index text-[9px] text-[#F5F0E6]">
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
                    className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-white/15 text-white transition-colors duration-150 hover:border-[#C41E3A] hover:bg-[#C41E3A]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex-1 space-y-8 py-8">
                  {/* Nodes count + Complexity bar */}
                  <div>
                    <div className="mb-2 flex items-center justify-between editorial-index text-[10px]">
                      <span className="text-[#F5F0E6]/65">
                        ENGINEERED COMPLEXITY
                      </span>
                      <span className="text-white">{activeItem.nodes} NODES</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden border border-white/10 bg-[#030306]">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: drawerComplexityPct / 100 }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        className="h-full origin-left bg-gradient-to-r from-[#C41E3A] via-[#E11D48] to-[#F5F0E6]"
                      />
                    </div>
                  </div>

                  {/* Trigger Flow */}
                  <div>
                    <p className="editorial-index mb-3 text-[10px] text-[#F5F0E6]/65">
                      ■ TRIGGER FLOW
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeItem.triggers.map((trigger) => (
                        <span
                          key={trigger}
                          className="border border-[#C41E3A]/40 bg-[#22060B] px-3 py-1.5 font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#F5F0E6]"
                        >
                          {trigger}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Overview */}
                  <div>
                    <p className="editorial-index mb-3 text-[10px] text-[#F5F0E6]/65">
                      ■ OVERVIEW
                    </p>
                    <p className="text-[15px] leading-[1.7] text-[#F5F0E6]/85 md:text-base">
                      {buildOverviewText(activeItem)}
                    </p>
                  </div>

                  {/* Attribution */}
                  <div className="border-t border-white/10 pt-5">
                    <p className="editorial-index text-[10px] text-[#F5F0E6]/60">
                      ATTRIBUTION
                    </p>
                    <p className="mt-1 font-mono-label text-xs uppercase tracking-[0.14em] text-white">
                      {activeItem.author} · {activeItem.brand}
                    </p>
                  </div>

                  {/* Private notice */}
                  <div className="flex items-start gap-3 border border-white/10 bg-[#030306] p-4">
                    <Lock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]"
                      aria-hidden="true"
                    />
                    <p className="text-xs leading-[1.65] text-[#F5F0E6]/75">
                      Private library — contact for custom deployment.
                    </p>
                  </div>
                </div>

                {/* Drawer CTA */}
                <div className="border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={() => openCallbackForItem(activeItem)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-[#C41E3A] bg-[#C41E3A] px-6 py-4 editorial-index text-[11px] font-medium text-white transition-colors duration-150 hover:bg-[#E11D48]"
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
          className="popup-pill fixed bottom-6 right-5 z-[65] inline-flex cursor-pointer items-center gap-2.5 border border-[#C41E3A]/60 bg-[#1A0509] px-5 py-3 editorial-index text-[10px] font-medium text-white transition-colors duration-150 hover:bg-[#C41E3A]"
        >
          <PhoneCall className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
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
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="popup-glass-card fixed bottom-20 right-5 z-[90] w-[92vw] max-w-sm border border-white/15 bg-[#07090F]/95 p-5 shadow-2xl backdrop-blur-xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 editorial-index text-[9px] text-[#E11D48]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    QUICK CALLBACK
                  </p>
                  <h3 className="font-display mt-1 text-2xl font-bold uppercase text-white">
                    DROP YOUR NUMBER
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCallbackOpen(false)}
                  aria-label="Close callback popup"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 text-white/80 hover:border-[#C41E3A] hover:bg-[#C41E3A] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {suggestMode && !callbackWorkflow && (
                <div className="mt-3 flex items-start justify-between gap-2 border border-[#C41E3A]/40 bg-[#22060B] px-3 py-2">
                  <p className="font-mono-label text-[10px] leading-snug text-[#F5F0E6]">
                    Suggesting a custom tool or platform
                  </p>
                  <button
                    type="button"
                    onClick={() => setSuggestMode(false)}
                    aria-label="Clear tool suggestion mode"
                    className="cursor-pointer text-[#F5F0E6]/70 hover:text-white"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              )}

              {callbackWorkflow && (
                <div className="mt-3 flex items-start justify-between gap-2 border border-[#C41E3A]/40 bg-[#22060B] px-3 py-2">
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
                  <div className="popup-pill flex h-12 w-12 items-center justify-center border border-[#C41E3A] bg-[#22060B] text-[#E11D48]">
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
                      className="w-full border border-white/15 bg-[#030306] px-3 py-2.5 text-xs text-white placeholder:text-[#F5F0E6]/35 outline-none focus:border-[#E11D48]"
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
                      className="w-full border border-white/15 bg-[#030306] px-3 py-2.5 text-xs text-white placeholder:text-[#F5F0E6]/35 outline-none focus:border-[#E11D48]"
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
                      className="w-full border border-white/15 bg-[#030306] px-3 py-2.5 text-xs text-white placeholder:text-[#F5F0E6]/35 outline-none focus:border-[#E11D48]"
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
                      placeholder="Tool, timeline, or stack details..."
                      value={leadNote}
                      onChange={(e) => setLeadNote(e.target.value)}
                      className="w-full border border-white/15 bg-[#030306] px-3 py-2 text-xs text-white placeholder:text-[#F5F0E6]/35 outline-none focus:border-[#E11D48]"
                    />
                  </div>

                  {callbackState.status === "error" && (
                    <p
                      role="alert"
                      className="border border-[#C41E3A]/60 bg-[#22060B] px-3 py-2 font-mono-label text-[10px] text-[#F5F0E6]"
                    >
                      {callbackState.message}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={callbackState.status === "submitting"}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-[#C41E3A] bg-[#C41E3A] px-4 py-3 editorial-index text-[10px] font-medium text-white transition-colors duration-150 hover:bg-[#E11D48] disabled:opacity-60"
                  >
                    {callbackState.status === "submitting"
                      ? "SENDING..."
                      : "REQUEST CALLBACK"}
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
