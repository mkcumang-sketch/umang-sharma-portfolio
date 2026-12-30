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
 */
export interface AutomationItem {
  id: string;
  name: string;
  category: string;
  nodes: number;
  triggers: string[];
  author: "Umang Sharma";
  brand: "TRUV Tech & Consultancy";
}

export interface AutomationStats {
  totalWorkflows: number;
  totalNodes: number;
  categoriesCount: number;
  triggersCount: number;
}

const DEFAULT_AUTHOR = "Umang Sharma" as const;
const DEFAULT_BRAND = "TRUV Tech & Consultancy" as const;

function sanitizeRecord(
  record: RawAutomationRecord,
  index: number,
): AutomationItem | null {
  const rawName = typeof record.name === "string" ? record.name.trim() : "";
  if (!rawName) return null;

  // Strip any stray extension suffixes and avoid duplicate "TRUV" prefixes
  const cleanedName = rawName
    .replace(/\.(?:json|csv)$/i, "")
    .replace(/\s+/g, " ")
    .trim();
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

  return {
    id,
    name: displayName,
    category,
    nodes,
    triggers: triggers.length > 0 ? triggers : ["Manual"],
    author: DEFAULT_AUTHOR,
    brand: DEFAULT_BRAND,
  };
}

export const AUTOMATIONS: readonly AutomationItem[] = (
  rawAutomations as RawAutomationRecord[]
)
  .map((record, index) => sanitizeRecord(record, index))
  .filter((item): item is AutomationItem => item !== null);

export const AUTOMATION_CATEGORIES: readonly string[] = Array.from(
  new Set(AUTOMATIONS.map((item) => item.category)),
).sort((a, b) => a.localeCompare(b));

export const AUTOMATION_TRIGGERS: readonly string[] = Array.from(
  new Set(AUTOMATIONS.flatMap((item) => item.triggers)),
).sort((a, b) => a.localeCompare(b));

export const AUTOMATION_STATS: AutomationStats = {
  totalWorkflows: AUTOMATIONS.length,
  totalNodes: AUTOMATIONS.reduce((sum, item) => sum + item.nodes, 0),
  categoriesCount: AUTOMATION_CATEGORIES.length,
  triggersCount: AUTOMATION_TRIGGERS.length,
};
