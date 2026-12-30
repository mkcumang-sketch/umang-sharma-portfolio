import { existsSync } from "node:fs";
import { prisma } from "@/lib/db";

export type SafeProjectStatus = "SHIPPED" | "IN_PROGRESS" | "ARCHIVED";

export interface SocialLink {
  label: string;
  href: string;
}

export interface PortfolioMediaRef {
  url: string;
  alt: string;
}

export interface PortfolioSettings {
  heroTitle: string;
  heroSubtitle: string;
  location: string;
  roleLine: string;
  availabilityText: string;
  availabilityActive: boolean;
  contactEmail: string | null;
  contactPhone: string | null;
  heroPortraitMedia: PortfolioMediaRef | null;
  aboutFrame1Media: PortfolioMediaRef | null;
  aboutFrame2Media: PortfolioMediaRef | null;
  contactMedia: PortfolioMediaRef | null;
  contactVideoUrl: string | null;
  aboutManifesto: string;
  aboutSplitOneTitle: string;
  aboutSplitOneBody: string;
  aboutSplitTwoTitle: string;
  aboutSplitTwoBullets: string[];
  workflowSteps: string[];
  socialLinks: SocialLink[];
}

export interface PortfolioProject {
  id: string;
  indexLabel: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  problem: string;
  solution: string;
  architecture: string;
  contribution: string;
  stackTags: string[];
  liveUrl: string | null;
  additionalUrls: Array<{ label: string; url: string }>;
  repoUrl: string | null;
  status: SafeProjectStatus;
  featured: boolean;
  coverMediaUrl: string | null;
  coverMediaAlt: string;
  coverVideoUrl: string | null;
  galleryMedia: PortfolioMediaRef[];
  slotCode: string;
  note?: string;
}

export interface PortfolioCapability {
  id: string;
  indexLabel: string;
  title: string;
  description: string;
  previewMediaUrl: string | null;
  previewMediaAlt: string;
  slotCode: string;
}

export interface PortfolioExperience {
  id: string;
  indexLabel: string;
  organisation: string;
  role: string;
  periodLabel: string;
  description: string;
  verified: boolean;
}

export interface PortfolioEducation {
  id: string;
  label: string;
  institution: string;
  period: string;
  details: string;
}

export interface PortfolioData {
  source: "database" | "fallback";
  settings: PortfolioSettings;
  projects: PortfolioProject[];
  capabilities: PortfolioCapability[];
  experiences: PortfolioExperience[];
  education: PortfolioEducation[];
}

/**
 * Validates external URLs strictly to http:// or https:// before rendering in href.
 */
export function getSafeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

const SAFE_LOCAL_MEDIA_PATH =
  /^\/(?:api\/media|images\/defaults)\/[a-zA-Z0-9][a-zA-Z0-9._%-]{0,160}$/;

const SAFE_LOCAL_VIDEO_PATH =
  /^\/videos\/[a-zA-Z0-9][a-zA-Z0-9._%-]{0,160}\.(?:mp4|webm)$/i;

/**
 * Validates image URLs (either safe `/api/media/<key>`, `/images/defaults/<file>`,
 * or explicit `https:`/`http:` URLs).
 */
export function getSafeImageUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes("..") || trimmed.includes("\\") || trimmed.includes("\0")) {
    return null;
  }
  if (SAFE_LOCAL_MEDIA_PATH.test(trimmed)) {
    return trimmed;
  }
  return getSafeExternalUrl(trimmed);
}

