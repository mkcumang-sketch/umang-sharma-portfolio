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
import { StackDeck, StackLayer } from "@/components/StackDeck";
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Brain,
  Check,
  Database,
  FileText,
  FormInput,
  Globe,
  Hash,
  Image as ImageIcon,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  Search,
  Send,
  Server,
  Share2,
  Shield,
  Sparkles,
  Table2,
  Users,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";
import type { AutomationItem, AutomationStats } from "@/data/automations";

type CallbackState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

const CATEGORY_ORDER: readonly string[] = [
  "Email Automation",
  "WhatsApp",
  "OpenAI & LLMs",
  "AI Research & RAG",
  "Telegram",
  "Google Drive & Sheets",
  "PDF & Document Processing",
  "DevOps",
  "Security & AI Guardrails",
  "Integrations & Ops",
  "Slack",
  "Notion",
  "Airtable",
  "Database & Storage",
  "Social Media",
  "WordPress",
  "Forms & Surveys",
  "HR & Recruitment",
  "Discord",
  "AI & Media",
];

interface CategoryTheme {
  accent: string;
  rgb: string;
  icon: LucideIcon;
  tagline: string;
}

const DEFAULT_THEME: CategoryTheme = {
  accent: "#E11D48",
  rgb: "225, 29, 72",
  icon: Workflow,
  tagline: "Automated multi-step workflows, webhooks, and operational pipelines.",
};

const CATEGORY_THEMES = new Map<string, CategoryTheme>([
  [
    "Email Automation",
    {
      accent: "#F5F0E6",
      rgb: "245, 240, 230",
      icon: Mail,
      tagline: "Inbox triage, classification, draft generation, and approval-gated replies.",
    },
  ],
  [
    "WhatsApp",
    {
      accent: "#F5F0E6",
      rgb: "245, 240, 230",
      icon: MessageCircle,
      tagline: "Lead capture, qualification bots, automated replies, and follow-up flows.",
    },
  ],
  [
    "OpenAI & LLMs",
    {
      accent: "#E11D48",
      rgb: "225, 29, 72",
      icon: Brain,
      tagline: "Prompt orchestration, structured output parsing, memory, and agent routing.",
    },
  ],
  [
    "AI Research & RAG",
    {
      accent: "#E11D48",
      rgb: "225, 29, 72",
      icon: Sparkles,
      tagline: "Vector retrieval, scraping, semantic ranking, and citation-backed assistants.",
    },
  ],
  [
    "Telegram",
    {
      accent: "#E11D48",
      rgb: "225, 29, 72",
      icon: Send,
      tagline: "Bot commands, voice/image assistants, real-time alerts, and RAG chat.",
    },
  ],
  [
    "Google Drive & Sheets",
    {
      accent: "#F5F0E6",
      rgb: "245, 240, 230",
      icon: Table2,
      tagline: "Spreadsheet sync, lead logs, reporting pipelines, and document automation.",
    },
  ],
  [
    "PDF & Document Processing",
    {
      accent: "#C41E3A",
      rgb: "196, 30, 58",
      icon: FileText,
      tagline: "OCR extraction, invoice parsing, PII scrubbing, and branded PDF generation.",
    },
  ],
  [
    "DevOps",
    {
      accent: "#E11D48",
      rgb: "225, 29, 72",
      icon: Server,
      tagline: "Uptime monitoring, disk watchdogs, Docker control, and execution diagnostics.",
    },
  ],
  [
    "Security & AI Guardrails",
    {
      accent: "#E11D48",
      rgb: "225, 29, 72",
      icon: Shield,
      tagline: "HMAC webhook guards, read-only SQL checks, invoice math, and PII scrubbing.",
    },
  ],
  [
    "Integrations & Ops",
    {
      accent: "#E11D48",
      rgb: "225, 29, 72",
      icon: Workflow,
      tagline: "Cross-platform API sync, approvals, CRM routing, and back-office automation.",
    },
  ],
  [
    "Slack",
    {
      accent: "#C41E3A",
      rgb: "196, 30, 58",
      icon: Hash,
      tagline: "Slash-command bots, security alerts, ticketing triage, and team KB chat.",
    },
  ],
  [
    "Notion",
    {
      accent: "#F5F0E6",
      rgb: "245, 240, 230",
      icon: FileText,
      tagline: "Knowledge-base assistants, page syncing, research logs, and vector indexing.",
    },
  ],
  [
    "Airtable",
    {
      accent: "#F5F0E6",
      rgb: "245, 240, 230",
      icon: Table2,
      tagline: "AI base chat, job intake, meeting summaries, and HubSpot/Obsidian bridges.",
    },
  ],
  [
    "Database & Storage",
    {
      accent: "#E11D48",
      rgb: "225, 29, 72",
      icon: Database,
      tagline: "Conversational SQL, schema-only querying, Supabase, and MongoDB agents.",
    },
  ],
  [
    "Social Media",
    {
      accent: "#E11D48",
      rgb: "225, 29, 72",
      icon: Share2,
      tagline: "Multi-platform repurposing, trend digests, DM agents, and banner automation.",
    },
  ],
  [
    "WordPress",
    {
      accent: "#F5F0E6",
      rgb: "245, 240, 230",
      icon: Globe,
      tagline: "Automated drafting, tagging, categorization, and RAG content chatbots.",
    },
  ],
  [
    "Forms & Surveys",
    {
      accent: "#F5F0E6",
      rgb: "245, 240, 230",
      icon: FormInput,
      tagline: "Interactive intake interviews, lead qualification, and automated routing.",
    },
  ],
  [
    "HR & Recruitment",
    {
      accent: "#C41E3A",
      rgb: "196, 30, 58",
      icon: Users,
      tagline: "CV screening, helpdesk assistants, policy Q&A, and hiring evaluations.",
    },
  ],
  [
    "Discord",
    {
      accent: "#C41E3A",
      rgb: "196, 30, 58",
      icon: MessageSquare,
      tagline: "AI bots, scheduled feeds, video summaries, and community notifications.",
    },
  ],
  [
    "AI & Media",
    {
      accent: "#C41E3A",
      rgb: "196, 30, 58",
      icon: ImageIcon,
      tagline: "Automated image generation, visual enrichment, and creative media pipelines.",
    },
  ],
]);

