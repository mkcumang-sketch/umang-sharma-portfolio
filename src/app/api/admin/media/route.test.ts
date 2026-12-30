import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthGuardError } from "@/lib/auth-guards";
import { MAX_IMAGE_BYTES } from "@/lib/storage";

const mockRequireAdminSession = vi.fn();

vi.mock("@/lib/auth-guards", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth-guards")>();
  return {
    ...actual,
    requireAdminSession: (...args: unknown[]) => mockRequireAdminSession(...args),
  };
});

import { GET, POST } from "./route";

const ORIGIN = "http://localhost:3000";

const validAdminCtx = {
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
};

describe("/api/admin/media negative security tests", () => {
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

  it("rejects spoofed SVG renamed as .png with 415", async () => {
    mockRequireAdminSession.mockResolvedValueOnce(validAdminCtx);
    const form = new FormData();
    const svg = new File(
      ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
      "fake.png",
      { type: "image/png" },
    );
    form.append("file", svg);

    const req = new Request(`${ORIGIN}/api/admin/media`, {
      method: "POST",
      headers: { Origin: ORIGIN },
      body: form,
    });
    const res = await POST(req);
    expect(res.status).toBe(415);
  });

  it("rejects oversized file (>5 MiB) with 413", async () => {
    mockRequireAdminSession.mockResolvedValueOnce(validAdminCtx);
    const form = new FormData();
    const huge = new File(
      [new Uint8Array(MAX_IMAGE_BYTES + 1024)],
      "huge.png",
      { type: "image/png" },
    );
    form.append("file", huge);

    const req = new Request(`${ORIGIN}/api/admin/media`, {
      method: "POST",
      headers: { Origin: ORIGIN },
      body: form,
    });
    const res = await POST(req);
    expect(res.status).toBe(413);
  });
});
