import { randomBytes } from "node:crypto";
import type { Prisma, RiskLevel } from "@prisma/client";
import { sha256Hex } from "./crypto";

export const GENESIS_AUDIT_HASH = "GENESIS";

const SENSITIVE_KEY_PATTERN =
  /^(password|passwordhash|secret|totpsecret|totpsecretenc|token|tokenhash|accesstoken|refreshtoken|idtoken|recoverycode|codehash|authorization|cookie|set-cookie|apikey|privatekey)$/i;

export interface AuditHashInput {
  id: string;
  actorId: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  riskLevel: RiskLevel;
  riskReason: string | null;
  createdAt: Date;
  prevHash: string;
}

export interface AuditEventInput {
  id?: string;
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  riskLevel?: RiskLevel;
  riskReason?: string | null;
  ipHash?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
}

export interface AuditDbClient {
  auditLog: {
    findFirst: (args: {
      orderBy: Array<{ createdAt: "desc" } | { id: "desc" }>;
      select: { rowHash: true };
    }) => Promise<{ rowHash: string } | null>;
    create: (args: {
      data: Prisma.AuditLogCreateInput;
    }) => Promise<{ id: string; prevHash: string | null; rowHash: string; createdAt: Date }>;
  };
}

function generateAuditId(): string {
  return `aud_${randomBytes(12).toString("hex")}`;
}

/**
 * Strips sensitive keys recursively so secrets, passwords, tokens, and recovery
 * codes are never persisted into `audit_logs.metadataJson`.
 */
export function sanitizeAuditMetadata(
  value: unknown,
  depth = 0,
): Prisma.InputJsonValue | undefined {
  if (depth > 6 || value === undefined) return undefined;
  if (value === null) {
    return null as unknown as Prisma.InputJsonValue;
  }
  if (typeof value === "boolean" || typeof value === "number") {
    return value;
  }
  if (typeof value === "string") {
    return value.slice(0, 1000);
  }
  if (Array.isArray(value)) {
    return value
      .slice(0, 50)
      .map((item) =>
        item === null ? null : (sanitizeAuditMetadata(item, depth + 1) ?? null),
      );
  }
  if (typeof value === "object") {
    const safePairs: Array<[string, Prisma.InputJsonValue]> = [];
    for (const [k, v] of Object.entries(value as Record<string, unknown>).slice(0, 50)) {
      // Guard against prototype-pollution keys and redact sensitive credentials.
      if (k === "__proto__" || k === "constructor" || k === "prototype") {
        continue;
      }
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        safePairs.push([k, "[REDACTED]"]);
        continue;
      }
      const cleaned = sanitizeAuditMetadata(v, depth + 1);
      if (cleaned !== undefined) {
        safePairs.push([k, cleaned]);
      }
    }
    return Object.fromEntries(safePairs);
  }
  return String(value).slice(0, 200);
}

/**
 * Computes the deterministic SHA-256 hash-chain link for an audit log row.
 * Uses unambiguous field separators to prevent boundary-concatenation collisions.
 */
export function computeAuditRowHash(input: AuditHashInput): string {
  const canonical = [
    input.id,
    input.actorId ?? "",
    input.action,
    input.resourceType,
    input.resourceId ?? "",
    input.riskLevel,
    input.riskReason ?? "",
    input.createdAt.toISOString(),
    input.prevHash,
  ].join("|");

  return sha256Hex(canonical);
}

/**
 * Verifies integrity of an ordered (oldest -> newest) sequence of audit records.
 */
export function verifyAuditChain(
  records: ReadonlyArray<{
    id: string;
    actorId: string | null;
    action: string;
    resourceType: string;
    resourceId: string | null;
    riskLevel: RiskLevel;
    riskReason: string | null;
    createdAt: Date;
    prevHash: string | null;
    rowHash: string;
  }>,
): { valid: boolean; brokenAtId?: string } {
  let expectedPrevHash = GENESIS_AUDIT_HASH;

  for (const record of records) {
    const prevHash = record.prevHash ?? GENESIS_AUDIT_HASH;
    if (prevHash !== expectedPrevHash) {
      return { valid: false, brokenAtId: record.id };
    }

    const expectedRowHash = computeAuditRowHash({
      id: record.id,
      actorId: record.actorId,
      action: record.action,
      resourceType: record.resourceType,
      resourceId: record.resourceId,
      riskLevel: record.riskLevel,
      riskReason: record.riskReason,
      createdAt: record.createdAt,
      prevHash,
    });

    if (record.rowHash !== expectedRowHash) {
      return { valid: false, brokenAtId: record.id };
    }
    expectedPrevHash = record.rowHash;
  }

  return { valid: true };
}

/**
 * Fail-closed append-only hash-chained audit logger.
 * Call inside a Prisma transaction alongside the audited mutation whenever possible.
 * Never swallows persistence failures.
 */
export async function logAuditEvent(
  txOrDb: AuditDbClient,
  input: AuditEventInput,
) {
  const id = input.id ?? generateAuditId();
  const createdAt = input.createdAt ?? new Date();
  const riskLevel: RiskLevel = input.riskLevel ?? "LOW";
  const actorId = input.actorId ?? null;
  const actorEmail = input.actorEmail ?? null;
  const resourceId = input.resourceId ?? null;
  const riskReason = input.riskReason ?? null;
  const ipHash = input.ipHash ?? null;
  const userAgent = input.userAgent ? input.userAgent.slice(0, 512) : null;

  const latest = await txOrDb.auditLog.findFirst({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { rowHash: true },
  });
  const prevHash = latest?.rowHash ?? GENESIS_AUDIT_HASH;

  const rowHash = computeAuditRowHash({
    id,
    actorId,
    action: input.action,
    resourceType: input.resourceType,
    resourceId,
    riskLevel,
    riskReason,
    createdAt,
    prevHash,
  });

  const metadataJson = input.metadata
    ? sanitizeAuditMetadata(input.metadata)
    : undefined;

  return txOrDb.auditLog.create({
    data: {
      id,
      actorId,
      actorEmail,
      action: input.action,
      resourceType: input.resourceType,
      resourceId,
      riskLevel,
      riskReason,
      ipHash,
      userAgent,
      ...(metadataJson !== undefined ? { metadataJson } : {}),
      prevHash,
      rowHash,
      createdAt,
    },
  });
}