export function getSafeVideoUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes("..") || trimmed.includes("\\") || trimmed.includes("\0")) {
    return null;
  }
  if (SAFE_LOCAL_VIDEO_PATH.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const lowerPath = parsed.pathname.toLowerCase();
    if (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      (lowerPath.endsWith(".mp4") || lowerPath.endsWith(".webm"))
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

const FALLBACK_SETTINGS: PortfolioSettings = {
  heroTitle: "UMANG SHARMA",
  heroSubtitle:
    "Systems Builder · AI Automation & Workflow Engineer · Shopify Technical Developer",
  location: "Kanpur, Uttar Pradesh, India",
  roleLine: "Founder – TRUV Tech & Consultancy · DevOps at Arabian Aroma",
  availabilityText: "AVAILABLE FOR SELECT SYSTEMS & AUTOMATION WORK",
  availabilityActive: true,
  // Intentionally unset until configured in /admin (never invent contact details).
  contactEmail: null,
  contactPhone: null,
  // Hero stays null when unset so marquee + ambient glow remain unobstructed.
  heroPortraitMedia: null,
  aboutFrame1Media: {
    url: "/images/defaults/about-main.webp",
    alt: "Moody monochrome software studio desk with brutalist concrete wall",
  },
  aboutFrame2Media: {
    url: "/images/defaults/about-secondary.webp",
    alt: "Symmetrical minimalist dark concrete architectural corridor",
  },
  contactMedia: {
    url: "/images/defaults/contact-ambient.webp",
    alt: "Minimalist matte-black architect desk lamp in deep charcoal studio light",
  },
  contactVideoUrl: null,
  aboutManifesto:
    "I BUILD RELIABLE OPERATIONS SYSTEMS, AUTOMATION PIPELINES, AND PRODUCTION WEB PLATFORMS FOR BUSINESSES THAT OUTGROW MANUAL WORK.",
  aboutSplitOneTitle: "FOUNDER AT TRUV TECH & CONSULTANCY. DEVOPS AT ARABIAN AROMA.",
  aboutSplitOneBody:
    "My work sits at the intersection of workflow engineering, commerce storefronts, and full-stack software. From warehouse barcode scanners and n8n webhook pipelines to custom Shopify Liquid engineering and compliance platforms, every build prioritizes operational clarity and security fundamentals.",
  aboutSplitTwoTitle: "HOW EVERY SYSTEM IS ENGINEERED",
  aboutSplitTwoBullets: [
    "Explicit architecture before writing code — no guesswork patching.",
    "Security boundaries enforced at database, API, and webhook layers.",
    "Automation designed for observability, idempotency, and failure recovery.",
    "Direct technical ownership from problem discovery through deployment.",
  ],
  workflowSteps: [
    "Understand",
    "Architect",
    "Build",
    "Integrate",
    "Test",
    "Secure",
    "Deploy",
    "Monitor",
  ],
  socialLinks: [
    { label: "GITHUB", href: "https://github.com/mkcumang-sketch" },
    {
      label: "LINKEDIN",
      href: "https://www.linkedin.com/in/umang-sharma-4a21a5350/",
    },
    { label: "INSTAGRAM", href: "https://www.instagram.com/truvofficial_/" },
  ],
};

const FALLBACK_PROJECTS: PortfolioProject[] = [
  {
    id: "proj-arabianscanner",
    indexLabel: "01",
    slug: "arabianscanner",
    title: "ArabianScanner",
    category: "WAREHOUSE / BARCODE OPS",
    summary:
      "Warehouse dispatch and AWB barcode scanning application engineered for live fulfillment workflows.",
    problem:
      "Manual dispatch logging and AWB verification created bottlenecks and error-prone tracking during high-volume packing.",
    solution:
      "Built a dedicated browser-based barcode scanning and dispatch system with fast AWB capture, persistent PostgreSQL records, and object-storage support.",
    architecture:
      "React + Vite + TypeScript frontend paired with a Fastify API, Neon PostgreSQL database, Backblaze B2 object storage, and Quagga2 barcode decoding deployed on Vercel.",
    contribution:
      "End-to-end architecture, barcode scanning integration, API design, database schema, and production deployment.",
    stackTags: [
      "React",
      "Vite",
      "TypeScript",
      "Fastify",
      "Neon PostgreSQL",
      "Backblaze B2",
      "Vercel",
      "Quagga2",
    ],
    liveUrl: "https://arabian-warehouse.vercel.app",
    additionalUrls: [],
    repoUrl: null,
    status: "SHIPPED",
    featured: true,
    coverMediaUrl: "/images/defaults/project-01.webp",
    coverMediaAlt: "ArabianScanner barcode scanning geometric visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 01 — SCANNER",
  },
  {
    id: "proj-shreded-gains",
    indexLabel: "02",
    slug: "shreded-gains-reboot-fitness",
    title: "Shreded Gains / Reboot Fitness",
    category: "N8N / AI AUTOMATION",
    summary:
      "4-workflow n8n gym automation suite paired with a static operational dashboard.",
    problem:
      "Member onboarding, daily renewal reminders, and routine WhatsApp member inquiries were handled manually.",
    solution:
      "Delivered four connected n8n workflows covering member onboarding, daily 9 AM cron reminders, a WhatsApp bot backed by a Gemini LLM chain, and a live dashboard API feeding a static HTML/Tailwind/JS dashboard.",
    architecture:
      "Scheduled and webhook-triggered n8n workflows integrating WhatsApp messaging, Gemini LLM chaining, and a JSON dashboard API consumed by a lightweight static frontend.",
    contribution:
      "Workflow architecture, prompt/chain wiring, cron scheduling, dashboard API endpoints, and frontend dashboard.",
    stackTags: ["n8n", "Gemini LLM", "WhatsApp Bot", "HTML", "Tailwind CSS", "JavaScript"],
    liveUrl: null,
    additionalUrls: [],
    repoUrl: null,
    status: "SHIPPED",
    featured: true,
    coverMediaUrl: "/images/defaults/project-02.webp",
    coverMediaAlt: "Shreded Gains n8n workflow nodes visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 02 — WORKFLOW",
  },
  {
    id: "proj-truv-ca-ledgeros",
    indexLabel: "03",
    slug: "truv-ca-ledgeros",
    title: "TRUV CA / LedgerOS",
    category: "FULL-STACK / COMPLIANCE",
    summary:
      "CA practice and GST/statutory compliance platform built with Next.js, Prisma, PostgreSQL, Supabase, and Redis.",
    problem:
      "Chartered Accountancy teams coordinate recurring GST and statutory filings across multiple clients where scattered spreadsheets slow tracking.",
    solution:
      "Engineered a structured multi-entity practice and compliance platform centralizing workflows, client records, and statutory tracking.",
    architecture:
      "Next.js and React application layer using Prisma ORM over PostgreSQL/Supabase with Redis supporting fast state and caching.",
    contribution:
      "System architecture, relational schema design, compliance workflow modeling, and full-stack implementation.",
    stackTags: ["Next.js", "React", "Prisma", "PostgreSQL", "Supabase", "Redis"],
    liveUrl: "https://truvledgeros2.vercel.app",
    additionalUrls: [],
    repoUrl: "https://github.com/mkcumang-sketch/truvledgeros2",
    status: "IN_PROGRESS",
    featured: true,
    coverMediaUrl: "/images/defaults/project-03.webp",
    coverMediaAlt: "TRUV CA LedgerOS balance architecture visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 03 — LEDGEROS",
  },
  {
    id: "proj-arabian-aroma",
    indexLabel: "04",
    slug: "arabian-aroma-shopify-devops",
    title: "Arabian Aroma",
    category: "SHOPIFY / DEVOPS",
    summary:
      "Custom Shopify Liquid engineering, storefront CRO features, logistics integrations, and DevOps operations.",
    problem:
      "High-intent shoppers needed frictionless variant selection, faster cart actions, and reliable campaign operations without bloating the theme.",
    solution:
      "Built custom Liquid sections, zero-reload variant swatches, sticky Add-to-Cart/Buy-Now bars, a side cart drawer, Monster Cart and Shiprocket integrations, plus a Black Friday countdown paired with a Google Sheets workflow.",
    architecture:
      "Shopify Liquid/JS storefront architecture across dual domains integrated with Monster Cart, Shiprocket, and Google Sheets campaign automation.",
    contribution:
      "Theme customization, storefront performance & UX engineering, third-party integration wiring, and ongoing DevOps support.",
    stackTags: ["Shopify", "Liquid", "JavaScript", "Monster Cart", "Shiprocket", "Google Sheets"],
    liveUrl: "https://arabianaroma.in",
    additionalUrls: [{ label: "ARABIANAROMA.CO.IN", url: "https://arabianaroma.co.in" }],
    repoUrl: null,
    status: "SHIPPED",
    featured: true,
    coverMediaUrl: "/images/defaults/project-04.webp",
    coverMediaAlt: "Arabian Aroma minimalist commerce monolith visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 04 — COMMERCE",
  },
  {
    id: "proj-truv-automation",
    indexLabel: "05",
    slug: "truv-automation-n8n",
    title: "TRUV Automation / n8n",
    category: "WEBHOOKS / SECURITY",
    summary:
      "Six production n8n automation workflows secured with HMAC-SHA256 webhook signature verification.",
    problem:
      "Public webhook endpoints risk spoofed payloads and unauthorized workflow triggers if requests are not cryptographically authenticated.",
    solution:
      "Designed and deployed six production n8n workflows enforcing HMAC-SHA256 webhook verification before executing downstream actions.",
    architecture:
      "Webhook-ingested n8n pipelines performing cryptographic HMAC signature validation, structured routing, and external API orchestration.",
    contribution:
      "Workflow design, signature verification logic, integration setup, and deployment.",
    stackTags: ["n8n", "Webhooks", "HMAC-SHA256", "Node.js", "REST APIs"],
    liveUrl: null,
    additionalUrls: [],
    repoUrl: null,
    status: "SHIPPED",
    featured: true,
    coverMediaUrl: "/images/defaults/project-05.webp",
    coverMediaAlt: "TRUV Automation HMAC shield waveform visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 05 — PIPELINES",
  },
  {
    id: "proj-truv-original-n8n-suite",
    indexLabel: "06",
    slug: "truv-original-n8n-suite",
    title: "TRUV-01 to TRUV-08 — Original Security-First n8n Suite",
    category: "TRUV-ORIGINAL / N8N SECURITY",
    summary:
      "Eight original production-pattern n8n workflows engineered for webhook authentication, phishing triage, RAG chunking, lead scoring, invoice arithmetic, SQL safety, health monitoring, and local PII scrubbing.",
    problem:
      "Raw community automation templates often skip signature verification, fail silently, leak PII to cloud LLMs, or allow unsafe SQL/invoice mutations.",
    solution: [
      "Designed 8 modular original workflows (TRUV-01 through TRUV-08):",
      "• TRUV-01: Authenticated Webhook & HMAC Guard (9 nodes)",
      "• TRUV-02: Email Triage, Phishing Guard & Draft Formatter (4 nodes)",
      "• TRUV-03: RAG Document Chunker & Citation Builder (4 nodes)",
      "• TRUV-04: Lead Qualification & SLA Router (4 nodes)",
      "• TRUV-05: Invoice Arithmetic & Exception Guard (4 nodes)",
      "• TRUV-06: Read-Only Parameterized SQL Query Guard (4 nodes)",
      "• TRUV-07: Service Health & Empty-Output Monitor (4 nodes)",
      "• TRUV-08: Local Ollama PII-Scrubbing AI Gateway (4 nodes)",
    ].join("\n"),
    architecture:
      "Modular trigger → deterministic guard/validation → routing/processing → sanitized output pattern across all 8 workflows.",
    contribution:
      "Original workflow architecture, guard logic, security hardening, and documentation under TRUV Tech & Consultancy.",
    stackTags: [
      "n8n",
      "HMAC-SHA256",
      "Ollama",
      "RAG",
      "SQL Guard",
      "Webhooks",
      "JavaScript",
    ],
    liveUrl: null,
    additionalUrls: [],
    repoUrl: null,
    status: "SHIPPED",
    featured: true,
    coverMediaUrl: "/images/defaults/project-06.webp",
    coverMediaAlt: "TRUV-01 to TRUV-08 security suite matrix visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 06 — TRUV-ORIGINAL",
    note: "License classification: truv-original (authored under TRUV Tech & Consultancy).",
  },
  {
    id: "proj-truv-workflow-library",
    indexLabel: "07",
    slug: "truv-workflow-library",
    title: "TRUV Workflow Library — Curated Commercial-Ready n8n Catalog",
    category: "CURATED CATALOG / CC-BY-4.0 & MIT",
    summary:
      "Audited and categorized automation library spanning DevOps, WhatsApp, Email, RAG/Data Analysis, Google Sheets, PDF/Document Processing, Social Media, Notion, Airtable, Slack, Telegram, Discord, HR, Forms, Database, and WordPress.",
    problem:
      "Open-source n8n templates vary widely in licensing, reliability, and security hygiene, making them risky to drop straight into client operations.",
    solution: [
      "Audited, inventoried, and separated workflows into truv-original (8 custom workflows), commercial-ready-workflows (community-cc-by-4.0 & community-mit), and original-workflows-archive. Covers key categories including:",
      "• DevOps & Reliability: disk-space-watchdog, docker-compose-controller, linux-update-via-webhook, n8n Silent Workflow Check, n8n-failed-execution-doctor, uptime-ping-alert",
      "• Security & Guards: Signed Webhook HMAC Guard with Timestamp Window, Deterministic Exact-Match Quote Guard, Resilient REST API Sync, PII Removal from CSV",
      "• WhatsApp & Messaging: Meta Cloud API Lead Qualification, WhatsApp AI RAG Chatbot, Escalating Invoice Reminders, Telegram/Discord/Slack bots",
      "• AI Research, RAG & Docs: Qdrant/Pinecone/Supabase RAG assistants, PDF invoice extraction with human-in-the-loop, Bank Statement OCR (Gemini Vision)",
      "• Business Ops & Content: B2B Demo Lead Rescue Desk, Month-end close checks, Spend request approval routing, Multi-platform content repurposing",
    ].join("\n"),
    architecture:
      "License-segregated library structure with separate truv-original, commercial-ready CC-BY-4.0 / MIT, and archived upstream folders.",
    contribution:
      "Catalog curation, audit reporting, license separation, and commercial-ready packaging (explicitly attributing community-licensed upstream workflows).",
    stackTags: [
      "n8n",
      "WhatsApp",
      "DevOps",
      "RAG",
      "OpenAI",
      "Gemini",
      "Ollama",
      "Qdrant",
      "Supabase",
      "Google Sheets",
    ],
    liveUrl: null,
    additionalUrls: [],
    repoUrl: null,
    status: "SHIPPED",
    featured: true,
    coverMediaUrl: "/images/defaults/project-07.webp",
    coverMediaAlt: "TRUV Workflow Library catalog grid visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 07 — LIBRARY",
    note: "License-segregated catalog: truv-original distinguished from curated community-cc-by-4.0 / community-mit upstream templates.",
  },
  {
    id: "proj-taskflow-ask2global",
    indexLabel: "08",
    slug: "taskflow-ask2global",
    title: "TaskFlow / Ask2Global",
    category: "OPERATIONS / WEB APP",
    summary: "Structured internal task and operations workflow system built for team coordination.",
    problem:
      "Teams lacked a unified place to assign, track, and verify recurring operational tasks.",
    solution:
      "Built a web-based task coordination tool focused on clear status tracking and operational handoffs.",
    architecture: "Web application structured around role-oriented task states and workflow views.",
    contribution: "Product architecture and implementation.",
    stackTags: ["TypeScript", "React", "Web App"],
    liveUrl: null,
    additionalUrls: [],
    repoUrl: null,
    status: "IN_PROGRESS",
    featured: false,
    coverMediaUrl: "/images/defaults/project-08.webp",
    coverMediaAlt: "TaskFlow Ask2Global kanban rails visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 08 — TASKFLOW",
  },
  {
    id: "proj-essentialrush",
    indexLabel: "09",
    slug: "essentialrush",
    title: "EssentialRush",
    category: "COMMERCE / STOREFRONT",
    summary: "E-commerce storefront project focused on clean product discovery and fulfillment readiness.",
    problem: "Needed a fast, structured storefront setup for consumer essentials.",
    solution: "Delivered a streamlined storefront and merchandising configuration.",
    architecture: "Modular web commerce storefront with structured catalog organization.",
    contribution: "Storefront build and technical setup.",
    stackTags: ["E-Commerce", "Liquid", "JavaScript"],
    liveUrl: null,
    additionalUrls: [],
    repoUrl: null,
    status: "ARCHIVED",
    featured: false,
    coverMediaUrl: "/images/defaults/project-09.webp",
    coverMediaAlt: "EssentialRush storefront layout visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 09 — STOREFRONT",
  },
  {
    id: "proj-dream-properties",
    indexLabel: "10",
    slug: "dream-properties",
    title: "Dream Properties",
    category: "WEB / REAL ESTATE",
    summary: "Real estate digital showcase and lead-capture web platform.",
    problem: "Property listings needed a clear digital presence with direct inquiry routing.",
    solution: "Built a structured property showcase focused on readability and inquiry capture.",
    architecture: "Responsive web application with listing layouts and lead form integration.",
    contribution: "Design implementation and web engineering.",
    stackTags: ["React", "Tailwind CSS", "Web"],
    liveUrl: null,
    additionalUrls: [],
    repoUrl: null,
    status: "ARCHIVED",
    featured: false,
    coverMediaUrl: "/images/defaults/project-10.webp",
    coverMediaAlt: "Dream Properties architectural floorplan visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 10 — LISTINGS",
  },
  {
    id: "proj-truv-crm",
    indexLabel: "11",
    slug: "truv-tech-crm",
    title: "TRUV Tech CRM",
    category: "INTERNAL / CRM",
    summary: "Internal client and lead pipeline system built for TRUV Tech & Consultancy operations.",
    problem: "Consulting leads and active client deliverables needed centralized pipeline tracking.",
    solution: "Built an internal CRM tailored to TRUV Tech's sales, onboarding, and delivery flow.",
    architecture: "Structured web CRM connected to relational lead and client lifecycle states.",
    contribution: "System architecture, schema modeling, and development.",
    stackTags: ["Next.js", "PostgreSQL", "Prisma"],
    liveUrl: null,
    additionalUrls: [],
    repoUrl: null,
    status: "IN_PROGRESS",
    featured: false,
    coverMediaUrl: "/images/defaults/project-11.webp",
    coverMediaAlt: "TRUV Tech CRM pipeline funnel visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 11 — CRM",
  },
  {
    id: "proj-truvacademy",
    indexLabel: "12",
    slug: "truvacademy",
    title: "TRUVAcademy",
    category: "EDUCATION / PLATFORM",
    summary: "Learning platform concept under the TRUV Tech umbrella for structured technical education.",
    problem: "Technical learning materials needed a clean, distraction-free delivery layout.",
    solution: "Built an editorial-style web platform organizing learning modules and tracks.",
    architecture: "Modular web platform designed for structured course progression.",
    contribution: "Architecture and frontend implementation.",
    stackTags: ["Next.js", "TypeScript", "Tailwind CSS"],
    liveUrl: null,
    additionalUrls: [],
    repoUrl: null,
    status: "IN_PROGRESS",
    featured: false,
    coverMediaUrl: "/images/defaults/project-12.webp",
    coverMediaAlt: "TRUVAcademy stacked learning planes visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 12 — ACADEMY",
  },
  {
    id: "proj-mailflare",
    indexLabel: "13",
    slug: "mailflare",
    title: "Mailflare",
    category: "EMAIL / INFRASTRUCTURE",
    summary: "Email infrastructure project explicitly derived from an upstream open-source codebase.",
    problem: "Self-managed email workflows require predictable infrastructure configuration.",
    solution: "Adapted and configured an upstream open-source foundation for project requirements.",
    architecture: "Upstream-derived email infrastructure deployment with custom environment configuration.",
    contribution: "Deployment adaptation and operational configuration (upstream-derived codebase).",
    stackTags: ["Cloudflare", "Email", "Upstream-Derived"],
    liveUrl: null,
    additionalUrls: [],
    repoUrl: null,
    status: "IN_PROGRESS",
    featured: false,
    coverMediaUrl: "/images/defaults/project-13.webp",
    coverMediaAlt: "Mailflare signal packet geometry visual",
    coverVideoUrl: null,
    galleryMedia: [],
    slotCode: "FRAME / 13 — UPSTREAM",
    note: "Explicitly noted as upstream-derived from an open-source foundation.",
  },
];

const FALLBACK_CAPABILITIES: PortfolioCapability[] = [
  {
    id: "cap-ai-n8n",
    indexLabel: "01",
    title: "AI AUTOMATION & N8N",
    description:
      "Multi-step n8n workflows, HMAC-SHA256 verified webhooks, WhatsApp bots, Gemini LLM chains, cron pipelines, and operational APIs.",
    previewMediaUrl: "/images/defaults/cap-01.webp",
    previewMediaAlt: "AI Automation & n8n node graph visual",
    slotCode: "CAP / 01 — N8N",
  },
  {
    id: "cap-shopify",
    indexLabel: "02",
    title: "SHOPIFY LIQUID & CRO",
    description:
      "Custom Liquid sections, zero-reload variant swatches, sticky ATC/Buy-Now bars, side cart drawers, Shiprocket, and campaign workflows.",
    previewMediaUrl: "/images/defaults/cap-02.webp",
    previewMediaAlt: "Shopify Liquid wave contour visual",
    slotCode: "CAP / 02 — LIQUID",
  },
  {
    id: "cap-fullstack",
    indexLabel: "03",
    title: "FULL-STACK SYSTEMS",
    description:
      "Production web applications using Next.js, React, TypeScript, Vite, Fastify, Prisma, and structured REST/server architectures.",
    previewMediaUrl: "/images/defaults/cap-03.webp",
    previewMediaAlt: "Full-Stack isometric system stack visual",
    slotCode: "CAP / 03 — SYSTEMS",
  },
  {
    id: "cap-devops",
    indexLabel: "04",
    title: "DEVOPS & CLOUDFLARE/VERCEL",
    description:
      "Deployment pipelines, Vercel hosting, Cloudflare DNS/security boundaries, Backblaze B2 object storage, and runtime monitoring.",
    previewMediaUrl: "/images/defaults/cap-04.webp",
    previewMediaAlt: "DevOps cloud mesh network visual",
    slotCode: "CAP / 04 — CLOUD",
  },
  {
    id: "cap-db-security",
    indexLabel: "05",
    title: "DATABASE & SECURITY ARCHITECTURE",
    description:
      "PostgreSQL/Neon/Supabase role separation, Redis caching, append-only audit logs, Argon2id + MFA auth, strict CSP, and Zod validation.",
    previewMediaUrl: "/images/defaults/cap-05.webp",
    previewMediaAlt: "Database security vault rings visual",
    slotCode: "CAP / 05 — SEC",
  },
  {
    id: "cap-ai-agents",
    indexLabel: "06",
    title: "AI CODING AGENTS (CURSOR / ANTIGRAVITY)",
    description:
      "Structured spec-driven development and security-reviewed execution using Cursor and Antigravity agentic engineering workflows.",
    previewMediaUrl: "/images/defaults/cap-06.webp",
    previewMediaAlt: "AI coding agents vector field visual",
    slotCode: "CAP / 06 — AGENTS",
  },
];

const FALLBACK_EXPERIENCES: PortfolioExperience[] = [
  {
    id: "exp-truv",
    indexLabel: "01",
    organisation: "TRUV Tech & Consultancy",
    role: "Founder",
    periodLabel: "FOUNDER",
    description:
      "Building automation workflows, internal operations systems, custom web applications, and technical consultancy solutions.",
    verified: true,
  },
  {
    id: "exp-arabian",
    indexLabel: "02",
    organisation: "Arabian Aroma",
    role: "DevOps & Shopify Technical",
    periodLabel: "CURRENT",
    description:
      "DevOps operations, warehouse barcode scanning systems, custom Shopify Liquid engineering, and logistics/campaign integrations.",
    verified: true,
  },
  {
    id: "exp-mushroom",
    indexLabel: "03",
    organisation: "Mushroom Arte / MagnetikMedia",
    role: "Technical & Digital Collaborator",
    periodLabel: "EXPERIENCE",
    description: "Technical web and digital project execution across brand and media initiatives.",
    verified: false,
  },
  {
    id: "exp-excellent",
    indexLabel: "04",
    organisation: "Excellent Event Group",
    role: "Technical Support",
    periodLabel: "EXPERIENCE",
    description: "Digital execution and technical operations support for event workflows.",
    verified: false,
  },
  {
    id: "exp-mansion",
    indexLabel: "05",
    organisation: "The Mansion",
    role: "Digital Operations",
    periodLabel: "EXPERIENCE",
    description: "Digital systems and operational coordination support.",
    verified: false,
  },
  {
    id: "exp-nyaksha",
    indexLabel: "06",
    organisation: "Nyaksha.com",
    role: "Web & E-Commerce",
    periodLabel: "EXPERIENCE",
    description: "Storefront and web technical implementation support.",
    verified: false,
  },
  {
    id: "exp-ruchir",
    indexLabel: "07",
    organisation: "Ruchir Gupta Training Academy",
    role: "Technical Execution",
    periodLabel: "EXPERIENCE",
    description: "Digital infrastructure and web execution support for training operations.",
    verified: false,
  },
];

const FALLBACK_EDUCATION: PortfolioEducation[] = [
  {
    id: "edu-10",
    label: "CLASS 10",
    institution: "Tagore Academy, Kanpur",
    period: "2023",
    details: "77%",
  },
  {
    id: "edu-12",
    label: "CLASS 12",
    institution: "NIOS Stream 1",
    period: "SENIOR SECONDARY",
    details: "Hindi · English · Mathematics · Introduction to Law · Computer Science",
  },
];

/**
 * Typed server-side data loader.
 * Queries Prisma ONLY when DATABASE_URL is configured; gracefully falls back
 * to verified static seed data so Phase 3 renders cleanly without a live DB.
 */
export async function getPortfolioData(): Promise<PortfolioData> {
  const defaultLocalContactVideo = existsSync("public/videos/coding-bg.mp4")
    ? "/videos/coding-bg.mp4"
    : null;
  const fallbackSettingsWithVideo: PortfolioSettings = {
    ...FALLBACK_SETTINGS,
    contactVideoUrl: defaultLocalContactVideo,
  };

  if (!process.env.DATABASE_URL?.trim()) {
    return {
      source: "fallback",
      settings: fallbackSettingsWithVideo,
      projects: FALLBACK_PROJECTS,
      capabilities: FALLBACK_CAPABILITIES,
      experiences: FALLBACK_EXPERIENCES,
      education: FALLBACK_EDUCATION,
    };
  }

  try {
    const [dbSettings, dbProjects, dbCapabilities, dbExperiences] =
      await Promise.all([
        prisma.siteSettings.findUnique({ where: { id: "singleton" } }),
        prisma.project.findMany({
          orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
          include: {
            coverMedia: {
              select: { storageKey: true, altText: true },
            },
          },
        }),
        prisma.capability.findMany({
          orderBy: [{ sortOrder: "asc" }],
          include: {
            previewMedia: {
              select: { storageKey: true, altText: true },
            },
          },
        }),
        prisma.experience.findMany({
          orderBy: [{ sortOrder: "asc" }],
        }),
      ]);

    // Resolve backward-compatible optional media slot IDs from SiteSettings.aboutJson
    // and ordered galleryMediaIds across projects in a single batched query.
    const aboutObj =
      dbSettings?.aboutJson &&
      typeof dbSettings.aboutJson === "object" &&
      !Array.isArray(dbSettings.aboutJson)
        ? (dbSettings.aboutJson as Record<string, unknown>)
        : {};

    const heroPortraitId =
      typeof aboutObj.heroPortraitMediaId === "string"
        ? aboutObj.heroPortraitMediaId
        : null;
    const aboutFrame1Id =
      typeof aboutObj.aboutFrame1MediaId === "string"
        ? aboutObj.aboutFrame1MediaId
        : null;
    const aboutFrame2Id =
      typeof aboutObj.aboutFrame2MediaId === "string"
        ? aboutObj.aboutFrame2MediaId
        : null;
    const contactMediaId =
      typeof aboutObj.contactMediaId === "string"
        ? aboutObj.contactMediaId
        : null;
    const dbContactVideoUrl = getSafeVideoUrl(
      typeof aboutObj.contactVideoUrl === "string"
        ? aboutObj.contactVideoUrl
        : null,
    );

    const lookupIds = Array.from(
      new Set(
        [
          heroPortraitId,
          aboutFrame1Id,
          aboutFrame2Id,
          contactMediaId,
          ...dbProjects.flatMap((p) => p.galleryMediaIds ?? []),
        ].filter((id): id is string => Boolean(id)),
      ),
    );

    const mediaMap = new Map<string, PortfolioMediaRef>();
    if (lookupIds.length > 0) {
      const assets = await prisma.mediaAsset.findMany({
        where: { id: { in: lookupIds } },
        select: { id: true, storageKey: true, altText: true },
      });
      for (const asset of assets) {
        mediaMap.set(asset.id, {
          url: `/api/media/${encodeURIComponent(asset.storageKey)}`,
          alt: asset.altText || "Monochrome editorial photograph",
        });
      }
    }

    const socialLinks = Array.isArray(dbSettings?.socialLinksJson)
      ? (dbSettings.socialLinksJson as Array<{ label?: unknown; href?: unknown }>)
          .map((item) => {
            const label = typeof item?.label === "string" ? item.label : "";
            const href =
              typeof item?.href === "string" ? getSafeExternalUrl(item.href) : null;
            return label && href ? { label, href } : null;
          })
          .filter((item): item is SocialLink => item !== null)
      : FALLBACK_SETTINGS.socialLinks;

    const resolveSlot = (
      explicitUrl: string | null | undefined,
      fallbackId: string | null,
      fallbackAlt: string,
    ): PortfolioMediaRef | null => {
      const safeDirect = getSafeImageUrl(explicitUrl);
      if (safeDirect) {
        return { url: safeDirect, alt: fallbackAlt };
      }
      return fallbackId ? mediaMap.get(fallbackId) ?? null : null;
    };

    const settings: PortfolioSettings = dbSettings
      ? {
          ...FALLBACK_SETTINGS,
          heroTitle: dbSettings.heroTitle || FALLBACK_SETTINGS.heroTitle,
          heroSubtitle: dbSettings.heroSubtitle || FALLBACK_SETTINGS.heroSubtitle,
          availabilityText:
            dbSettings.availabilityText || FALLBACK_SETTINGS.availabilityText,
          availabilityActive: dbSettings.availabilityActive,
          contactEmail: dbSettings.contactEmail || null,
          heroPortraitMedia: resolveSlot(
            dbSettings.heroPortraitUrl,
            heroPortraitId,
            "Umang Sharma monochrome portrait",
          ),
          aboutFrame1Media:
            resolveSlot(
              dbSettings.aboutMainImageUrl,
              aboutFrame1Id,
              "About primary editorial visual",
            ) ?? FALLBACK_SETTINGS.aboutFrame1Media,
          aboutFrame2Media:
            resolveSlot(
              dbSettings.aboutSecondaryImageUrl,
              aboutFrame2Id,
              "About secondary editorial visual",
            ) ?? FALLBACK_SETTINGS.aboutFrame2Media,
          contactMedia:
            resolveSlot(
              dbSettings.contactPhotoUrl,
              contactMediaId,
              "Contact panel editorial visual",
            ) ?? FALLBACK_SETTINGS.contactMedia,
          contactVideoUrl: dbContactVideoUrl ?? defaultLocalContactVideo,
          socialLinks:
            socialLinks.length > 0 ? socialLinks : FALLBACK_SETTINGS.socialLinks,
        }
      : FALLBACK_SETTINGS;

    const projects: PortfolioProject[] =
      dbProjects.length > 0
        ? dbProjects.map((p, idx) => {
            const directCover = getSafeImageUrl(p.coverImageUrl);
            const resolvedCoverUrl =
              directCover ??
              (p.coverMedia
                ? `/api/media/${encodeURIComponent(p.coverMedia.storageKey)}`
                : null);

            const directGallery = (p.galleryUrls ?? [])
              .map((u) => getSafeImageUrl(u))
              .filter((u): u is string => u !== null)
              .map((url, gi) => ({
                url,
                alt: `${p.title} gallery image ${gi + 1}`,
              }));

            const relationGallery = (p.galleryMediaIds ?? [])
              .map((gid) => mediaMap.get(gid))
              .filter((item): item is PortfolioMediaRef => item !== undefined);

            return {
              id: p.id,
              indexLabel: String(idx + 1).padStart(2, "0"),
              slug: p.slug,
              title: p.title,
              category: p.status.replace("_", " "),
              summary: p.summary,
              problem: p.problem,
              solution: p.solution,
              architecture: p.architecture,
              contribution: p.contribution,
              stackTags: p.stackTags,
              liveUrl: getSafeExternalUrl(p.liveUrl),
              additionalUrls: [],
              repoUrl: getSafeExternalUrl(p.repoUrl),
              status: p.status,
              featured: p.featured,
              coverMediaUrl:
                resolvedCoverUrl ??
                `/images/defaults/project-${String((idx % 13) + 1).padStart(2, "0")}.webp`,
              coverMediaAlt: p.coverMedia?.altText || `${p.title} visual frame`,
              coverVideoUrl: getSafeVideoUrl(p.coverVideoUrl),
              galleryMedia:
                directGallery.length > 0 ? directGallery : relationGallery,
              slotCode: `FRAME / ${String(idx + 1).padStart(2, "0")}`,
            };
          })
        : FALLBACK_PROJECTS;

    const capabilities: PortfolioCapability[] =
      dbCapabilities.length > 0
        ? dbCapabilities.map((c, idx) => {
            const directVisual = getSafeImageUrl(c.visualUrl);
            const resolvedUrl =
              directVisual ??
              (c.previewMedia
                ? `/api/media/${encodeURIComponent(c.previewMedia.storageKey)}`
                : null);
            return {
              id: c.id,
              indexLabel: String(idx + 1).padStart(2, "0"),
              title: c.title,
              description: c.description,
              previewMediaUrl:
                resolvedUrl ??
                `/images/defaults/cap-${String((idx % 6) + 1).padStart(2, "0")}.webp`,
              previewMediaAlt: c.previewMedia?.altText || c.title,
              slotCode: `CAP / ${String(idx + 1).padStart(2, "0")}`,
            };
          })
        : FALLBACK_CAPABILITIES;

    const experiences: PortfolioExperience[] =
      dbExperiences.length > 0
        ? dbExperiences.map((e, idx) => ({
            id: e.id,
            indexLabel: String(idx + 1).padStart(2, "0"),
            organisation: e.organisation,
            role: e.role,
            periodLabel: e.periodLabel,
            description: e.description,
            verified: e.verified,
          }))
        : FALLBACK_EXPERIENCES;

    return {
      source: "database",
      settings,
      projects,
      capabilities,
      experiences,
      education: FALLBACK_EDUCATION,
    };
  } catch {
    return {
      source: "fallback",
      settings: fallbackSettingsWithVideo,
      projects: FALLBACK_PROJECTS,
      capabilities: FALLBACK_CAPABILITIES,
      experiences: FALLBACK_EXPERIENCES,
      education: FALLBACK_EDUCATION,
    };
  }
}
