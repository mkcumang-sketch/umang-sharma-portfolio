import {
  Brain,
  Database,
  FileText,
  FormInput,
  Globe,
  Hash,
  Image as ImageIcon,
  Mail,
  MessageCircle,
  MessageSquare,
  Send,
  Server,
  Share2,
  Shield,
  Sparkles,
  Table2,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export type AppGroupFilter =
  | "ALL"
  | "AI & DATA"
  | "MESSAGING"
  | "OPS & DOCS"
  | "PLATFORMS";

export interface CategoryMeta {
  group: Exclude<AppGroupFilter, "ALL">;
  tagline: string;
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
};

export const CATEGORY_META_MAP = new Map<string, CategoryMeta>([
  ["OpenAI & LLMs", { group: "AI & DATA", tagline: "Prompt orchestration, structured output parsing, memory, and agent routing." }],
  ["AI Research & RAG", { group: "AI & DATA", tagline: "Vector retrieval, scraping, semantic ranking, and citation-backed assistants." }],
  ["Email Automation", { group: "MESSAGING", tagline: "Inbox triage, classification, draft generation, and approval-gated replies." }],
  ["Telegram", { group: "MESSAGING", tagline: "Bot commands, voice/image assistants, real-time alerts, and RAG chat." }],
  ["Google Drive & Sheets", { group: "OPS & DOCS", tagline: "Spreadsheet sync, lead logs, reporting pipelines, and document automation." }],
  ["PDF & Document Processing", { group: "OPS & DOCS", tagline: "OCR extraction, invoice parsing, PII scrubbing, and branded PDF generation." }],
  ["Social Media", { group: "PLATFORMS", tagline: "Multi-platform repurposing, trend digests, DM agents, and banner automation." }],
  ["Notion", { group: "PLATFORMS", tagline: "Knowledge-base assistants, page syncing, research logs, and vector indexing." }],
  ["WhatsApp", { group: "MESSAGING", tagline: "Lead capture, qualification bots, automated replies, and follow-up flows." }],
  ["DevOps", { group: "OPS & DOCS", tagline: "Uptime monitoring, disk watchdogs, Docker control, and execution diagnostics." }],
  ["Slack", { group: "MESSAGING", tagline: "Slash-command bots, security alerts, ticketing triage, and team KB chat." }],
  ["Security & AI Guardrails", { group: "AI & DATA", tagline: "HMAC webhook guards, read-only SQL checks, invoice math, and PII scrubbing." }],
  ["Integrations & Ops", { group: "OPS & DOCS", tagline: "Cross-platform API sync, approvals, CRM routing, and back-office automation." }],
  ["Airtable", { group: "PLATFORMS", tagline: "AI base chat, job intake, meeting summaries, and HubSpot/Obsidian bridges." }],
  ["Database & Storage", { group: "AI & DATA", tagline: "Conversational SQL, schema-only querying, Supabase, and MongoDB agents." }],
  ["WordPress", { group: "PLATFORMS", tagline: "Automated drafting, tagging, categorization, and RAG content chatbots." }],
  ["Forms & Surveys", { group: "PLATFORMS", tagline: "Interactive intake interviews, lead qualification, and automated routing." }],
  ["HR & Recruitment", { group: "OPS & DOCS", tagline: "CV screening, helpdesk assistants, policy Q&A, and hiring evaluations." }],
  ["Discord", { group: "MESSAGING", tagline: "AI bots, scheduled feeds, video summaries, and community notifications." }],
  ["AI & Media", { group: "AI & DATA", tagline: "Automated image generation, visual enrichment, and creative media pipelines." }],
]);

const CATEGORY_ICON_MAP = new Map<string, LucideIcon>([
  ["OpenAI & LLMs", Brain],
  ["AI Research & RAG", Sparkles],
  ["Email Automation", Mail],
  ["Telegram", Send],
  ["Google Drive & Sheets", Table2],
  ["PDF & Document Processing", FileText],
  ["Social Media", Share2],
  ["Notion", FileText],
  ["WhatsApp", MessageCircle],
  ["DevOps", Server],
  ["Slack", Hash],
  ["Security & AI Guardrails", Shield],
  ["Integrations & Ops", Workflow],
  ["Airtable", Table2],
  ["Database & Storage", Database],
  ["WordPress", Globe],
  ["Forms & Surveys", FormInput],
  ["HR & Recruitment", Users],
  ["Discord", MessageSquare],
  ["AI & Media", ImageIcon],
]);

export function getCategoryMeta(category: string): CategoryMeta {
  return CATEGORY_META_MAP.get(category) ?? DEFAULT_META;
}

export function getCategoryIcon(category: string): LucideIcon {
  return CATEGORY_ICON_MAP.get(category) ?? Workflow;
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
