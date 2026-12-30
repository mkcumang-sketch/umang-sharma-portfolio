import { describe, expect, it } from "vitest";
import {
  AuthGuardError,
  requireAdminSession,
  requireRecentReauth,
  verifyCsrfOrigin,
  type VerifiedAdminSession,
} from "./auth-guards";

const NOW = new Date("2026-12-30T12:00:00.000Z");

function makeSession(
  overrides: {
    user?: Partial<VerifiedAdminSession["user"]>;
    session?: Partial<VerifiedAdminSession["session"]>;
  } = {},
): VerifiedAdminSession {
  return {
    user: {
      id: "user_1",
      email: "admin@example.com",
      name: "Umang Sharma",
      role: "ADMIN",
      mfaEnabled: true,
      lockedUntil: null,
      ...overrides.user,
    },
    session: {
      id: "sess_1",
      expiresAt: new Date(NOW.getTime() + 60 * 60 * 1000),
      mfaVerified: true,
      lastReauthAt: new Date(NOW.getTime() - 2 * 60 * 1000),
      revokedAt: null,
      ...overrides.session,
    },
  };
}

describe("requireAdminSession", () => {
  it("accepts a valid ADMIN session with MFA verified", async () => {
    const ctx = await requireAdminSession({
      now: NOW,
      loadSession: async () => makeSession(),
    });
    expect(ctx.user.role).toBe("ADMIN");
    expect(ctx.session.mfaVerified).toBe(true);
  });

  it("rejects missing session with 401", async () => {
    await expect(
      requireAdminSession({ now: NOW, loadSession: async () => null }),
    ).rejects.toMatchObject({
      name: "AuthGuardError",
      status: 401,
      code: "UNAUTHENTICATED",
    } satisfies Partial<AuthGuardError>);
  });

  it("rejects revoked session with 401", async () => {
    await expect(
      requireAdminSession({
        now: NOW,
        loadSession: async () =>
          makeSession({ session: { revokedAt: new Date(NOW.getTime() - 1000) } }),
      }),
    ).rejects.toMatchObject({ status: 401, code: "UNAUTHENTICATED" });
  });

  it("rejects wrong role with 403", async () => {
    await expect(
      requireAdminSession({
        now: NOW,
        loadSession: async () => makeSession({ user: { role: "VIEWER" } }),
      }),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });

  it("accepts a valid ADMIN session without requiring MFA", async () => {
    const ctx = await requireAdminSession({
      now: NOW,
      loadSession: async () => makeSession({ session: { mfaVerified: false } }),
    });
    expect(ctx.user.role).toBe("ADMIN");
  });
});

describe("requireRecentReauth", () => {
  it("allows action regardless of stale or null lastReauthAt", async () => {
    const ctxStale = await requireRecentReauth(10, {
      now: NOW,
      loadSession: async () =>
        makeSession({
          session: { lastReauthAt: new Date(NOW.getTime() - 60 * 60 * 1000) },
        }),
    });
    expect(ctxStale.session.id).toBe("sess_1");

    const ctxNull = await requireRecentReauth(10, {
      now: NOW,
      loadSession: async () => makeSession({ session: { lastReauthAt: null } }),
    });
    expect(ctxNull.session.id).toBe("sess_1");
  });
});

describe("verifyCsrfOrigin", () => {
  const BASE = "https://portfolio.example.com";

  it("allows safe GET requests regardless of Origin", () => {
    const req = new Request(`${BASE}/api/admin/health`, { method: "GET" });
    expect(verifyCsrfOrigin(req, BASE)).toBe(true);
  });

  it("allows same-origin POST requests", () => {
    const req = new Request(`${BASE}/api/auth/sign-in`, {
      method: "POST",
      headers: { Origin: BASE },
    });
    expect(verifyCsrfOrigin(req, BASE)).toBe(true);
  });

  it("rejects cross-origin POST requests", () => {
    const req = new Request(`${BASE}/api/auth/sign-in`, {
      method: "POST",
      headers: { Origin: "https://evil.example.net" },
    });
    expect(verifyCsrfOrigin(req, BASE)).toBe(false);
  });

  it("rejects POST requests missing both Origin and Referer", () => {
    const req = new Request(`${BASE}/api/auth/sign-in`, { method: "POST" });
    expect(verifyCsrfOrigin(req, BASE)).toBe(false);
  });
});
