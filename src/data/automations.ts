import rawAutomations from "./automations.json";

export interface RawAutomationRecord {
  id?: unknown;
  name?: unknown;
  category?: unknown;
  rawCategory?: unknown;
  file?: unknown;
  nodes?: unknown;
  trigger_nodes?: unknown;
  triggers?: unknown;
  author?: unknown;
  brand?: unknown;
}

/**
 * Strictly sanitized read-only representation safe for client props and DOM.
 * Explicitly excludes `file`, `rawCategory`, and any local/template filesystem paths.
 * Emojis are stripped from displayed titles while preserving `automations.json` untouched.
 */
export interface AutomationItem {
  id: string;
  name: string;
  category: string;
  nodes: number;
  triggers: string[];
  author: "Umang Sharma";
  brand: "TRUV Tech & Consultancy";
  isExactDuplicate: boolean;
  duplicateOfId: string | null;
}

export interface AutomationStats {
  totalWorkflows: number;
  uniqueWorkflows: number;
  exactDuplicateMirrors: number;
  totalNodes: number;
  uniqueNodes: number;
  categoriesCount: number;
  triggersCount: number;
  emojiTitlesCleaned: number;
}

const DEFAULT_AUTHOR = "Umang Sharma" as const;
const DEFAULT_BRAND = "TRUV Tech & Consultancy" as const;

const EMOJI_PATTERN = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu;

function stripDisplayEmojis(input: string): { cleaned: string; hadEmoji: boolean } {
  const hadEmoji = EMOJI_PATTERN.test(input);
  EMOJI_PATTERN.lastIndex = 0;
  const cleaned = input
    .replace(EMOJI_PATTERN, "")
    .replace(/\s+/g, " ")
    .trim();
  return { cleaned, hadEmoji };
}

function buildDuplicateKey(name: string, nodes: number, triggers: string[]): string {
  const normalizedTitle = name
    .replace(/^TRUV\s*—\s*/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const sortedTriggers = [...triggers].sort((a, b) => a.localeCompare(b)).join(",");
  return `${normalizedTitle}|${nodes}|${sortedTriggers}`;
}

let emojiTitlesCleaned = 0;
const seenCanonicalBySignature = new Map<string, string>();

function sanitizeRecord(
  record: RawAutomationRecord,
  index: number,
): AutomationItem | null {
  const rawName = typeof record.name === "string" ? record.name.trim() : "";
  if (!rawName) return null;

  const noExt = rawName.replace(/\.(?:json|csv)$/i, "");
  const { cleaned: cleanedName, hadEmoji } = stripDisplayEmojis(noExt);
  if (hadEmoji) emojiTitlesCleaned += 1;
  if (!cleanedName) return null;

  const displayName = /^TRUV\b/i.test(cleanedName)
    ? cleanedName
    : `TRUV — ${cleanedName}`;

  const id =
    typeof record.id === "string" && record.id.trim()
      ? record.id.trim()
      : `US-${String(index + 1).padStart(3, "0")}`;

  const category =
    typeof record.category === "string" && record.category.trim()
      ? record.category.trim()
      : "Integrations & Ops";

  const nodes =
    typeof record.nodes === "number" && Number.isFinite(record.nodes) && record.nodes >= 0
      ? Math.round(record.nodes)
      : 0;

  const triggers = Array.isArray(record.triggers)
    ? Array.from(
        new Set(
          record.triggers
            .filter((item): item is string => typeof item === "string")
            .map((item) => item.trim())
            .filter(Boolean),
        ),
      )
    : ["Manual"];

  const safeTriggers = triggers.length > 0 ? triggers : ["Manual"];
  const sig = buildDuplicateKey(displayName, nodes, safeTriggers);
  const existingCanonicalId = seenCanonicalBySignature.get(sig);

  if (!existingCanonicalId) {
    seenCanonicalBySignature.set(sig, id);
  }

  return {
    id,
    name: displayName,
    category,
    nodes,
    triggers: safeTriggers,
    author: DEFAULT_AUTHOR,
    brand: DEFAULT_BRAND,
    isExactDuplicate: Boolean(existingCanonicalId),
    duplicateOfId: existingCanonicalId ?? null,
  };
}

export const AUTOMATIONS: readonly AutomationItem[] = (
  rawAutomations as RawAutomationRecord[]
)
  .map((record, index) => sanitizeRecord(record, index))
  .filter((item): item is AutomationItem => item !== null);

export const CANONICAL_AUTOMATIONS: readonly AutomationItem[] =
  AUTOMATIONS.filter((item) => !item.isExactDuplicate);

export const AUTOMATION_CATEGORIES: readonly string[] = Array.from(
  new Set(AUTOMATIONS.map((item) => item.category)),
).sort((a, b) => a.localeCompare(b));

export const AUTOMATION_TRIGGERS: readonly string[] = Array.from(
  new Set(AUTOMATIONS.flatMap((item) => item.triggers)),
).sort((a, b) => a.localeCompare(b));

export const AUTOMATION_STATS: AutomationStats = {
  totalWorkflows: AUTOMATIONS.length,
  uniqueWorkflows: CANONICAL_AUTOMATIONS.length,
  exactDuplicateMirrors: AUTOMATIONS.length - CANONICAL_AUTOMATIONS.length,
  totalNodes: AUTOMATIONS.reduce((sum, item) => sum + item.nodes, 0),
  uniqueNodes: CANONICAL_AUTOMATIONS.reduce((sum, item) => sum + item.nodes, 0),
  categoriesCount: AUTOMATION_CATEGORIES.length,
  triggersCount: AUTOMATION_TRIGGERS.length,
  emojiTitlesCleaned,
};
