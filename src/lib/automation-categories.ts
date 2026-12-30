import type { BrandSlug } from "@/components/BrandIcon";

export type AppGroupFilter =
  | "ALL"
  | "AI & DATA"
  | "MESSAGING"
  | "OPS & DOCS"
  | "PLATFORMS";

export interface CategoryMeta {
  group: Exclude<AppGroupFilter, "ALL">;
  tagline: string;
  brandSlug: BrandSlug;
  integrationLabels: readonly BrandSlug[];
}

export const CATEGORY_ORDER: readonly string[] = [
  "OpenAI & LLMs",
  "AI Research & RAG",
  "Email Automation",
  "Telegram",
  "Google Drive & Sheets",
  "PDF & Document Processing",
  "Social Media",
  "Notion",
  "WhatsApp",
  "DevOps",
  "Slack",
  "Security & AI Guardrails",
  "Integrations & Ops",
  "Airtable",
  "Database & Storage",
  "WordPress",
  "Forms & Surveys",
  "HR & Recruitment",
  "Discord",
  "AI & Media",
];

const DEFAULT_META: CategoryMeta = {
  group: "OPS & DOCS",
  tagline: "Automated multi-step workflows, webhooks, and operational pipelines.",
  brandSlug: "n8n",
  integrationLabels: ["n8n", "openapi"],
};

export const CATEGORY_META_MAP = new Map<string, CategoryMeta>([
  [
    "OpenAI & LLMs",
    {
      group: "AI & DATA",
      tagline: "Prompt orchestration, structured output parsing, memory, and agent routing.",
      brandSlug: "openai",
      integrationLabels: ["openai", "anthropic", "googlegemini", "ollama"],
    },
  ],
  [
    "AI Research & RAG",
    {
      group: "AI & DATA",
      tagline: "Vector retrieval, scraping, semantic ranking, and citation-backed assistants.",
      brandSlug: "perplexity",
      integrationLabels: ["perplexity", "langchain", "supabase", "openai"],
    },
  ],
  [
    "Email Automation",
    {
      group: "MESSAGING",
      tagline: "Inbox triage, classification, draft generation, and approval-gated replies.",
      brandSlug: "gmail",
      integrationLabels: ["gmail", "google", "n8n"],
    },
  ],
  [
    "Telegram",
    {
      group: "MESSAGING",
      tagline: "Bot commands, voice/image assistants, real-time alerts, and RAG chat.",
      brandSlug: "telegram",
      integrationLabels: ["telegram", "openai", "n8n"],
    },
  ],
  [
    "Google Drive & Sheets",
    {
      group: "OPS & DOCS",
      tagline: "Spreadsheet sync, lead logs, reporting pipelines, and document automation.",
      brandSlug: "googledrive",
      integrationLabels: ["googledrive", "googlesheets", "google"],
    },
  ],
  [
    "PDF & Document Processing",
    {
      group: "OPS & DOCS",
      tagline: "OCR extraction, invoice parsing, PII scrubbing, and branded PDF generation.",
      brandSlug: "googledocs",
      integrationLabels: ["googledocs", "readthedocs", "googledrive"],
    },
  ],
  [
    "Social Media",
    {
      group: "PLATFORMS",
      tagline: "Multi-platform repurposing, trend digests, DM agents, and banner automation.",
      brandSlug: "meta",
      integrationLabels: ["meta", "instagram", "x", "youtube"],
    },
  ],
  [
    "Notion",
    {
      group: "PLATFORMS",
      tagline: "Knowledge-base assistants, page syncing, research logs, and vector indexing.",
      brandSlug: "notion",
      integrationLabels: ["notion", "obsidian", "openai"],
    },
  ],
  [
    "WhatsApp",
    {
      group: "MESSAGING",
      tagline: "Lead capture, qualification bots, automated replies, and follow-up flows.",
      brandSlug: "whatsapp",
      integrationLabels: ["whatsapp", "meta", "n8n"],
    },
  ],
  [
    "DevOps",
    {
      group: "OPS & DOCS",
      tagline: "Uptime monitoring, disk watchdogs, Docker control, and execution diagnostics.",
      brandSlug: "docker",
      integrationLabels: ["docker", "cloudflare", "vercel", "github", "linux"],
    },
  ],
  [
    "Slack",
    {
      group: "MESSAGING",
      tagline: "Slash-command bots, security alerts, ticketing triage, and team KB chat.",
      brandSlug: "slack",
      integrationLabels: ["slack", "github", "n8n"],
    },
  ],
  [
    "Security & AI Guardrails",
    {
      group: "AI & DATA",
      tagline: "HMAC webhook guards, read-only SQL checks, invoice math, and PII scrubbing.",
      brandSlug: "owasp",
      integrationLabels: ["owasp", "jwt", "bitwarden", "cloudflare"],
    },
  ],
  [
    "Integrations & Ops",
    {
      group: "OPS & DOCS",
      tagline: "Cross-platform API sync, approvals, CRM routing, and back-office automation.",
      brandSlug: "n8n",
      integrationLabels: ["n8n", "zapier", "openapi", "stripe"],
    },
  ],
  [
    "Airtable",
    {
      group: "PLATFORMS",
      tagline: "AI base chat, job intake, meeting summaries, and HubSpot/Obsidian bridges.",
      brandSlug: "airtable",
      integrationLabels: ["airtable", "hubspot", "notion"],
    },
  ],
  [
    "Database & Storage",
    {
      group: "AI & DATA",
      tagline: "Conversational SQL, schema-only querying, Supabase, and MongoDB agents.",
      brandSlug: "postgresql",
      integrationLabels: ["postgresql", "supabase", "mongodb", "redis"],
    },
  ],
  [
    "WordPress",
    {
      group: "PLATFORMS",
      tagline: "Automated drafting, tagging, categorization, and RAG content chatbots.",
      brandSlug: "wordpress",
      integrationLabels: ["wordpress", "cloudflare", "googleanalytics"],
    },
  ],
  [
    "Forms & Surveys",
    {
      group: "PLATFORMS",
      tagline: "Interactive intake interviews, lead qualification, and automated routing.",
      brandSlug: "googleforms",
      integrationLabels: ["googleforms", "googlesheets", "hubspot"],
    },
  ],
  [
    "HR & Recruitment",
    {
      group: "OPS & DOCS",
      tagline: "CV screening, helpdesk assistants, policy Q&A, and hiring evaluations.",
      brandSlug: "hubspot",
      integrationLabels: ["hubspot", "gmail", "notion"],
    },
  ],
  [
    "Discord",
    {
      group: "MESSAGING",
      tagline: "AI bots, scheduled feeds, video summaries, and community notifications.",
      brandSlug: "discord",
      integrationLabels: ["discord", "github", "openai"],
    },
  ],
  [
    "AI & Media",
    {
      group: "AI & DATA",
      tagline: "Automated image generation, visual enrichment, and creative media pipelines.",
      brandSlug: "huggingface",
      integrationLabels: ["huggingface", "openai", "youtube"],
    },
  ],
]);

export function getCategoryMeta(category: string): CategoryMeta {
  return CATEGORY_META_MAP.get(category) ?? DEFAULT_META;
}

export function getCategoryBrandSlug(category: string): BrandSlug {
  return getCategoryMeta(category).brandSlug;
}

export function slugifyAppCategory(category: string): string {
  return category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function orderCategories(categories: readonly string[]): string[] {
  const set = new Set(categories);
  return [
    ...CATEGORY_ORDER.filter((cat) => set.has(cat)),
    ...categories.filter((cat) => !CATEGORY_ORDER.includes(cat)),
  ];
}