function getCategoryTheme(category: string): CategoryTheme {
  return CATEGORY_THEMES.get(category) ?? DEFAULT_THEME;
}

function slugifyCategory(category: string): string {
  return `cat-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

function buildOverviewText(item: AutomationItem): string {
  const cleanTitle = item.name.replace(/^TRUV\s*—\s*/i, "").trim();
  const theme = getCategoryTheme(item.category);
  const triggerPhrase = item.triggers.join(", ");
  const complexityTier =
    item.nodes >= 40
      ? "multi-branch enterprise orchestration"
      : item.nodes >= 18
        ? "multi-step production workflow"
        : "focused modular pipeline";

  return `${cleanTitle} is a ${complexityTier} (${item.nodes} engineered nodes) triggered via ${triggerPhrase}. ${theme.tagline}`;
}

function getOrbSizeClasses(nodes: number): string {
  if (nodes >= 35) return "h-20 w-20 md:h-[84px] md:w-[84px]";
  if (nodes >= 16) return "h-16 w-16 md:h-[70px] md:w-[70px]";
  return "h-14 w-14 md:h-[60px] md:w-[60px]";
}

interface HoverState {
  item: AutomationItem;
  theme: CategoryTheme;
  x: number;
  y: number;
}

type OrbMotionMode = "orbital" | "wave" | "breathe";

const MOTION_MODES: readonly OrbMotionMode[] = ["orbital", "wave", "breathe"];

const MOTION_LABELS = new Map<OrbMotionMode, string>([
  ["orbital", "ORBITAL DRIFT"],
  ["wave", "HARMONIC WAVE"],
  ["breathe", "DEPTH BREATH"],
]);

function FloatingOrb({
  item,
  orbIdx,
  theme,
  motionMode,
  isSearching,
  isMatch,
  onSelect,
  onHover,
  onHoverEnd,
}: {
  item: AutomationItem;
  orbIdx: number;
  theme: CategoryTheme;
  motionMode: OrbMotionMode;
  isSearching: boolean;
  isMatch: boolean;
  onSelect: (item: AutomationItem) => void;
  onHover: (state: HoverState) => void;
  onHoverEnd: () => void;
}) {
  const pullRef = useRef<HTMLDivElement>(null);

  const Icon = theme.icon;
  const sizeClasses = getOrbSizeClasses(item.nodes);
  const staggerOffset =
    orbIdx % 3 === 1
      ? "md:translate-y-2"
      : orbIdx % 3 === 2
        ? "md:-translate-y-1.5"
        : "";

  const dur =
    motionMode === "orbital"
      ? (6.4 + (orbIdx % 5) * 0.7).toFixed(2)
      : motionMode === "wave"
        ? (4.4 + (orbIdx % 4) * 0.35).toFixed(2)
        : (5.0 + (orbIdx % 5) * 0.55).toFixed(2);
  const delay =
    motionMode === "wave"
      ? (-(orbIdx % 12) * 0.22).toFixed(2)
      : (-(orbIdx % 7) * 0.75).toFixed(2);

  const motionClass =
    motionMode === "orbital"
      ? "orb-motion-orbital"
      : motionMode === "wave"
        ? "orb-motion-wave"
        : "orb-motion-breathe";

  function handlePointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.pointerType === "touch") return;
    if (pullRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      pullRef.current.style.transform = `translate3d(${(dx * 6).toFixed(1)}px, ${(dy * 6).toFixed(1)}px, 0)`;
    }
    onHover({ item, theme, x: e.clientX, y: e.clientY });
  }

  function handlePointerLeave() {
    if (pullRef.current) {
      pullRef.current.style.transform = "translate3d(0, 0, 0)";
    }
    onHoverEnd();
  }

  return (
    <div
      className={`flex flex-col items-center gap-2 transition-opacity duration-200 ${staggerOffset} ${
        isSearching
          ? isMatch
            ? "opacity-100"
            : "pointer-events-none opacity-15"
          : "opacity-100"
      }`}
    >
      <div
        ref={pullRef}
        className="transition-transform duration-200 ease-out"
      >
        <div
          className={motionClass}
          style={
            {
              "--orb-dur": `${dur}s`,
              "--orb-delay": `${delay}s`,
            } as React.CSSProperties
          }
        >
          <button
            type="button"
            onClick={() => onSelect(item)}
            onPointerEnter={(e) => {
              if (e.pointerType === "touch") return;
              onHover({ item, theme, x: e.clientX, y: e.clientY });
            }}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            aria-label={`${item.id} ${item.name} (${item.nodes} nodes)`}
            style={{
              borderColor:
                isSearching && isMatch
                  ? theme.accent
                  : `rgba(${theme.rgb}, 0.35)`,
              background: `radial-gradient(circle at 35% 30%, rgba(${theme.rgb}, 0.2), rgba(8, 11, 20, 0.94) 72%)`,
            }}
            className={`orb-circle group relative flex ${sizeClasses} cursor-pointer flex-col items-center justify-center border transition-transform duration-200 hover:scale-[1.14] focus-visible:scale-[1.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}
          >
            {/* Spinning conic-gradient halo ring visible on hover/focus only */}
            <span
              aria-hidden="true"
              className="orb-circle orb-halo-spin pointer-events-none absolute -inset-[5px] opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
              style={{
                background: `conic-gradient(from 0deg, transparent 0deg, ${theme.accent} 70deg, transparent 140deg, rgba(${theme.rgb}, 0.5) 260deg, transparent 360deg)`,
                WebkitMask:
                  "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))",
                mask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))",
              }}
            />

            <Icon
              className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:scale-110"
              style={{ color: theme.accent }}
              aria-hidden="true"
            />
            <span className="relative z-10 mt-1 font-mono-label text-[8px] font-medium tracking-[0.06em] text-white/80">
              {item.nodes}n
            </span>
          </button>
        </div>
      </div>

      <span className="font-mono-label text-[9px] uppercase tracking-[0.1em] text-white/60">
        {item.id}
      </span>
    </div>
  );
}

