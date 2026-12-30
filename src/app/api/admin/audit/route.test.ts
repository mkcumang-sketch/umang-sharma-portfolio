import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthGuardError } from "@/lib/auth-guards";
import { computeAuditRowHash, GENESIS_AUDIT_HASH } from "@/lib/security/audit";

const mockRequireAdminSession = vi.fn();
const mockFindMany = vi.fn();
const mockCount = vi.fn();

vi.mock("@/lib/auth-guards", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth-guards")>();
  return {
    ...actual,
    requireAdminSession: (...args: unknown[]) => mockRequireAdminSession(...args),
  };
});

vi.mock("@/lib/db", () => ({
  prisma: {
    auditLog: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
      count: (...args: unknown[]) => mockCount(...args),
    },
  },
}));

import { GET } from "./route";

describe("/api/admin/audit negative security tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated GET with 401", async () => {
    mockRequireAdminSession.mockRejectedValueOnce(
      new AuthGuardError(401, "UNAUTHENTICATED", "Authentication required."),
    );
    const req = new Request("http://localhost:3000/api/admin/audit");
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("reports chainValid: false when a mock audit row is tampered", async () => {
    mockRequireAdminSession.mockResolvedValueOnce({
      user: {
        id: "u1",
        email: "admin@example.com",
        name: "Admin",
        role: "ADMIN",
        mfaEnabled: true,
        lockedUntil: null,
      },
      session: {
        id: "s1",
        expiresAt: new Date(Date.now() + 60_000),
        mfaVerified: true,
        lastReauthAt: new Date(),
        revokedAt: null,
      },
    });

    const createdAt = new Date("2026-12-30T10:00:00.000Z");
    const rowHash = computeAuditRowHash({
      id: "aud_1",
      actorId: "u1",
      action: "project.deleted",
      resourceType: "Project",
      resourceId: "p1",
      riskLevel: "HIGH",
      riskReason: "Deleted",
      createdAt,
      prevHash: GENESIS_AUDIT_HASH,
    });

    const tamperedRow = {
      id: "aud_1",
      actorId: "u1",
      action: "project.deleted",
      resourceType: "Project",
      resourceId: "p1",
      // Tampered from HIGH -> LOW after hash was computed!
      riskLevel: "LOW" as const,
      riskReason: "Deleted",
      createdAt,
      prevHash: GENESIS_AUDIT_HASH,
      rowHash,
    };

    mockFindMany
      .mockResolvedValueOnce([tamperedRow])
      .mockResolvedValueOnce([tamperedRow]);
    mockCount.mockResolvedValueOnce(1);

    const req = new Request("http://localhost:3000/api/admin/audit");
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      chainValid: boolean;
      brokenAtId: string | null;
    };
    expect(body.chainValid).toBe(false);
    expect(body.brokenAtId).toBe("aud_1");
  });
});
