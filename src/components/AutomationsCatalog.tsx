"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  Mail,
  PhoneCall,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { BrandIcon, resolveSocialBrand } from "@/components/BrandIcon";
import type { AutomationItem, AutomationStats } from "@/data/automations";
import {
  getCategoryBrandSlug,
  getCategoryMeta,
  orderCategories,
  slugifyAppCategory,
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

const DEFAULT_VISIBLE_PER_SECTION = 6;

const DEFAULT_SOCIALS: readonly SocialLink[] = [
  { label: "GitHub", href: "https://github.com/mkcumang-sketch" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/umang-sharma-4a21a5350/",
  },
  { label: "Instagram", href: "https://www.instagram.com/truvofficial_/" },
];

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function cleanWorkflowTitle(name: string): string {
  return name.replace(/^TRUV\s*—\s*/i, "").trim();
}

function buildOneLineDescription(item: AutomationItem): string {
  const triggerText = item.triggers.slice(0, 2).join(", ");
  return `${item.category} pipeline triggered by ${triggerText} across ${item.nodes} configured nodes.`;
}

function buildOverview(item: AutomationItem): string {
  const title = cleanWorkflowTitle(item.name);
  const meta = getCategoryMeta(item.category);
  const tier =
    item.nodes >= 40
      ? "multi-branch orchestration"
      : item.nodes >= 18
        ? "multi-step production workflow"
        : "focused modular pipeline";
  return `${title} is a ${tier} comprising ${item.nodes} nodes within the ${item.category} domain. ${meta.tagline}`;
}

function buildProblemSolved(item: AutomationItem): string {
  return `Replaces repetitive manual handling across ${item.category} operations with deterministic routing, structured validation, and repeatable execution triggered via ${item.triggers.join(", ")}.`;
}

function buildInputsOutputs(item: AutomationItem): {
  inputs: string[];
  outputs: string[];
} {
  const triggerInputs = item.triggers.map(
    (t) => `${t} event payload or scheduled invocation`,
  );
  return {
    inputs: [
      ...triggerInputs,
      `Authenticated ${item.category} workspace credentials & target records`,
    ],
    outputs: [
      `Processed ${item.category} action, record update, or routed message`,
      `Execution status log across ${item.nodes} workflow nodes`,
    ],
  };
}

function buildPrerequisites(item: AutomationItem): string[] {
  return [
    `Active API / OAuth credentials for ${item.category} integrations`,
    "Target automation runtime or self-hosted deployment environment",
    "Environment-specific webhook secrets, rate limits, and review rules",
  ];
}

function useFocusTrap(
  active: boolean,
  containerRef: React.RefObject<HTMLElement | null>,
  onClose: () => void,
) {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!active) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      const container = containerRef.current;
      if (!container) return;
      const focusables = container.querySelectorAll<HTMLElement>(
        FOCUSABLE_SELECTOR,
      );
      if (focusables.length > 0) focusables[0].focus();
      else container.focus();
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const container = containerRef.current;
      if (!container) return;

      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = document.activeElement;

      if (event.shiftKey) {
        if (current === first || !container.contains(current)) {
          event.preventDefault();
          last.focus();
        }
      } else if (current === last || !container.contains(current)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [active, containerRef, onClose]);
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

  const initialCategory = useMemo(() => {
    if (!initialAppSlug) return "ALL";
    const matched = orderedCategories.find(
      (cat) => slugifyAppCategory(cat) === initialAppSlug.toLowerCase(),
    );
    return matched ?? "ALL";
  }, [initialAppSlug, orderedCategories]);

  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] =
    useState<string>(initialCategory);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    () => new Set(),
  );

  const [activeItem, setActiveItem] = useState<AutomationItem | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const [callbackOpen, setCallbackOpen] = useState(initialSuggest);
  const callbackRef = useRef<HTMLDivElement>(null);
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

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 32,
    restDelta: 0.001,
  });

  useFocusTrap(Boolean(activeItem) && !callbackOpen, modalRef, () =>
    setActiveItem(null),
  );
  useFocusTrap(callbackOpen, callbackRef, () => setCallbackOpen(false));

  useEffect(() => {
    document.documentElement.classList.add("automations-scroll");
    return () => {
      document.documentElement.classList.remove("automations-scroll");
    };
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedQuery(query), 100);
    return () => window.clearTimeout(id);
  }, [query]);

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

  const [showMirrors, setShowMirrors] = useState(false);

  const activeDataset = useMemo(
    () => (showMirrors ? items : items.filter((i) => !i.isExactDuplicate)),
    [items, showMirrors],
  );

  const maxNodes = useMemo(
    () => activeDataset.reduce((max, item) => Math.max(max, item.nodes), 1),
    [activeDataset],
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of activeDataset) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return map;
  }, [activeDataset]);

  const sections = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const buckets = new Map<string, AutomationItem[]>();

    for (const item of activeDataset) {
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
  }, [activeDataset, orderedCategories, debouncedQuery]);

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

  const activeMeta = activeItem ? getCategoryMeta(activeItem.category) : null;
  const activeIO = activeItem ? buildInputsOutputs(activeItem) : null;
  const modalComplexityPct = activeItem
    ? Math.max(8, Math.round((activeItem.nodes / maxNodes) * 100))
    : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="automations-scroll relative min-h-screen w-full overflow-x-clip bg-[#050505] text-[#FFFFFF]">
        {/* Hairline scroll progress rail */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="pointer-events-none fixed left-0 right-0 top-0 z-[85] h-[2px] origin-left bg-[#FFFFFF] will-change-transform"
        />

        {/* Swiss Editorial Masthead */}
        <section className="border-b border-white/[0.12] bg-[#050505] px-4 pt-6 pb-8 sm:px-6 lg:px-10 lg:pt-8 lg:pb-10">
          <div className="mx-auto max-w-[1440px]">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.12] pb-4">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-[2px] border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 editorial-index text-[11px] text-[#F5F0E6] transition-colors duration-150 hover:border-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#050505]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                BACK HOME
              </Link>

              <div className="flex flex-wrap items-center gap-3 font-mono-label text-[11px] text-[#F5F0E6]/65">
                <span className="text-[#FFFFFF]">
                  {stats.uniqueWorkflows} CANONICAL
                </span>
                <span aria-hidden="true" className="text-white/[0.24]">
                  /
                </span>
                <span>{stats.totalWorkflows} INDEXED</span>
                <span aria-hidden="true" className="text-white/[0.24]">
                  /
                </span>
                <span>{stats.uniqueNodes.toLocaleString()} NODES</span>
                <button
                  type="button"
                  aria-pressed={showMirrors}
                  onClick={() => setShowMirrors((v) => !v)}
                  className={`cursor-pointer rounded-[2px] border px-2.5 py-1 text-[10px] uppercase tracking-[0.06em] transition-colors duration-150 ${
                    showMirrors
                      ? "border-[#FFFFFF] bg-[#FFFFFF] text-[#050505]"
                      : "border-white/[0.18] bg-white/[0.03] text-[#F5F0E6]/75 hover:border-[#FFFFFF]"
                  }`}
                >
                  {showMirrors
                    ? `Showing Mirrors (+${stats.exactDuplicateMirrors})`
                    : `Include ${stats.exactDuplicateMirrors} Mirrors`}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <p className="editorial-index text-[#F5F0E6]/65">
                  ■ TECHNICAL CATALOG / READ-ONLY SPECIFICATION
                </p>
                <h1 className="display-heading font-bold uppercase text-[#FFFFFF]">
                  Automation Systems
                </h1>
                <p className="max-w-xl text-[15px] leading-[1.6] text-[#F5F0E6]/70">
                  Select an application below to jump smoothly to its section, or scroll through each physical editorial panel. Click any row to open the full specification dialog.
                </p>
              </div>

              <div className="space-y-3 lg:col-span-5">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F5F0E6]/55"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter by application, ID, trigger, or title..."
                    aria-label="Search automations"
                    className="w-full rounded-[2px] border border-white/[0.12] bg-white/[0.04] py-3 pl-10 pr-9 text-sm text-[#FFFFFF] placeholder:text-[#F5F0E6]/45 outline-none transition-colors duration-150 focus:border-[#FFFFFF]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#F5F0E6]/65 hover:text-[#FFFFFF]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-mono-label text-[11px] text-[#F5F0E6]/65">
                    Private library —{" "}
                    <Link
                      href="/contact"
                      className="text-[#FFFFFF] underline underline-offset-4 hover:text-[#F5F0E6]"
                    >
                      contact
                    </Link>{" "}
                    for custom deployment.
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openSuggestPopup(query)}
                      className="cursor-pointer rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-2 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[#050505] transition-colors duration-150 hover:bg-transparent hover:text-[#FFFFFF]"
                    >
                      Suggest →
                    </button>
                    <button
                      type="button"
                      onClick={handleScrollToFirstApp}
                      aria-label="Scroll to first application section"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-white/[0.12] bg-white/[0.04] text-[#FFFFFF] transition-colors duration-150 hover:border-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#050505]"
                    >
                      <ChevronDown
                        className="scroll-bounce-cue h-4 w-4"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Sticky Adaptive Application Selector Bar */}
        <div className="sticky top-0 z-[70] h-16 border-b border-white/[0.12] bg-[#050505] px-4 sm:px-6 lg:px-10">
          <div className="mx-auto flex h-full max-w-[1440px] items-center gap-3">
            <nav
              aria-label="Select application category"
              className="automations-scroll flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === "ALL"}
                onClick={() => handleSelectApp("ALL")}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-[2px] border px-3 py-1.5 font-mono-label text-[11px] uppercase tracking-[0.04em] transition-colors duration-150 focus-visible:border-[#FFFFFF] focus-visible:outline-none ${
                  selectedCategory === "ALL"
                    ? "border-[#FFFFFF] bg-[#FFFFFF] text-[#050505]"
                    : "border-white/[0.12] bg-white/[0.03] text-[#F5F0E6]/75 hover:border-white/[0.24] hover:text-[#FFFFFF]"
                }`}
              >
                <span>All</span>
                <span
                  className={
                    selectedCategory === "ALL"
                      ? "text-[#050505]/70"
                      : "text-[#F5F0E6]/50"
                  }
                >
                  {activeDataset.length}
                </span>
              </button>

              {orderedCategories.map((cat) => {
                const active = selectedCategory === cat;
                const count = categoryCounts.get(cat) ?? 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectApp(cat)}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-[2px] border px-3 py-1.5 font-mono-label text-[11px] transition-colors duration-150 focus-visible:border-[#FFFFFF] focus-visible:outline-none ${
                      active
                        ? "border-[#FFFFFF] bg-[#FFFFFF] text-[#050505]"
                        : "border-white/[0.12] bg-white/[0.03] text-[#F5F0E6]/80 hover:border-white/[0.24] hover:bg-white/[0.07] hover:text-[#FFFFFF]"
                    }`}
                  >
                    <BrandIcon
                      slug={getCategoryBrandSlug(cat)}
                      className="h-3.5 w-3.5 shrink-0"
                    />
                    <span className="whitespace-nowrap">{cat}</span>
                    <span
                      className={
                        active ? "text-[#050505]/70" : "text-[#F5F0E6]/50"
                      }
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>

            <span className="hidden shrink-0 border-l border-white/[0.12] pl-3 font-mono-label text-[11px] text-[#F5F0E6]/65 md:inline">
              {totalMatches} shown
            </span>
          </div>
        </div>

        {/* Sticky Overlapping Editorial Application Panels */}
        <main id="first-app" className="scroll-mt-16 w-full">
          {sections.length === 0 ? (
            <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10">
              <div className="rounded-[4px] border border-white/[0.12] bg-white/[0.03] p-12 text-center">
                <p className="font-display text-3xl font-bold uppercase tracking-[-0.03em] text-[#FFFFFF]">
                  No Matching Specifications
                </p>
                <p className="mt-2 text-sm text-[#F5F0E6]/70">
                  Nothing matched &ldquo;{debouncedQuery.trim()}&rdquo;. Suggest it for custom engineering.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => openSuggestPopup(query)}
                    className="cursor-pointer rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[#050505]"
                  >
                    Suggest Custom Automation →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setSelectedCategory("ALL");
                    }}
                    className="cursor-pointer rounded-[2px] border border-white/[0.24] px-5 py-2.5 font-display text-xs font-medium uppercase tracking-[0.03em] text-[#F5F0E6] hover:border-[#FFFFFF]"
                  >
                    Reset Filter
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full">
              {sections.map((section, sectionIdx) => {
                const isExpanded =
                  expandedSections.has(section.slug) ||
                  Boolean(debouncedQuery.trim());
                const visibleItems = isExpanded
                  ? section.items
                  : section.items.slice(0, DEFAULT_VISIBLE_PER_SECTION);
                const hasMore =
                  section.items.length > DEFAULT_VISIBLE_PER_SECTION &&
                  !debouncedQuery.trim();
                const stickyTopPx = 64 + Math.min(sectionIdx, 6) * 4;

                return (
                  <section
                    key={section.slug}
                    id={`app-${section.slug}`}
                    style={{
                      zIndex: 10 + sectionIdx,
                      top: !isExpanded ? `${stickyTopPx}px` : undefined,
                    }}
                    className={`auto-section-cv scroll-mt-16 w-full border-t border-white/[0.18] bg-[#050505] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 ${
                      !isExpanded
                        ? "relative md:sticky md:min-h-[calc(100vh-4rem)]"
                        : "relative"
                    }`}
                  >
                    <div className="mx-auto max-w-[1440px]">
                      {/* Panel Header: Index + Title + Description + Count | Right-aligned monochrome BrandIcon */}
                      <div
                        className={`mb-6 flex items-start justify-between gap-6 border-b border-white/[0.12] bg-[#050505] pb-5 ${
                          isExpanded
                            ? "sticky top-16 z-20 -mx-4 px-4 pt-4 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10"
                            : ""
                        }`}
                      >
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-3 font-mono-label text-[11px] text-[#F5F0E6]/65">
                            <span className="text-[#FFFFFF]">
                              {section.indexLabel}
                            </span>
                            <span aria-hidden="true" className="text-white/[0.24]">
                              /
                            </span>
                            <span>{section.items.length} Automations</span>
                          </div>
                          <h2 className="font-display text-3xl font-bold tracking-[-0.04em] text-[#FFFFFF] sm:text-4xl lg:text-5xl">
                            {section.category}
                          </h2>
                          <p className="max-w-2xl text-sm text-[#F5F0E6]/70">
                            {section.meta.tagline}
                          </p>
                        </div>

                        <div
                          aria-hidden="true"
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[3px] border border-white/[0.24] bg-white/[0.04] text-[#FFFFFF] sm:h-16 sm:w-16"
                        >
                          <BrandIcon
                            slug={section.meta.brandSlug}
                            className="h-6 w-6 sm:h-7 sm:w-7"
                          />
                        </div>
                      </div>

                      {/* Clean Technical Index Rows */}
                      <div
                        role="list"
                        aria-label={`${section.category} automations`}
                        className="divide-y divide-white/[0.12] border-y border-white/[0.12]"
                      >
                        {visibleItems.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            role="listitem"
                            onClick={() => setActiveItem(item)}
                            className="auto-card-cv group grid w-full min-h-[68px] cursor-pointer grid-cols-1 items-center gap-3 bg-[#050505] px-2 py-4 text-left transition-colors duration-150 hover:bg-white/[0.05] focus-visible:bg-white/[0.06] focus-visible:outline-none sm:px-4 md:grid-cols-12 md:gap-4"
                          >
                            {/* Index Number */}
                            <div className="flex items-center justify-between md:col-span-2">
                              <span className="font-mono-label text-[11px] text-[#F5F0E6]/70 group-hover:text-[#FFFFFF]">
                                {item.id}
                              </span>
                              <span className="font-mono-label text-[11px] text-[#F5F0E6]/55 md:hidden">
                                {item.nodes} nodes
                              </span>
                            </div>

                            {/* Title + One-line description */}
                            <div className="min-w-0 md:col-span-6">
                              <h3 className="font-display truncate text-base font-semibold tracking-[-0.02em] text-[#FFFFFF] sm:text-lg">
                                {item.name}
                              </h3>
                              <p className="mt-0.5 truncate text-xs text-[#F5F0E6]/65 sm:text-[13px]">
                                {buildOneLineDescription(item)}
                              </p>
                            </div>

                            {/* Integration indicators + node count */}
                            <div className="hidden items-center gap-3 md:col-span-3 md:flex md:justify-end">
                              <span className="inline-flex items-center gap-1.5 text-[#F5F0E6]/70 group-hover:text-[#FFFFFF]">
                                {section.meta.integrationLabels
                                  .slice(0, 3)
                                  .map((slug) => (
                                    <BrandIcon
                                      key={slug}
                                      slug={slug}
                                      className="h-3.5 w-3.5"
                                    />
                                  ))}
                              </span>
                              <span className="font-mono-label w-20 text-right text-[11px] text-[#F5F0E6]/65">
                                {item.nodes} nodes
                              </span>
                            </div>

                            {/* Interaction Arrow */}
                            <div className="hidden items-center justify-end md:col-span-1 md:flex">
                              <ArrowRight
                                className="h-4 w-4 text-[#F5F0E6]/50 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#FFFFFF]"
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* Bottom CTA: exact label */}
                      {hasMore && (
                        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                          <span className="font-mono-label text-[11px] text-[#F5F0E6]/60">
                            Showing {visibleItems.length} of{" "}
                            {section.items.length} entries
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleExpandSection(section.slug)}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-5 py-2.5 font-display text-xs font-semibold tracking-[0.01em] text-[#050505] transition-colors duration-150 hover:bg-transparent hover:text-[#FFFFFF]"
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

              {/* Custom Engineering Strip */}
              <div
                style={{ zIndex: 10 + sections.length + 1 }}
                className="relative border-t border-white/[0.18] bg-[#050505] px-4 py-16 sm:px-6 lg:px-10"
              >
                <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-6 rounded-[4px] border border-white/[0.12] bg-white/[0.03] p-8 sm:flex-row sm:items-center">
                  <div className="space-y-2">
                    <p className="editorial-index text-[#F5F0E6]/65">
                      ■ CUSTOM ENGINEERING
                    </p>
                    <h2 className="font-display text-3xl font-bold tracking-[-0.04em] text-[#FFFFFF]">
                      Need a workflow not listed?
                    </h2>
                    <p className="text-sm text-[#F5F0E6]/70">
                      Share your stack, triggers, and security requirements for a scoped build.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openSuggestPopup(query)}
                    className="shrink-0 cursor-pointer rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-6 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[#050505] transition-colors duration-150 hover:bg-transparent hover:text-[#FFFFFF]"
                  >
                    Suggest Custom Automation →
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Centered Accessible 70/30 Specification Modal (Full-screen on Mobile) */}
        <AnimatePresence>
          {activeItem && activeMeta && activeIO && (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center p-0 md:p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby="automation-modal-title"
            >
              <motion.button
                type="button"
                tabIndex={-1}
                aria-label="Close automation modal"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                onClick={() => setActiveItem(null)}
                className="absolute inset-0 cursor-pointer bg-[#050505]/90"
              />

              <motion.div
                ref={modalRef}
                tabIndex={-1}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 h-full w-full overflow-y-auto bg-[#050505] text-[#FFFFFF] md:h-auto md:max-h-[88vh] md:max-w-5xl md:rounded-[4px] md:border md:border-white/[0.24]"
              >
                <button
                  type="button"
                  onClick={() => setActiveItem(null)}
                  aria-label="Close dialog"
                  className="fixed right-4 top-4 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border border-white/[0.24] bg-[#050505] text-[#FFFFFF] transition-colors duration-150 hover:border-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#050505] md:absolute"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>

                {/* Desktop 70% / 30% Split */}
                <div className="grid min-h-full grid-cols-1 md:min-h-0 md:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
                  {/* LEFT (70%): Full Specification */}
                  <div className="space-y-7 p-6 pt-16 sm:p-8 sm:pt-16 md:p-10 md:pt-10">
                    <div className="flex items-center gap-3.5">
                      <div
                        aria-hidden="true"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-white/[0.24] bg-white/[0.04] text-[#FFFFFF]"
                      >
                        <BrandIcon
                          slug={activeMeta.brandSlug}
                          className="h-5 w-5"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 font-mono-label text-[11px] text-[#F5F0E6]/65">
                          <span className="text-[#FFFFFF]">
                            {activeItem.id}
                          </span>
                          <span>/</span>
                          <span>{activeItem.category}</span>
                        </div>
                        <p className="font-mono-label text-[11px] text-[#F5F0E6]/55">
                          {activeItem.author} · {activeItem.brand}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 border-b border-white/[0.12] pb-6">
                      <h2
                        id="automation-modal-title"
                        className="font-display text-2xl font-bold leading-[1.04] tracking-[-0.04em] text-[#FFFFFF] sm:text-4xl"
                      >
                        {activeItem.name}
                      </h2>
                      <p className="text-[15px] leading-[1.6] text-[#F5F0E6]/80">
                        {buildOverview(activeItem)}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <h3 className="editorial-index text-[#F5F0E6]/65">
                        ■ 01 / Problem Solved
                      </h3>
                      <p className="text-sm leading-[1.65] text-[#F5F0E6]/85">
                        {buildProblemSolved(activeItem)}
                      </p>
                    </div>

                    {/* Workflow Architecture */}
                    <div className="space-y-3 border-t border-white/[0.12] pt-6">
                      <div className="flex items-center justify-between font-mono-label text-[11px] text-[#F5F0E6]/65">
                        <span>■ 02 / Workflow Architecture</span>
                        <span className="text-[#FFFFFF]">
                          {activeItem.nodes} Nodes
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div className="rounded-[2px] border border-white/[0.12] bg-white/[0.03] p-3">
                          <p className="font-mono-label text-[10px] uppercase tracking-[0.1em] text-[#F5F0E6]/55">
                            Step 01 · Trigger
                          </p>
                          <p className="mt-1 font-display text-sm font-semibold text-[#FFFFFF]">
                            {activeItem.triggers[0] ?? "Event"}
                          </p>
                        </div>
                        <div className="rounded-[2px] border border-white/[0.12] bg-white/[0.03] p-3">
                          <p className="font-mono-label text-[10px] uppercase tracking-[0.1em] text-[#F5F0E6]/55">
                            Step 02 · Processing
                          </p>
                          <p className="mt-1 font-display text-sm font-semibold text-[#FFFFFF]">
                            {activeItem.nodes} Configured Nodes
                          </p>
                        </div>
                        <div className="rounded-[2px] border border-white/[0.12] bg-white/[0.03] p-3">
                          <p className="font-mono-label text-[10px] uppercase tracking-[0.1em] text-[#F5F0E6]/55">
                            Step 03 · Output
                          </p>
                          <p className="mt-1 font-display text-sm font-semibold text-[#FFFFFF]">
                            {activeItem.category}
                          </p>
                        </div>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-[1px] bg-white/[0.08]">
                        <div
                          className="h-full bg-[#FFFFFF]"
                          style={{ width: `${modalComplexityPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Triggers & Execution */}
                    <div className="space-y-3 border-t border-white/[0.12] pt-6">
                      <h3 className="editorial-index text-[#F5F0E6]/65">
                        ■ 03 / Trigger &amp; Execution Process
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {activeItem.triggers.map((trigger) => (
                          <span
                            key={trigger}
                            className="rounded-[2px] border border-white/[0.18] bg-white/[0.04] px-2.5 py-1 font-mono-label text-[11px] text-[#F5F0E6]"
                          >
                            {trigger}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Integrations */}
                    <div className="space-y-3 border-t border-white/[0.12] pt-6">
                      <h3 className="editorial-index text-[#F5F0E6]/65">
                        ■ 04 / Integrations
                      </h3>
                      <div className="flex flex-wrap items-center gap-2">
                        {activeMeta.integrationLabels.map((slug) => (
                          <span
                            key={slug}
                            className="inline-flex items-center gap-2 rounded-[2px] border border-white/[0.12] bg-white/[0.03] px-3 py-1.5 font-mono-label text-[11px] uppercase text-[#F5F0E6]"
                          >
                            <BrandIcon slug={slug} className="h-3.5 w-3.5" />
                            <span>{slug}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Inputs & Outputs */}
                    <div className="grid grid-cols-1 gap-6 border-t border-white/[0.12] pt-6 sm:grid-cols-2">
                      <div className="space-y-2">
                        <h3 className="editorial-index text-[#F5F0E6]/65">
                          ■ 05 / Inputs
                        </h3>
                        <ul className="space-y-1.5 text-sm text-[#F5F0E6]/80">
                          {activeIO.inputs.map((inp) => (
                            <li key={inp} className="flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className="mt-2 h-1.5 w-1.5 shrink-0 bg-[#FFFFFF]"
                              />
                              <span>{inp}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-2">
                        <h3 className="editorial-index text-[#F5F0E6]/65">
                          ■ 06 / Outputs
                        </h3>
                        <ul className="space-y-1.5 text-sm text-[#F5F0E6]/80">
                          {activeIO.outputs.map((out) => (
                            <li key={out} className="flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className="mt-2 h-1.5 w-1.5 shrink-0 bg-[#F5F0E6]"
                              />
                              <span>{out}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Prerequisites */}
                    <div className="space-y-2 border-t border-white/[0.12] pt-6">
                      <h3 className="editorial-index text-[#F5F0E6]/65">
                        ■ 07 / Prerequisites
                      </h3>
                      <ul className="space-y-1.5 text-sm text-[#F5F0E6]/80">
                        {buildPrerequisites(activeItem).map((req) => (
                          <li key={req} className="flex items-start gap-2">
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 bg-white/[0.45]"
                            />
                            <span>{req}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* RIGHT (30%): Contact Us Panel with Real Available Channels */}
                  <div className="flex flex-col justify-between gap-8 border-t border-white/[0.12] bg-white/[0.03] p-6 sm:p-8 md:border-l md:border-t-0 md:pt-20">
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <p className="editorial-index text-[#F5F0E6]/65">
                          ■ ENQUIRY
                        </p>
                        <h3 className="font-display text-2xl font-bold leading-[1.04] tracking-[-0.03em] text-[#FFFFFF]">
                          Contact Us
                        </h3>
                        <p className="text-sm leading-[1.55] text-[#F5F0E6]/70">
                          Deploy this workflow tailored to your credentials, hosting, and approval gates.
                        </p>
                      </div>

                      <div className="space-y-3 border-t border-white/[0.12] pt-4">
                        <div className="flex items-center gap-2 font-mono-label text-[11px] text-[#FFFFFF]">
                          <span
                            aria-hidden="true"
                            className="availability-dot inline-block h-2 w-2 rounded-[1px] bg-[#FFFFFF]"
                          />
                          Available for Custom Builds
                        </div>
                        <p className="font-mono-label text-[11px] text-[#F5F0E6]/65">
                          {location}
                        </p>

                        {contactEmail && (
                          <a
                            href={`mailto:${contactEmail}`}
                            className="inline-flex items-center gap-2 font-mono-label text-[11px] text-[#F5F0E6] hover:text-[#FFFFFF]"
                          >
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{contactEmail}</span>
                          </a>
                        )}

                        <ul className="space-y-2 pt-2">
                          {resolvedSocials.map((social) => {
                            const brand = resolveSocialBrand(social.label);
                            return (
                              <li key={social.href}>
                                <a
                                  href={social.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-2 font-mono-label text-[11px] text-[#F5F0E6]/75 transition-colors hover:text-[#FFFFFF]"
                                >
                                  {brand && (
                                    <BrandIcon
                                      slug={brand}
                                      className="h-3.5 w-3.5 shrink-0"
                                    />
                                  )}
                                  <span>{social.label}</span>
                                  <ArrowUpRight
                                    className="h-3 w-3 opacity-70"
                                    aria-hidden="true"
                                  />
                                </a>
                              </li>
                            );
                          })}
                        </ul>

                        <div className="flex items-start gap-2 border-t border-white/[0.12] pt-3 text-xs text-[#F5F0E6]/60">
                          <Lock
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5F0E6]"
                            aria-hidden="true"
                          />
                          <span>Private library — scoped on request.</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <Link
                        href={`/contact?ref=${encodeURIComponent(activeItem.id)}&workflow=${encodeURIComponent(activeItem.name)}`}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[#050505] transition-colors duration-150 hover:bg-transparent hover:text-[#FFFFFF]"
                      >
                        Project Enquiry
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openCallbackForItem(activeItem)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-white/[0.24] bg-[#050505] px-4 py-3 font-display text-xs font-medium uppercase tracking-[0.03em] text-[#F5F0E6] transition-colors duration-150 hover:border-[#FFFFFF] hover:text-[#FFFFFF]"
                      >
                        <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                        Request Callback
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Floating Trigger for Callback / Suggestion */}
        <button
          type="button"
          onClick={() => {
            setCallbackState({ status: "idle" });
            setCallbackOpen((prev) => !prev);
          }}
          aria-expanded={callbackOpen}
          className="fixed bottom-5 right-5 z-[65] inline-flex cursor-pointer items-center gap-2 rounded-[2px] border border-white/[0.24] bg-[#050505] px-4 py-2.5 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[#FFFFFF] transition-colors duration-150 hover:border-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#050505]"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{callbackOpen ? "Close" : "Enquire"}</span>
        </button>

        {/* Centered Callback / Suggest Modal */}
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
                tabIndex={-1}
                aria-label="Close callback popup"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                onClick={() => setCallbackOpen(false)}
                className="absolute inset-0 cursor-pointer bg-[#050505]/90"
              />

              <motion.div
                ref={callbackRef}
                tabIndex={-1}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 w-full max-w-md rounded-[4px] border border-white/[0.24] bg-[#050505] p-6 text-[#FFFFFF]"
              >
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.12] pb-3.5">
                  <div>
                    <p className="inline-flex items-center gap-1.5 editorial-index text-[11px] text-[#F5F0E6]/65">
                      <Sparkles className="h-3 w-3 text-[#FFFFFF]" aria-hidden="true" />
                      {suggestMode ? "CUSTOM REQUEST" : "QUICK CALLBACK"}
                    </p>
                    <h3 className="font-display mt-1 text-2xl font-bold tracking-[-0.03em] text-[#FFFFFF]">
                      {suggestMode ? "Suggest Automation" : "Request Callback"}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCallbackOpen(false)}
                    aria-label="Close callback popup"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-white/[0.12] bg-white/[0.04] text-[#FFFFFF] hover:border-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#050505]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {callbackWorkflow && (
                  <div className="mt-3 flex items-start justify-between gap-2 rounded-[2px] border border-white/[0.12] bg-white/[0.04] px-3 py-2">
                    <p className="font-mono-label text-[11px] leading-snug text-[#F5F0E6]">
                      {callbackWorkflow.id} — {callbackWorkflow.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => setCallbackWorkflow(null)}
                      aria-label="Clear selected workflow"
                      className="cursor-pointer text-[#F5F0E6]/65 hover:text-[#FFFFFF]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {callbackState.status === "success" ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] text-[#050505]">
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="font-display text-xl font-semibold text-[#FFFFFF]">
                      Request Received
                    </p>
                    <p className="text-sm text-[#F5F0E6]/70">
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
                        className="font-mono-label mb-1 block text-[11px] text-[#F5F0E6]/65"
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
                        className="w-full rounded-[2px] border border-white/[0.12] bg-white/[0.04] px-3 py-2.5 text-sm text-[#FFFFFF] placeholder:text-[#F5F0E6]/40 outline-none focus:border-[#FFFFFF]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cb-phone"
                        className="font-mono-label mb-1 block text-[11px] text-[#F5F0E6]/65"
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
                        className="w-full rounded-[2px] border border-white/[0.12] bg-white/[0.04] px-3 py-2.5 text-sm text-[#FFFFFF] placeholder:text-[#F5F0E6]/40 outline-none focus:border-[#FFFFFF]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cb-email"
                        className="font-mono-label mb-1 block text-[11px] text-[#F5F0E6]/65"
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
                        className="w-full rounded-[2px] border border-white/[0.12] bg-white/[0.04] px-3 py-2.5 text-sm text-[#FFFFFF] placeholder:text-[#F5F0E6]/40 outline-none focus:border-[#FFFFFF]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cb-note"
                        className="font-mono-label mb-1 block text-[11px] text-[#F5F0E6]/65"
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
                        className="w-full rounded-[2px] border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-sm text-[#FFFFFF] placeholder:text-[#F5F0E6]/40 outline-none focus:border-[#FFFFFF]"
                      />
                    </div>

                    {callbackState.status === "error" && (
                      <p
                        role="alert"
                        className="rounded-[2px] border border-white/[0.24] bg-white/[0.06] px-3 py-2 font-mono-label text-[11px] text-[#F5F0E6]"
                      >
                        {callbackState.message}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={callbackState.status === "submitting"}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[#050505] transition-colors duration-150 hover:bg-transparent hover:text-[#FFFFFF] disabled:opacity-60"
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
