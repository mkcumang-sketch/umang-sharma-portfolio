import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthGuardError } from "@/lib/auth-guards";

const mockRequireAdminSession = vi.fn();
const mockRequireRecentReauth = vi.fn();

vi.mock("@/lib/auth-guards", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth-guards")>();
  return {
    ...actual,
    requireAdminSession: (...args: unknown[]) => mockRequireAdminSession(...args),
    requireRecentReauth: (...args: unknown[]) => mockRequireRecentReauth(...args),
  };
});

import { GET, POST } from "./route";
import { DELETE } from "./[id]/route";

const ORIGIN = "http://localhost:3000";

const validProject = {
  slug: "test-system",
  title: "Test System",
  summary: "A valid summary with more than ten characters.",
  problem: "A clear problem statement with sufficient detail.",
  solution: "A clear solution statement with sufficient detail.",
  architecture: "A clear architecture description with sufficient detail.",
  contribution: "A clear contribution description with sufficient detail.",
  stackTags: ["Next.js", "PostgreSQL"],
  status: "IN_PROGRESS",
  featured: false,
  sortOrder: 0,
};

describe("/api/admin/projects negative security tests", () => {
  const originalBaseUrl = process.env.BETTER_AUTH_URL;

  beforeEach(() => {
    process.env.BETTER_AUTH_URL = ORIGIN;
    vi.clearAllMocks();
  });

  afterEach(() => {
    if (originalBaseUrl === undefined) delete process.env.BETTER_AUTH_URL;
    else process.env.BETTER_AUTH_URL = originalBaseUrl;
  });

  it("rejects unauthenticated GET with 401", async () => {
    mockRequireAdminSession.mockRejectedValueOnce(
      new AuthGuardError(401, "UNAUTHENTICATED", "Authentication required."),
    );
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("rejects mfaVerified: false POST with 403", async () => {
    mockRequireAdminSession.mockRejectedValueOnce(
      new AuthGuardError(403, "MFA_REQUIRED", "MFA verification required."),
    );
    const req = new Request(`${ORIGIN}/api/admin/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify(validProject),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toBe("MFA_REQUIRED");
  });

  it("rejects cross-origin CSRF POST with 403", async () => {
    const req = new Request(`${ORIGIN}/api/admin/projects`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil.example.net",
      },
      body: JSON.stringify(validProject),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("rejects unexpected extra fields (.strict()) on POST with 400", async () => {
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
    const req = new Request(`${ORIGIN}/api/admin/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ ...validProject, injectedAdminFlag: true }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("rejects unauthenticated DELETE with 401", async () => {
    mockRequireRecentReauth.mockRejectedValueOnce(
      new AuthGuardError(401, "UNAUTHENTICATED", "Authentication required."),
    );
    const req = new Request(
      `${ORIGIN}/api/admin/projects/cm1234567890abcdefghijklm`,
      { method: "DELETE", headers: { Origin: ORIGIN } },
    );
    const res = await DELETE(req, {
      params: Promise.resolve({ id: "cm1234567890abcdefghijklm" }),
    });
    expect(res.status).toBe(401);
  });
});
