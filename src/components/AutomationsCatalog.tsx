"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Lock,
  Mail,
  PhoneCall,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { BrandIcon, resolveSocialBrand } from "@/components/BrandIcon";
import { ThemeToggle } from "@/components/portfolio/ThemeToggle";
import type { AutomationItem, AutomationStats } from "@/data/automations";
import {
  getCategoryMeta,
  orderCategories,
  slugifyAppCategory,
  type AppGroupFilter,
} from "@/lib/automation-categories";

interface SocialLink {
  label: string;
  href: string;
}

type CallbackState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

const GROUP_FILTERS: readonly AppGroupFilter[] = [
  "ALL",
  "AI & DATA",
  "MESSAGING",
  "OPS & DOCS",
  "PLATFORMS",
];

const DEFAULT_SOCIALS: readonly SocialLink[] = [
  { label: "GitHub", href: "https://github.com/mkcumang-sketch" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/umang-sharma-4a21a5350/",
  },
  { label: "Instagram", href: "https://www.instagram.com/_imumang25_/" },
];

const EMOJI_STRIP_REGEX = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu;

function cleanDisplayTitle(raw: string): string {
  return raw
    .replace(EMOJI_STRIP_REGEX, "")
    .replace(/^TRUV\s*—\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function buildOverview(item: AutomationItem): string {
  const title = cleanDisplayTitle(item.name);
  const meta = getCategoryMeta(item.category);
  const tier =
    item.nodes >= 40
      ? "multi-branch orchestration"
      : item.nodes >= 18
        ? "multi-step production workflow"
        : "focused modular pipeline";
  return `${title} is a ${tier} comprising ${item.nodes} configured nodes within the ${item.category} domain. ${meta.tagline}`;
}

function buildUseCaseNote(item: AutomationItem): string {
  return `Replaces repetitive manual handling across ${item.category} operations with deterministic routing, structured validation, and repeatable execution triggered via ${item.triggers.join(", ")}.`;
}

function buildDeploymentNotes(item: AutomationItem): string[] {
  return [
    `Active API / OAuth credentials for ${item.category} integrations`,
    "Self-hosted n8n or isolated container runtime with webhook secrets",
    "Environment-specific rate limits, retry backoff, and alert routing",
  ];
}

export function AutomationsCatalog({
  items,
  categories,
  stats,
  initialAppSlug = "",
  initialQuery = "",
  initialSuggest = false,
  contactEmail,
  location = "Kanpur, Uttar Pradesh, India",
  socialLinks,
}: {
  items: readonly AutomationItem[];
  categories: readonly string[];
  triggers: readonly string[];
  stats: AutomationStats;
  initialAppSlug?: string;
  initialQuery?: string;
  initialSuggest?: boolean;
  contactEmail?: string | null;
  location?: string;
  socialLinks?: readonly SocialLink[];
}) {
  const orderedCategories = useMemo(
    () => orderCategories(categories),
    [categories],
  );

  // Deduplicated canonical workflows only (zero duplicate cards)
  const canonicalItems = useMemo(() => {
    const seen = new Set<string>();
    return items.filter((item) => {
      if (item.isExactDuplicate) return false;
      const key = `${cleanDisplayTitle(item.name).toLowerCase()}|${item.category}|${item.nodes}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [items]);

  const maxNodes = useMemo(
    () => canonicalItems.reduce((max, item) => Math.max(max, item.nodes), 1),
    [canonicalItems],
  );

  const initialCategory = useMemo(() => {
    if (!initialAppSlug) return null;
    const match = orderedCategories.find(
      (cat) => slugifyAppCategory(cat) === initialAppSlug.toLowerCase(),
    );
    return match ?? null;
  }, [initialAppSlug, orderedCategories]);

  // Screen 1: Main App Tabs filters
  const [query, setQuery] = useState(initialQuery);
  const [activeGroup, setActiveGroup] = useState<AppGroupFilter>("ALL");

  // Screen 2: Centered Pop-Up Modal (all workflows for selected app)
  const [openApp, setOpenApp] = useState<string | null>(initialCategory);
  const [modalQuery, setModalQuery] = useState(initialCategory ? initialQuery : "");

  // Screen 3: Right-Side Slide-Over Drawer / Slider (selected workflow detail)
  const [activeItem, setActiveItem] = useState<AutomationItem | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);

  // Suggest / Callback Modal
  const [callbackOpen, setCallbackOpen] = useState(initialSuggest);
  const [callbackWorkflow, setCallbackWorkflow] =
    useState<AutomationItem | null>(null);
  const [suggestMode, setSuggestMode] = useState(initialSuggest);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadNote, setLeadNote] = useState(
    initialSuggest && initialQuery
      ? `Custom automation request: ${initialQuery}`
      : "",
  );
  const [leadWebsite, setLeadWebsite] = useState("");
  const [callbackState, setCallbackState] = useState<CallbackState>({
    status: "idle",
  });

  const resolvedSocials =
    socialLinks && socialLinks.length > 0 ? socialLinks : DEFAULT_SOCIALS;

  // Group canonical workflows by category once
  const workflowsByCategory = useMemo(() => {
    const map = new Map<string, AutomationItem[]>();
    for (const cat of orderedCategories) {
      map.set(cat, []);
    }
    for (const item of canonicalItems) {
      const list = map.get(item.category);
      if (list) list.push(item);
      else map.set(item.category, [item]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => b.nodes - a.nodes || a.name.localeCompare(b.name));
    }
    return map;
  }, [canonicalItems, orderedCategories]);

  // App tabs filtered by domain group + main search query
  const appTabs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orderedCategories
      .map((category) => {
        const meta = getCategoryMeta(category);
        const allInCat = workflowsByCategory.get(category) ?? [];
        const matchingInCat = q
          ? allInCat.filter(
              (item) =>
                item.name.toLowerCase().includes(q) ||
                item.category.toLowerCase().includes(q) ||
                item.id.toLowerCase().includes(q) ||
                item.triggers.some((t) => t.toLowerCase().includes(q)),
            )
          : allInCat;
        const appNameMatches = q ? category.toLowerCase().includes(q) : true;
        return {
          category,
          slug: slugifyAppCategory(category),
          meta,
          totalCount: allInCat.length,
          matchCount: appNameMatches && matchingInCat.length === 0 ? allInCat.length : matchingInCat.length,
          visible:
            (activeGroup === "ALL" || meta.group === activeGroup) &&
            (!q || appNameMatches || matchingInCat.length > 0),
        };
      })
      .filter((tab) => tab.visible && tab.totalCount > 0);
  }, [activeGroup, orderedCategories, query, workflowsByCategory]);

  // Workflows displayed inside the open App Pop-Up Modal
  const openAppItems = useMemo(() => {
    if (!openApp) return [];
    const list = workflowsByCategory.get(openApp) ?? [];
    const q = modalQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.triggers.some((t) => t.toLowerCase().includes(q)),
    );
  }, [modalQuery, openApp, workflowsByCategory]);

  const openAppMeta = openApp ? getCategoryMeta(openApp) : null;
  const openAppTotal = openApp ? (workflowsByCategory.get(openApp)?.length ?? 0) : 0;

  const activeMeta = activeItem ? getCategoryMeta(activeItem.category) : null;
  const complexityPct = activeItem
    ? Math.max(8, Math.round((activeItem.nodes / maxNodes) * 100))
    : 0;

  // Body scroll lock whenever any overlay is open
  useEffect(() => {
    if (!openApp && !activeItem && !callbackOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [activeItem, callbackOpen, openApp]);

  // Layered Escape handling: Callback Modal → Slider → App Pop-Up Modal
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (callbackOpen) {
        setCallbackOpen(false);
      } else if (activeItem) {
        setActiveItem(null);
      } else if (openApp) {
        setOpenApp(null);
        setModalQuery("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeItem, callbackOpen, openApp]);

  // Scroll slider to top whenever a different workflow is selected
  useEffect(() => {
    if (activeItem && sliderRef.current) {
      sliderRef.current.scrollTop = 0;
    }
  }, [activeItem]);

  function handleOpenApp(category: string) {
    setOpenApp(category);
    setModalQuery(query.trim() && !category.toLowerCase().includes(query.trim().toLowerCase()) ? query.trim() : "");
    setActiveItem(null);
  }

  function handleCloseAppModal() {
    setActiveItem(null);
    setOpenApp(null);
    setModalQuery("");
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

  function openCallbackForItem(item: AutomationItem) {
    setSuggestMode(false);
    setCallbackWorkflow(item);
    setCallbackState({ status: "idle" });
    setCallbackOpen(true);
  }

  async function handleCallbackSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCallbackState({ status: "submitting" });

    const trimmedNote = leadNote.trim();
    const composedMessage = callbackWorkflow
      ? `Callback request for ${callbackWorkflow.id} — ${cleanDisplayTitle(callbackWorkflow.name)} (${callbackWorkflow.category}, ${callbackWorkflow.nodes} nodes).${trimmedNote ? ` Note: ${trimmedNote}` : ""}`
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
        message: "Request received. Umang will follow up shortly.",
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

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-[var(--bg)] text-[var(--fg)]">
        {/* Swiss Editorial Masthead */}
        <section className="border-b border-[var(--border)] bg-[var(--bg)] px-4 pt-5 pb-8 sm:px-6 md:px-10 lg:px-12 lg:pt-8 lg:pb-10">
          <div className="mx-auto max-w-360">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4 sm:mb-8">
              <div className="flex items-center gap-2">
                <Link
                  href="/"
                  className="inline-flex h-11 items-center gap-2 rounded-xs border border-[var(--border)] bg-[var(--surface)] px-3 editorial-index text-[11px] text-[var(--fg)] transition-colors duration-150 hover:border-[var(--cta-bg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)] md:h-9"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  BACK HOME
                </Link>
                <ThemeToggle />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 font-mono-label text-[11px] text-[var(--muted)]">
                <span className="text-[var(--fg)]">
                  {canonicalItems.length} CANONICAL
                </span>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  /
                </span>
                <span>{orderedCategories.length} APPS</span>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  /
                </span>
                <span>{stats.uniqueNodes.toLocaleString()} NODES</span>
              </div>
            </div>

            <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
              <div className="min-w-0 space-y-4 lg:col-span-7">
                <p className="editorial-index text-[var(--muted)]">
                  ■ AUTOMATIONS CATALOG / SELECT AN APP
                </p>
                <h1 className="display-heading font-bold uppercase text-[var(--fg)]">
                  Automation Systems
                </h1>
                <p className="max-w-xl text-[15px] leading-[1.6] text-[var(--muted)]">
                  Choose any app tab below to open its full deduplicated catalog in a pop-up window, then tap any workflow to inspect its architecture slider.
                </p>
              </div>

              <div className="min-w-0 space-y-3 lg:col-span-5">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative min-w-0 flex-1">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search any app or automation..."
                      aria-label="Search any app or automation"
                      className="min-h-[44px] w-full rounded-xs border border-[var(--border)] bg-[var(--surface)] py-3 pl-10 pr-10 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none transition-colors duration-150 focus:border-[var(--fg)]"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Clear search"
                        className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-[var(--muted)] hover:text-[var(--fg)]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openSuggestPopup(query)}
                    className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-4 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)] transition-colors duration-150 hover:bg-transparent hover:text-[var(--fg)]"
                  >
                    Suggest Workflow →
                  </button>
                </div>

                {/* Domain Filter Chips — wrapped, zero horizontal scroll */}
                <div
                  role="tablist"
                  aria-label="Filter app categories by group"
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
                        className={`min-h-[36px] cursor-pointer rounded-xs border px-3 py-1.5 font-mono-label text-[10px] uppercase tracking-[0.06em] transition-colors duration-150 ${
                          active
                            ? "border-[var(--cta-bg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                        }`}
                      >
                        {group}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Screen: ALL Apps as Clean Wrapped Tabs */}
        <main className="px-4 pt-8 pb-24 sm:px-6 sm:pt-10 md:px-10 lg:px-12 lg:pt-12">
          <div className="mx-auto max-w-360">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[var(--muted)]">
              <span>
                {appTabs.length} / {orderedCategories.length} App Categories
              </span>
              <span>Click any tab to open full list</span>
            </div>

            {appTabs.length === 0 ? (
              <div className="rounded-sm border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
                <p className="font-display text-2xl font-bold uppercase tracking-[-0.03em] text-[var(--fg)]">
                  No Matching Apps
                </p>
                <p className="mt-2 break-words text-sm text-[var(--muted)]">
                  Nothing matched &ldquo;{query.trim()}&rdquo;. Request a custom automation instead.
                </p>
                <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => openSuggestPopup(query)}
                    className="min-h-[44px] cursor-pointer rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)]"
                  >
                    Suggest Workflow →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setActiveGroup("ALL");
                    }}
                    className="min-h-[44px] cursor-pointer rounded-xs border border-[var(--border-strong)] px-5 py-2.5 font-display text-xs font-medium uppercase tracking-[0.03em] text-[var(--fg)] hover:border-[var(--fg)]"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {appTabs.map((tab) => (
                  <button
                    key={tab.slug}
                    type="button"
                    onClick={() => handleOpenApp(tab.category)}
                    className="group flex h-full min-h-[132px] w-full min-w-0 cursor-pointer flex-col justify-between gap-4 rounded-xs border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors duration-150 hover:border-[var(--fg)] hover:bg-[var(--surface-hover)] focus-visible:border-[var(--fg)] focus-visible:outline-none sm:min-h-[150px] sm:p-5"
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xs border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] transition-colors duration-150 group-hover:border-[var(--fg)] sm:h-11 sm:w-11"
                      >
                        <BrandIcon
                          slug={tab.meta.brandSlug}
                          className="h-5 w-5"
                        />
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-[var(--fg-subtle)] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--fg)]"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <h2 className="font-display line-clamp-2 text-sm font-bold uppercase leading-tight tracking-[-0.02em] text-[var(--fg)] sm:text-base">
                        {tab.category}
                      </h2>
                      <p className="inline-flex rounded-xs border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono-label text-[10px] uppercase tracking-[0.05em] text-[var(--muted)] group-hover:border-[var(--border-strong)] group-hover:text-[var(--fg)]">
                        {tab.matchCount}{" "}
                        {tab.matchCount === 1 ? "WORKFLOW" : "WORKFLOWS"}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </main>

        {/* STEP 2: Centered Pop-Up Modal — ALL Automations for Selected App */}
        <AnimatePresence>
          {openApp && openAppMeta && (
            <div
              className="fixed inset-0 z-[65] flex items-center justify-center p-3 sm:p-4 md:p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby="app-modal-title"
            >
              <motion.button
                type="button"
                tabIndex={-1}
                aria-label="Close app modal"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={handleCloseAppModal}
                className="absolute inset-0 cursor-pointer bg-black/75"
              />

              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.985 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 flex max-h-[86dvh] w-[calc(100%-0.5rem)] max-w-5xl flex-col overflow-hidden rounded-sm border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] sm:w-full"
              >
                {/* Sticky Modal Header */}
                <div className="shrink-0 space-y-3 border-b border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xs border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)]"
                      >
                        <BrandIcon
                          slug={openAppMeta.brandSlug}
                          className="h-5 w-5"
                        />
                      </span>
                      <div className="min-w-0">
                        <h2
                          id="app-modal-title"
                          className="font-display truncate text-xl font-bold uppercase tracking-[-0.03em] text-[var(--fg)] sm:text-2xl"
                        >
                          {openApp}
                        </h2>
                        <p className="font-mono-label text-[10px] uppercase tracking-[0.06em] text-[var(--muted)]">
                          {openAppItems.length} of {openAppTotal}{" "}
                          {openAppTotal === 1 ? "Workflow" : "Workflows"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCloseAppModal}
                      aria-label="Close app catalog modal"
                      className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xs border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] transition-colors duration-150 hover:border-[var(--cta-bg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Inline filter inside this app */}
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-subtle)]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={modalQuery}
                      onChange={(e) => setModalQuery(e.target.value)}
                      placeholder={`Filter inside ${openApp}...`}
                      aria-label={`Filter workflows inside ${openApp}`}
                      className="min-h-[44px] w-full rounded-xs border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-11 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none transition-colors focus:border-[var(--fg)]"
                    />
                    {modalQuery && (
                      <button
                        type="button"
                        onClick={() => setModalQuery("")}
                        aria-label="Clear app filter"
                        className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-[var(--muted)] hover:text-[var(--fg)]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Scrollable Modal Body: ALL Workflows Grid */}
                <div className="automations-scroll flex-1 overflow-y-auto p-4 sm:p-6">
                  {openAppItems.length === 0 ? (
                    <div className="rounded-xs border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
                      <p className="font-display text-lg font-bold uppercase text-[var(--fg)]">
                        No Matches in {openApp}
                      </p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        Try clearing the filter or suggest a custom workflow.
                      </p>
                    </div>
                  ) : (
                    <div
                      role="list"
                      aria-label={`${openApp} workflows`}
                      className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
                    >
                      {openAppItems.map((item) => {
                        const title = cleanDisplayTitle(item.name);
                        const triggerLabel = (item.triggers[0] ?? "Manual").toUpperCase();
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="listitem"
                            onClick={() => setActiveItem(item)}
                            className="group flex h-full w-full min-w-0 cursor-pointer flex-col justify-between gap-3 rounded-xs border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors duration-150 hover:border-[var(--fg)] hover:bg-[var(--surface-hover)] focus-visible:border-[var(--fg)] focus-visible:outline-none"
                          >
                            <div className="min-w-0 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-label text-[10px] uppercase tracking-[0.05em] text-[var(--muted)]">
                                <span className="font-semibold text-[var(--fg)]">
                                  {item.id}
                                </span>
                                <span className="truncate">
                                  {triggerLabel} · {item.nodes} NODES
                                </span>
                              </div>
                              <h3 className="font-display line-clamp-2 text-sm font-semibold leading-snug tracking-[-0.01em] text-[var(--fg)] sm:text-[15px]">
                                {title}
                              </h3>
                            </div>

                            <div className="flex items-center justify-between border-t border-[var(--border-faint)] pt-2.5 font-mono-label text-[10px] uppercase text-[var(--muted)] group-hover:text-[var(--fg)]">
                              <span>Inspect</span>
                              <ArrowRight
                                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* STEP 3: Smooth Right-Side Slide-Over Drawer (Slider) on TOP of Modal */}
        <AnimatePresence>
          {activeItem && activeMeta && (
            <div
              className="fixed inset-0 z-[70] flex justify-end"
              role="dialog"
              aria-modal="true"
              aria-labelledby="slider-workflow-title"
            >
              <motion.button
                type="button"
                tabIndex={-1}
                aria-label="Close workflow slider"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setActiveItem(null)}
                className="absolute inset-0 cursor-pointer bg-black/50"
              />

              <motion.aside
                ref={sliderRef}
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 flex h-[100dvh] w-full flex-col border-l border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] will-change-transform md:max-w-xl"
              >
                {/* Sticky Slider Header */}
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg)] px-4 py-3 sm:px-6">
                  <button
                    type="button"
                    onClick={() => setActiveItem(null)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xs border border-[var(--border)] bg-[var(--surface)] px-3 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[var(--fg)] transition-colors hover:border-[var(--cta-bg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Back to List</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveItem(null)}
                    aria-label="Close workflow detail slider"
                    className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xs border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] transition-colors hover:border-[var(--cta-bg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Scrollable Slider Body */}
                <div className="automations-scroll flex-1 space-y-6 overflow-y-auto p-5 pb-10 sm:p-7">
                  {/* ID + App Badge + Trigger + Node Count */}
                  <div className="space-y-4 border-b border-[var(--border)] pb-5">
                    <div className="flex flex-wrap items-center gap-2 font-mono-label text-[10px] uppercase tracking-[0.06em]">
                      <span className="rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-2 py-0.5 font-semibold text-[var(--cta-fg)]">
                        {activeItem.id}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-xs border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-0.5 text-[var(--fg)]">
                        <BrandIcon
                          slug={activeMeta.brandSlug}
                          className="h-3 w-3 shrink-0"
                        />
                        {activeItem.category}
                      </span>
                      <span className="rounded-xs border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[var(--muted)]">
                        {activeItem.nodes} Nodes
                      </span>
                    </div>

                    <h2
                      id="slider-workflow-title"
                      className="font-display text-2xl font-bold leading-[1.06] tracking-[-0.035em] text-[var(--fg)] sm:text-3xl"
                    >
                      {cleanDisplayTitle(activeItem.name)}
                    </h2>

                    <p className="text-sm leading-[1.65] text-[var(--fg-soft)]">
                      {buildOverview(activeItem)}
                    </p>
                  </div>

                  {/* Execution Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between font-mono-label text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">
                      <span>Pipeline Scale</span>
                      <span className="text-[var(--fg)]">
                        {activeItem.nodes} Configured Nodes
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-[var(--tint-strong)]">
                      <div
                        className="h-full bg-[var(--fg)]"
                        style={{ width: `${complexityPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Triggers & Tools / Nodes */}
                  <div className="space-y-3 border-t border-[var(--border)] pt-5">
                    <h3 className="editorial-index text-[var(--muted)]">
                      ■ Triggers &amp; Entrypoints
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {activeItem.triggers.map((trigger) => (
                        <span
                          key={trigger}
                          className="rounded-xs border border-[var(--border-medium)] bg-[var(--surface)] px-2.5 py-1 font-mono-label text-[11px] text-[var(--fg)]"
                        >
                          {trigger}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-[var(--border)] pt-5">
                    <h3 className="editorial-index text-[var(--muted)]">
                      ■ Nodes / Tools Used
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {activeMeta.integrationLabels.map((slug) => (
                        <span
                          key={slug}
                          className="inline-flex items-center gap-1.5 rounded-xs border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-mono-label text-[10px] uppercase text-[var(--fg)]"
                        >
                          <BrandIcon slug={slug} className="h-3.5 w-3.5" />
                          <span>{slug}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Use-Case & Deployment Notes */}
                  <div className="space-y-2 border-t border-[var(--border)] pt-5">
                    <h3 className="editorial-index text-[var(--muted)]">
                      ■ Use-Case Summary
                    </h3>
                    <p className="text-sm leading-[1.65] text-[var(--fg-soft)]">
                      {buildUseCaseNote(activeItem)}
                    </p>
                  </div>

                  <div className="space-y-2 border-t border-[var(--border)] pt-5">
                    <h3 className="editorial-index text-[var(--muted)]">
                      ■ Deployment Notes
                    </h3>
                    <ul className="space-y-1.5 text-sm text-[var(--muted)]">
                      {buildDeploymentNotes(activeItem).map((note) => (
                        <li key={note} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1.5 w-1.5 shrink-0 bg-[var(--fg)]"
                          />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Dedicated Contact Us / "Want this built?" Box */}
                  <div className="space-y-4 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] p-5">
                    <div className="space-y-1.5">
                      <p className="editorial-index text-[var(--muted)]">
                        ■ Want This Built?
                      </p>
                      <h3 className="font-display text-xl font-bold tracking-[-0.025em] text-[var(--fg)]">
                        Deploy this workflow for your stack.
                      </h3>
                      <p className="text-xs leading-relaxed text-[var(--muted)]">
                        Tailored with your credentials, hosting, webhook verification, and approval gates.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Link
                        href={`/contact?ref=${encodeURIComponent(activeItem.id)}&workflow=${encodeURIComponent(cleanDisplayTitle(activeItem.name))}`}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-4 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)] transition-colors hover:bg-transparent hover:text-[var(--fg)]"
                      >
                        Start Project With {activeItem.id}
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openCallbackForItem(activeItem)}
                        className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xs border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-3 font-display text-xs font-medium uppercase tracking-[0.03em] text-[var(--fg)] transition-colors hover:border-[var(--fg)]"
                      >
                        <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                        Request Quick Callback
                      </button>
                    </div>

                    <div className="space-y-2 border-t border-[var(--border)] pt-3 font-mono-label text-[11px] text-[var(--muted)]">
                      <p>{location}</p>
                      {contactEmail && (
                        <a
                          href={`mailto:${contactEmail}`}
                          className="inline-flex items-center gap-1.5 break-all text-[var(--fg)] hover:underline"
                        >
                          <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{contactEmail}</span>
                        </a>
                      )}
                      <div className="flex flex-wrap gap-3 pt-1">
                        {resolvedSocials.map((social) => {
                          const brand = resolveSocialBrand(social.label);
                          return (
                            <a
                              key={social.href}
                              href={social.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[10px] uppercase text-[var(--muted)] hover:text-[var(--fg)]"
                            >
                              {brand && (
                                <BrandIcon slug={brand} className="h-3 w-3 shrink-0" />
                              )}
                              <span>{social.label}</span>
                            </a>
                          );
                        })}
                      </div>
                      <p className="inline-flex items-center gap-1.5 pt-1 text-[10px]">
                        <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Private catalog — scoped on request.</span>
                      </p>
                    </div>
                  </div>
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Centered Callback / Suggest Modal */}
        <AnimatePresence>
          {callbackOpen && (
            <div
              className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Request a callback"
            >
              <motion.button
                type="button"
                tabIndex={-1}
                aria-label="Close callback popup"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                onClick={() => setCallbackOpen(false)}
                className="absolute inset-0 cursor-pointer bg-black/75"
              />

              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 max-h-[86dvh] w-full max-w-md overflow-y-auto rounded-sm border border-[var(--border-strong)] bg-[var(--bg)] p-5 text-[var(--fg)] sm:p-6"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3.5">
                  <div>
                    <p className="inline-flex items-center gap-1.5 editorial-index text-[11px] text-[var(--muted)]">
                      <Sparkles className="h-3 w-3 text-[var(--fg)]" aria-hidden="true" />
                      {suggestMode ? "CUSTOM REQUEST" : "QUICK CALLBACK"}
                    </p>
                    <h3 className="font-display mt-1 text-2xl font-bold tracking-[-0.03em] text-[var(--fg)]">
                      {suggestMode ? "Suggest Workflow" : "Request Callback"}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCallbackOpen(false)}
                    aria-label="Close callback popup"
                    className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xs border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--cta-bg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {callbackWorkflow && (
                  <div className="mt-3 flex items-start justify-between gap-2 rounded-xs border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                    <p className="font-mono-label text-[11px] leading-snug text-[var(--fg)]">
                      {callbackWorkflow.id} — {cleanDisplayTitle(callbackWorkflow.name)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setCallbackWorkflow(null)}
                      aria-label="Clear selected workflow"
                      className="cursor-pointer text-[var(--muted)] hover:text-[var(--fg)]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {callbackState.status === "success" ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] text-[var(--cta-fg)]">
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="font-display text-xl font-semibold text-[var(--fg)]">
                      Request Received
                    </p>
                    <p className="text-sm text-[var(--muted)]">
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
                        className="font-mono-label mb-1 block text-[11px] text-[var(--muted)]"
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
                        className="min-h-[44px] w-full rounded-xs border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cb-phone"
                        className="font-mono-label mb-1 block text-[11px] text-[var(--muted)]"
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
                        className="min-h-[44px] w-full rounded-xs border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cb-email"
                        className="font-mono-label mb-1 block text-[11px] text-[var(--muted)]"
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
                        className="min-h-[44px] w-full rounded-xs border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cb-note"
                        className="font-mono-label mb-1 block text-[11px] text-[var(--muted)]"
                      >
                        NOTE (OPTIONAL)
                      </label>
                      <textarea
                        id="cb-note"
                        rows={2}
                        maxLength={1000}
                        placeholder="Describe the automation or integration..."
                        value={leadNote}
                        onChange={(e) => setLeadNote(e.target.value)}
                        className="w-full rounded-xs border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>

                    {callbackState.status === "error" && (
                      <p
                        role="alert"
                        className="rounded-xs border border-[var(--fg)] bg-[var(--surface)] px-3 py-2 font-mono-label text-[11px] text-[var(--fg)]"
                      >
                        {callbackState.message}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={callbackState.status === "submitting"}
                      className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-4 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)] transition-colors duration-150 hover:bg-transparent hover:text-[var(--fg)] disabled:opacity-60"
                    >
                      {callbackState.status === "submitting"
                        ? "Sending..."
                        : "Send Request"}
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