export function AutomationsCatalog({
  items,
  categories,
  stats,
}: {
  items: readonly AutomationItem[];
  categories: readonly string[];
  triggers: readonly string[];
  stats: AutomationStats;
}) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [hovered, setHovered] = useState<HoverState | null>(null);
  const [activeItem, setActiveItem] = useState<AutomationItem | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  // Apply slim PS5 scrollbar to the viewport document scrollbar while on /automations
  useEffect(() => {
    document.documentElement.classList.add("automations-scroll");
    return () => {
      document.documentElement.classList.remove("automations-scroll");
    };
  }, []);

  // Debounce search filter (120ms) for zero typing stutter across 736 items
  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedQuery(query), 120);
    return () => window.clearTimeout(id);
  }, [query]);

  // Pause idle CSS orb animations while actively scrolling so GPU budget goes 100% to scroll
  useEffect(() => {
    let timer = 0;
    const onScroll = () => {
      const el = rootRef.current;
      if (!el) return;
      el.setAttribute("data-scrolling", "true");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        el.removeAttribute("data-scrolling");
      }, 140);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, []);

  // Floating "Drop Your Number" Popup state
  const [callbackOpen, setCallbackOpen] = useState(false);
  const [callbackWorkflow, setCallbackWorkflow] = useState<AutomationItem | null>(
    null,
  );
  const [suggestMode, setSuggestMode] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadNote, setLeadNote] = useState("");
  const [leadWebsite, setLeadWebsite] = useState(""); // honeypot
  const [callbackState, setCallbackState] = useState<CallbackState>({
    status: "idle",
  });

  const maxNodes = useMemo(
    () => items.reduce((max, item) => Math.max(max, item.nodes), 1),
    [items],
  );

  // Group all items in curated order
  const sections = useMemo(() => {
    const bucketMap = new Map<string, AutomationItem[]>();
    for (const item of items) {
      const existing = bucketMap.get(item.category);
      if (existing) {
        existing.push(item);
      } else {
        bucketMap.set(item.category, [item]);
      }
    }

    const orderedNames = [
      ...CATEGORY_ORDER.filter((cat) => bucketMap.has(cat)),
      ...categories.filter((cat) => !CATEGORY_ORDER.includes(cat)),
    ];

    const q = debouncedQuery.trim().toLowerCase();

    return orderedNames
      .map((category) => {
        const allItems = bucketMap.get(category) ?? [];
        const matchedIds = new Set<string>();
        for (const item of allItems) {
          if (
            !q ||
            item.name.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q) ||
            item.id.toLowerCase().includes(q) ||
            item.triggers.some((t) => t.toLowerCase().includes(q))
          ) {
            matchedIds.add(item.id);
          }
        }
        return {
          category,
          slug: slugifyCategory(category),
          theme: getCategoryTheme(category),
          items: allItems,
          matchedIds,
          matchCount: matchedIds.size,
        };
      })
      .filter((section) => (!q ? true : section.matchCount > 0));
  }, [items, categories, debouncedQuery]);

  const totalMatches = useMemo(
    () => sections.reduce((sum, s) => sum + s.matchCount, 0),
    [sections],
  );

  const isSearching = debouncedQuery.trim().length > 0;

  // Close drawer/popup on Escape
  useEffect(() => {
    if (!activeItem && !callbackOpen) return;
    if (activeItem) {
      document.body.style.overflow = "hidden";
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (callbackOpen) {
          setCallbackOpen(false);
        } else if (activeItem) {
          setActiveItem(null);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeItem, callbackOpen]);

  function scrollToCategory(slug: string) {
    const el = document.getElementById(slug);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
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

  // Smart edge-flipping position for desktop hover tooltip
  const tooltipStyle = useMemo(() => {
    if (!hovered || typeof window === "undefined") return undefined;
    const tooltipW = 280;
    const tooltipH = 148;
    const flipX = hovered.x + 22 + tooltipW > window.innerWidth - 16;
    const flipY = hovered.y + 22 + tooltipH > window.innerHeight - 16;
    return {
      left: flipX ? Math.max(12, hovered.x - tooltipW - 18) : hovered.x + 18,
      top: flipY ? Math.max(96, hovered.y - tooltipH - 14) : hovered.y + 18,
    };
  }, [hovered]);

  const matchLabel = isSearching
    ? `${totalMatches} workflow${totalMatches === 1 ? "" : "s"} matching "${query.trim()}"`
    : `All ${stats.totalWorkflows} systems`;

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        className="automations-scroll relative min-h-screen w-full overflow-x-clip bg-[#030306] text-[#F5F5F5]"
      >
        {/* Top glowing scroll progress bar (blue → cyan → violet) */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="pointer-events-none fixed left-0 right-0 top-0 z-[85] h-[2px] origin-left bg-gradient-to-r from-[#C41E3A] via-[#E11D48] to-[#F5F0E6] shadow-[0_0_12px_rgba(225, 29, 72,0.65)] will-change-transform"
        />
        {/* Fixed PS5 ambient backdrop (pure radial gradients — zero blur repaint cost) */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_50%_15%,rgba(196, 30, 58,0.14),rgba(15,23,42,0.18)_45%,#030306_82%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -left-24 top-1/3 z-0 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(225, 29, 72,0.09),transparent_68%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -right-24 bottom-1/4 z-0 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(196, 30, 58,0.1),transparent_68%)]"
        />

        {/* Sticky Frosted-Glass Top Header */}
        <header className="sticky top-0 z-[70] border-b border-white/10 bg-[#030306]/80 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-10">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Left: Back + Title + Counter */}
              <div className="flex items-center gap-3">
                <Link
                  href="/"
                  aria-label="Back to home"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-white/15 bg-white/[0.04] text-white/80 transition-colors hover:border-white hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-xl font-bold uppercase tracking-[0.02em] text-white sm:text-2xl">
                    Automation for Everything
                  </h1>
                  <span className="popup-pill hidden border border-[#E11D48]/30 bg-[#E11D48]/10 px-2.5 py-0.5 font-mono-label text-[9px] uppercase tracking-[0.14em] text-[#F5F0E6] sm:inline-flex">
                    {stats.totalWorkflows} Systems ·{" "}
                    {stats.totalNodes.toLocaleString()} Nodes
                  </span>
                </div>
              </div>

              {/* Center: Live Search Bar */}
              <div className="relative order-3 w-full md:order-2 md:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8A]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tools, e.g. Email, WhatsApp, Invoice..."
                  aria-label="Search automations"
                  className="w-full border border-white/15 bg-white/[0.05] py-2 pl-9 pr-9 text-xs text-white placeholder:text-white/45 outline-none transition-colors focus:border-[#E11D48]/70 sm:text-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-white/60 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Right: Live Match Counter */}
              <div className="order-2 flex items-center gap-2 md:order-3">
                <span className="border border-white/12 bg-black/50 px-3 py-1.5 font-mono-label text-[9px] uppercase tracking-[0.14em] text-[#E11D48]">
                  {matchLabel}
                </span>
              </div>
            </div>

            {/* Compact Horizontal Scrollable Category Jump Pills */}
            <nav
              aria-label="Jump to automation category"
              className="automations-scroll flex items-center gap-1.5 overflow-x-auto pb-1.5"
            >
              {sections.map((section) => (
                <button
                  key={section.slug}
                  type="button"
                  onClick={() => scrollToCategory(section.slug)}
                  className="shrink-0 cursor-pointer border border-white/12 bg-white/[0.03] px-2.5 py-1 font-mono-label text-[9px] uppercase tracking-[0.13em] text-white/75 transition-colors hover:border-white/50 hover:bg-white/[0.08] hover:text-white"
                >
                  {section.category}{" "}
                  <span className="text-white/40">
                    ({isSearching ? section.matchCount : section.items.length})
                  </span>
                </button>
              ))}
            </nav>
          </div>
        </header>

        <StackDeck>
        {/* Layer z-10: Sticky Hero Band with Available Tools Directory & Suggest a Tool Bar */}
        <StackLayer first zIndex={10} bgClass="bg-transparent" centerContent>
          <section className="px-5 pt-12 pb-16 sm:px-6 lg:px-12">
            <div className="mx-auto max-w-[1440px]">
              <div className="space-y-4">
                <p className="editorial-index text-[#E11D48]">
                  ■ {stats.categoriesCount} PLATFORMS &amp; CATEGORIES
                </p>
                <h2 className="font-display text-4xl font-bold uppercase leading-[1.12] tracking-[0.02em] text-white sm:text-6xl lg:text-7xl">
                  {stats.totalWorkflows} SYSTEMS · {stats.totalNodes.toLocaleString()} NODES
                </h2>
                <p className="max-w-xl text-[15px] leading-[1.65] tracking-[0.01em] text-[#A1A1AA] md:text-base">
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

              {/* Available Tools & Platforms Wall */}
              <div className="mt-8 flex flex-wrap gap-2.5 sm:gap-3">
                {sections.map((section, idx) => {
                  const Icon = section.theme.icon;
                  const count = isSearching
                    ? section.matchCount
                    : section.items.length;
                  return (
                    <motion.button
                      key={section.slug}
                      type="button"
                      onClick={() => scrollToCategory(section.slug)}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.35,
                        delay: Math.min(idx * 0.025, 0.4),
                        ease: "easeOut",
                      }}
                      whileHover={{ y: -2 }}
                      className="popup-pill group inline-flex cursor-pointer items-center gap-2 border border-white/14 bg-[#0B0F1A] px-3.5 py-2 text-left transition-colors hover:border-[#E11D48]/60 hover:bg-[#22060B]"
                    >
                      <Icon
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: section.theme.accent }}
                        aria-hidden="true"
                      />
                      <span className="font-mono-label text-[10px] uppercase tracking-[0.12em] text-white/90 group-hover:text-white">
                        {section.category}
                      </span>
                      <span
                        className="font-mono-label text-[10px] font-medium"
                        style={{ color: section.theme.accent }}
                      >
                        · {count}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Compact "Suggest a Tool" Glass Bar */}
              <div className="mt-8 inline-flex flex-wrap items-center gap-4 border border-white/14 bg-[#080B14] px-5 py-3.5">
                <span className="text-sm text-[#D4D4D8]">
                  Don&apos;t see your tool?
                </span>
                <button
                  type="button"
                  onClick={openSuggestToolPopup}
                  className="btn-wipe btn-wipe-white inline-flex cursor-pointer items-center gap-2 px-4 py-2 editorial-index text-[10px] font-medium"
                >
                  SUGGEST A TOOL
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        </StackLayer>

        {/* Empty search state */}
        {sections.length === 0 && (
          <StackLayer zIndex={11} bgClass="bg-[#050508]" minHeightClass="min-h-[70vh]" centerContent>
            <section className="px-5 py-20 sm:px-6 lg:px-12">
              <div className="mx-auto max-w-lg border border-white/12 bg-[#080B14]/75 p-12 text-center backdrop-blur-md">
                <Bot
                  className="mx-auto mb-4 h-8 w-8 text-[#E11D48]"
                  aria-hidden="true"
                />
                <p className="font-display text-3xl uppercase text-white">
                  NO MATCHING WORKFLOWS
                </p>
                <p className="mt-2 text-sm text-[#A1A1AA]">
                  Try Email, WhatsApp, Invoice, RAG, or DevOps.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="btn-wipe btn-wipe-white cursor-pointer px-6 py-2.5 editorial-index text-[10px]"
                  >
                    CLEAR SEARCH
                  </button>
                  <button
                    type="button"
                    onClick={openSuggestToolPopup}
                    className="btn-wipe btn-wipe-dark cursor-pointer px-6 py-2.5 editorial-index text-[10px]"
                  >
                    SUGGEST A TOOL
                  </button>
                </div>
              </div>
            </section>
          </StackLayer>
        )}

        {/* Consecutive Overlapping Category Curtain Layers (z-11 .. z-30) */}
        <main className="relative">
          {sections.map((section, sectionIdx) => {
            const Icon = section.theme.icon;
            const motionMode =
              MOTION_MODES.at(sectionIdx % MOTION_MODES.length) ?? "orbital";
            const motionLabel = MOTION_LABELS.get(motionMode) ?? "ORBITAL DRIFT";
            const layerBg =
              sectionIdx % 2 === 0 ? "bg-[#050508]" : "bg-[#07080d]";

            return (
              <StackLayer
                key={section.slug}
                id={section.slug}
                zIndex={11 + sectionIdx}
                bgClass={layerBg}
                minHeightClass="min-h-[85vh]"
              >
                <section className="cat-content-cv scroll-mt-36 px-5 py-20 sm:px-6 md:py-24 lg:px-12">
                  <div className="mx-auto max-w-[1440px]">
                    {/* Section Header */}
                    <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                      <div>
                        <div className="mb-3 flex flex-wrap items-center gap-2.5">
                          <span
                            className="inline-flex h-7 w-7 items-center justify-center border bg-black/50"
                            style={{
                              borderColor: `rgba(${section.theme.rgb}, 0.4)`,
                              color: section.theme.accent,
                            }}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <span className="editorial-index text-[10px] text-[#8A8A8A]">
                            {String(sectionIdx + 1).padStart(2, "0")} / {motionLabel}
                          </span>
                          <span
                            className="popup-pill border px-2.5 py-0.5 font-mono-label text-[9px] uppercase tracking-[0.14em]"
                            style={{
                              borderColor: `rgba(${section.theme.rgb}, 0.35)`,
                              backgroundColor: `rgba(${section.theme.rgb}, 0.08)`,
                              color: section.theme.accent,
                            }}
                          >
                            {isSearching
                              ? `${section.matchCount} of ${section.items.length} Systems`
                              : `${section.items.length} Systems`}
                          </span>
                        </div>
                        <h2 className="font-display text-4xl font-bold uppercase leading-[1.12] tracking-[0.02em] text-white sm:text-5xl lg:text-6xl">
                          {section.category}
                        </h2>
                        <p className="mt-2.5 max-w-2xl text-[15px] leading-[1.65] text-[#A1A1AA] md:text-base">
                          {section.theme.tagline}
                        </p>
                      </div>
                    </div>

                    {/* GPU-friendly reveal container (transform + opacity only, zero blur filter) */}
                    <motion.div
                      initial={{ opacity: 0, y: 18, scale: 0.96 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.06 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="flex flex-wrap justify-center gap-6 sm:justify-start md:gap-8"
                    >
                      {section.items.map((item, orbIdx) => (
                        <FloatingOrb
                          key={item.id}
                          item={item}
                          orbIdx={orbIdx}
                          theme={section.theme}
                          motionMode={motionMode}
                          isSearching={isSearching}
                          isMatch={section.matchedIds.has(item.id)}
                          onSelect={(chosen) => setActiveItem(chosen)}
                          onHover={(state) => setHovered(state)}
                          onHoverEnd={() => setHovered(null)}
                        />
                      ))}
                    </motion.div>
                  </div>
                </section>
              </StackLayer>
            );
          })}
        </main>
        </StackDeck>

        {/* Desktop Hover Glass Tooltip */}
        <AnimatePresence>
          {hovered && !activeItem && tooltipStyle && (
            <motion.div
              key={hovered.item.id}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.14 }}
              style={tooltipStyle}
              className="popup-glass-card pointer-events-none fixed z-[75] w-[280px] border border-white/20 bg-black/85 p-4 shadow-2xl backdrop-blur-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="editorial-index text-[9px]"
                  style={{ color: hovered.theme.accent }}
                >
                  {hovered.item.id}
                </span>
                <span className="border border-white/15 px-1.5 py-0.5 font-mono-label text-[8px] uppercase tracking-[0.12em] text-white/85">
                  {hovered.item.category}
                </span>
              </div>
              <p className="font-display mt-2 line-clamp-2 text-lg font-bold uppercase leading-tight text-white">
                {hovered.item.name}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono-label text-[8px] uppercase text-white">
                  {hovered.item.nodes} nodes
                </span>
                {hovered.item.triggers.slice(0, 2).map((trigger) => (
                  <span
                    key={trigger}
                    className="border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono-label text-[8px] uppercase text-white/75"
                  >
                    {trigger}
                  </span>
                ))}
              </div>
              <p className="mt-2.5 font-mono-label text-[9px] uppercase tracking-[0.14em] text-[#E11D48]">
                Click for details →
              </p>
            </motion.div>
          )}
        </AnimatePresence>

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
                transition={{ duration: 0.22 }}
                onClick={() => setActiveItem(null)}
                className="absolute inset-0 cursor-pointer bg-black/75 backdrop-blur-sm"
              />

              <motion.aside
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", stiffness: 280, damping: 32 }}
                className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-white/15 bg-[#060912]/95 p-6 shadow-2xl backdrop-blur-2xl sm:p-10"
              >
                <div className="flex items-start justify-between gap-4 border-b border-white/12 pb-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="editorial-index text-[10px] text-[#E11D48]">
                        {activeItem.id}
                      </span>
                      <span className="border border-white/15 bg-white/[0.04] px-2.5 py-0.5 editorial-index text-[9px] text-white">
                        {activeItem.category}
                      </span>
                    </div>
                    <h2 className="font-display mt-3 text-3xl font-bold uppercase leading-tight text-white sm:text-4xl">
                      {activeItem.name}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveItem(null)}
                    aria-label="Close drawer"
                    className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-white/15 text-white transition-colors hover:bg-white hover:text-[#050505]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex-1 space-y-8 py-8">
                  {/* Nodes count + Complexity bar */}
                  <div>
                    <div className="mb-2 flex items-center justify-between editorial-index text-[10px]">
                      <span className="text-[#8A8A8A]">
                        ENGINEERED COMPLEXITY
                      </span>
                      <span className="text-white">
                        {activeItem.nodes} NODES
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden border border-white/10 bg-white/[0.05]">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: drawerComplexityPct / 100 }}
                        transition={{ duration: 0.65, ease: "easeOut" }}
                        className="h-full origin-left bg-[linear-gradient(90deg,#E11D48,#E11D48,#FFFFFF)]"
                      />
                    </div>
                  </div>

                  {/* Trigger Flow Chips */}
                  <div>
                    <p className="editorial-index mb-3 text-[10px] text-[#8A8A8A]">
                      ■ TRIGGER FLOW
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeItem.triggers.map((trigger) => (
                        <span
                          key={trigger}
                          className="border border-[#E11D48]/30 bg-[#E11D48]/10 px-3 py-1.5 font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#F5F0E6]"
                        >
                          {trigger}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Functional Overview */}
                  <div>
                    <p className="editorial-index mb-3 text-[10px] text-[#8A8A8A]">
                      ■ OVERVIEW / WHAT IT DOES
                    </p>
                    <p className="text-sm leading-relaxed text-[#D4D4D8] sm:text-base">
                      {buildOverviewText(activeItem)}
                    </p>
                  </div>

                  {/* Attribution */}
                  <div className="border-t border-white/10 pt-5">
                    <p className="editorial-index text-[10px] text-[#8A8A8A]">
                      ATTRIBUTION
                    </p>
                    <p className="mt-1 font-mono-label text-xs uppercase tracking-[0.14em] text-white">
                      {activeItem.author} · {activeItem.brand}
                    </p>
                  </div>

                  {/* Private Blueprint Notice */}
                  <div className="flex items-start gap-3 border border-white/12 bg-white/[0.03] p-4">
                    <Lock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]"
                      aria-hidden="true"
                    />
                    <p className="text-xs leading-[1.65] text-[#A1A1AA]">
                      Private library — contact for custom deployment.
                    </p>
                  </div>
                </div>

                {/* Drawer CTA */}
                <div className="border-t border-white/12 pt-5">
                  <button
                    type="button"
                    onClick={() => openCallbackForItem(activeItem)}
                    className="btn-wipe btn-wipe-white inline-flex w-full cursor-pointer items-center justify-center gap-2 px-6 py-4 editorial-index text-[11px] font-medium"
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
        <motion.button
          type="button"
          onClick={() => {
            setCallbackState({ status: "idle" });
            setCallbackOpen((prev) => !prev);
          }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          aria-expanded={callbackOpen}
          className="popup-pill fixed bottom-6 right-5 z-[65] inline-flex cursor-pointer items-center gap-2.5 border border-white/20 bg-black/80 px-5 py-3 editorial-index text-[10px] font-medium text-white shadow-[0_0_24px_rgba(225, 29, 72,0.35)] backdrop-blur-xl transition-colors hover:border-[#E11D48]"
        >
          <span
            aria-hidden="true"
            className="availability-dot h-2 w-2 rounded-full bg-[#E11D48]"
          />
          <PhoneCall className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
          <span>{callbackOpen ? "CLOSE" : "DROP YOUR NUMBER"}</span>
        </motion.button>

        {/* Floating Side Callback Popup Card */}
        <AnimatePresence>
          {callbackOpen && (
            <motion.div
              role="dialog"
              aria-modal="false"
              aria-label="Request a callback"
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="popup-glass-card fixed bottom-20 right-5 z-[90] w-[92vw] max-w-sm border border-white/15 bg-black/85 p-5 shadow-2xl backdrop-blur-2xl"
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
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 text-white/80 hover:bg-white hover:text-[#050505]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {suggestMode && !callbackWorkflow && (
                <div className="mt-3 flex items-start justify-between gap-2 border border-[#E11D48]/30 bg-[#E11D48]/10 px-3 py-2">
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
                <div className="mt-3 flex items-start justify-between gap-2 border border-[#E11D48]/30 bg-[#E11D48]/10 px-3 py-2">
                  <p className="font-mono-label text-[10px] leading-snug text-[#F5F0E6]">
                    Interested in: {callbackWorkflow.id} —{" "}
                    {callbackWorkflow.name}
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
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center gap-3 py-8 text-center"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 320, damping: 20 }}
                    className="popup-pill flex h-12 w-12 items-center justify-center border border-[#E11D48]/50 bg-[#E11D48]/15 text-[#E11D48]"
                  >
                    <Check className="h-6 w-6" aria-hidden="true" />
                  </motion.div>
                  <p className="font-display text-xl uppercase text-white">
                    REQUEST RECEIVED
                  </p>
                  <p className="text-xs text-[#A1A1AA]">
                    {callbackState.message}
                  </p>
                </motion.div>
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
                      className="font-mono-label mb-1 block text-[9px] uppercase tracking-[0.18em] text-white/75"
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
                      className="w-full border border-white/12 bg-white/[0.05] px-3 py-2.5 text-xs text-white placeholder:text-white/40 outline-none focus:border-[#E11D48]/60"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cb-phone"
                      className="font-mono-label mb-1 block text-[9px] uppercase tracking-[0.18em] text-white/75"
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
                      className="w-full border border-white/12 bg-white/[0.05] px-3 py-2.5 text-xs text-white placeholder:text-white/40 outline-none focus:border-[#E11D48]/60"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cb-email"
                      className="font-mono-label mb-1 block text-[9px] uppercase tracking-[0.18em] text-white/75"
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
                      className="w-full border border-white/12 bg-white/[0.05] px-3 py-2.5 text-xs text-white placeholder:text-white/40 outline-none focus:border-[#E11D48]/60"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cb-note"
                      className="font-mono-label mb-1 block text-[9px] uppercase tracking-[0.18em] text-white/75"
                    >
                      QUICK NOTE (OPTIONAL)
                    </label>
                    <textarea
                      id="cb-note"
                      rows={2}
                      maxLength={1000}
                      placeholder="Timeline, volume, or stack details..."
                      value={leadNote}
                      onChange={(e) => setLeadNote(e.target.value)}
                      className="w-full border border-white/12 bg-white/[0.05] px-3 py-2 text-xs text-white placeholder:text-white/40 outline-none focus:border-[#E11D48]/60"
                    />
                  </div>

                  {callbackState.status === "error" && (
                    <p
                      role="alert"
                      className="border border-white/40 bg-white/[0.05] px-3 py-2 font-mono-label text-[10px] text-white"
                    >
                      {callbackState.message}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={callbackState.status === "submitting"}
                    className="btn-wipe btn-wipe-white inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-3 editorial-index text-[10px] font-medium disabled:opacity-60"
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
