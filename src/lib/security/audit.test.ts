import { describe, expect, it } from "vitest";
import {
  GENESIS_AUDIT_HASH,
  logAuditEvent,
  sanitizeAuditMetadata,
  verifyAuditChain,
  type AuditDbClient,
} from "./audit";

function createInMemoryAuditDb() {
  const rows: Array<{
    id: string;
    actorId: string | null;
    action: string;
    resourceType: string;
    resourceId: string | null;
    riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    riskReason: string | null;
    createdAt: Date;
    prevHash: string | null;
    rowHash: string;
    metadataJson?: unknown;
  }> = [];

  const client: AuditDbClient = {
    auditLog: {
      findFirst: async () => {
        const last = rows[rows.length - 1];
        return last ? { rowHash: last.rowHash } : null;
      },
      create: async ({ data }) => {
        const entry = {
          id: data.id ?? "missing",
          actorId: data.actorId ?? null,
          action: data.action,
          resourceType: data.resourceType,
          resourceId: data.resourceId ?? null,
          riskLevel: data.riskLevel ?? "LOW",
          riskReason: data.riskReason ?? null,
          createdAt:
            data.createdAt instanceof Date
              ? data.createdAt
              : new Date(data.createdAt ?? Date.now()),
          prevHash: data.prevHash ?? null,
          rowHash: data.rowHash,
          metadataJson: data.metadataJson,
        };
        rows.push(entry);
        return entry;
      },
    },
  };

  return { rows, client };
}

describe("audit hash chain", () => {
  it("links prevHash -> rowHash deterministically across entries", async () => {
    const { rows, client } = createInMemoryAuditDb();

    const first = await logAuditEvent(client, {
      id: "aud_001",
      actorId: "user_1",
      action: "auth.admin.seeded",
      resourceType: "User",
      resourceId: "user_1",
      riskLevel: "HIGH",
      riskReason: "Initial provision",
      createdAt: new Date("2026-12-30T10:00:00.000Z"),
    });

    const second = await logAuditEvent(client, {
      id: "aud_002",
      actorId: "user_1",
      action: "auth.login.succeeded",
      resourceType: "Session",
      resourceId: "sess_1",
      riskLevel: "LOW",
      createdAt: new Date("2026-12-30T10:05:00.000Z"),
    });

    expect(first.prevHash).toBe(GENESIS_AUDIT_HASH);
    expect(second.prevHash).toBe(first.rowHash);
    expect(verifyAuditChain(rows)).toEqual({ valid: true });
  });

  it("detects mutation of a historical row when recomputed", async () => {
    const { rows, client } = createInMemoryAuditDb();

    await logAuditEvent(client, {
      id: "aud_001",
      actorId: "user_1",
      action: "auth.login.failed",
      resourceType: "User",
      resourceId: "user_1",
      riskLevel: "MEDIUM",
      createdAt: new Date("2026-12-30T10:00:00.000Z"),
    });

    await logAuditEvent(client, {
      id: "aud_002",
      actorId: "user_1",
      action: "project.updated",
      resourceType: "Project",
      resourceId: "proj_1",
      riskLevel: "LOW",
      createdAt: new Date("2026-12-30T10:01:00.000Z"),
    });

    // Tamper with the first row's riskLevel
    rows[0]!.riskLevel = "LOW";
    expect(verifyAuditChain(rows)).toEqual({
      valid: false,
      brokenAtId: "aud_001",
    });
  });

  it("redacts sensitive metadata keys before persistence", () => {
    const cleaned = sanitizeAuditMetadata({
      password: "super-secret-password",
      tokenHash: "abc123",
      nested: { totpSecretEnc: "iv:tag:ct", note: "safe" },
    });

    expect(cleaned).toEqual({
      password: "[REDACTED]",
      tokenHash: "[REDACTED]",
      nested: { totpSecretEnc: "[REDACTED]", note: "safe" },
    });
  });
});
