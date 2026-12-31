import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export type AuthGuardCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "MFA_REQUIRED"
  | "REAUTH_REQUIRED"
  | "CSRF_REJECTED";

export class AuthGuardError extends Error {
  public readonly status: 401 | 403;
  public readonly code: AuthGuardCode;

  constructor(status: 401 | 403, code: AuthGuardCode, message: string) {
    super(message);
    this.name = "AuthGuardError";
    this.status = status;
    this.code = code;
  }
}

export interface VerifiedAdminSession {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    mfaEnabled: boolean;
    lockedUntil: Date | null;
  };
  session: {
    id: string;
    expiresAt: Date;
    mfaVerified: boolean;
    lastReauthAt: Date | null;
    revokedAt: Date | null;
  };
}

export interface GuardOptions {
  /** Optional dependency override for deterministic unit testing. */
  loadSession?: () => Promise<VerifiedAdminSession | null>;
  /** Optional clock override for deterministic testing. */
  now?: Date;
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Default loader that verifies the HMAC-signed opaque Better Auth session cookie
 * (signed with BETTER_AUTH_SECRET — verified raw token stored in `sessions.tokenHash`;
 * see Phase 5 audit note in src/lib/auth.ts) and cross-checks live revocation,
 * expiration, role, MFA, and lockout state in PostgreSQL.
 */
async function defaultLoadSession(): Promise<VerifiedAdminSession | null> {
  const reqHeaders = await headers();
  const result = await auth.api.getSession({ headers: reqHeaders });
  if (!result?.session?.id || !result?.user?.id) {
    return null;
  }

  const dbSession = await prisma.session.findUnique({
    where: { id: result.session.id },
    select: {
      id: true,
      expiresAt: true,
      mfaVerified: true,
      lastReauthAt: true,
      revokedAt: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          mfaEnabled: true,
          lockedUntil: true,
        },
      },
    },
  });

  if (!dbSession) return null;

  return {
    user: dbSession.user,
    session: {
      id: dbSession.id,
      expiresAt: dbSession.expiresAt,
      mfaVerified: dbSession.mfaVerified,
      lastReauthAt: dbSession.lastReauthAt,
      revokedAt: dbSession.revokedAt,
    },
  };
}

/**
 * Pre-MFA guard used EXCLUSIVELY by /api/admin/mfa/enroll and /api/admin/mfa/verify.
 * Allows `mfaVerified === false` while still enforcing non-revoked, non-expired,
 * ADMIN role, and non-locked account state.
 */
export async function requirePreMfaAdminSession(
  options: GuardOptions = {},
): Promise<VerifiedAdminSession> {
  const now = options.now ?? new Date();
  const load = options.loadSession ?? defaultLoadSession;
  const ctx = await load();

  if (!ctx) {
    throw new AuthGuardError(401, "UNAUTHENTICATED", "Authentication required.");
  }

  if (ctx.session.revokedAt !== null) {
    throw new AuthGuardError(401, "UNAUTHENTICATED", "Session has been revoked.");
  }

  if (ctx.session.expiresAt.getTime() <= now.getTime()) {
    throw new AuthGuardError(401, "UNAUTHENTICATED", "Session has expired.");
  }

  if (ctx.user.role !== "ADMIN") {
    throw new AuthGuardError(403, "FORBIDDEN", "Administrator role required.");
  }

  if (
    ctx.user.lockedUntil !== null &&
    ctx.user.lockedUntil.getTime() > now.getTime()
  ) {
    throw new AuthGuardError(403, "FORBIDDEN", "Account is temporarily locked.");
  }

  return ctx;
}

/**
 * Centralized server-side authorization guard.
 * Enforces: valid non-revoked, non-expired session -> ADMIN role -> not locked.
 * Mandatory TOTP/MFA enforcement has been removed so standard email+password
 * admin sessions are accepted directly.
 */
export async function requireAdminSession(
  options: GuardOptions = {},
): Promise<VerifiedAdminSession> {
  return requirePreMfaAdminSession(options);
}

/**
 * Step-up reauthentication helper retained for route signature compatibility.
 * Delegates directly to `requireAdminSession()` — repeated step-up reauth
 * prompts (`403 REAUTH_REQUIRED`) are disabled.
 */
export async function requireRecentReauth(
  _maxAgeMinutes = 10,
  options: GuardOptions = {},
): Promise<VerifiedAdminSession> {
  void _maxAgeMinutes;
  return requireAdminSession(options);
}

function getAllowedOrigins(expectedBaseUrl: string | undefined): Set<string> {
  const allowed = new Set<string>();
  const addUrl = (raw: string | undefined) => {
    if (!raw?.trim()) return;
    try {
      const candidate = /^https?:\/\//i.test(raw.trim())
        ? raw.trim()
        : `https://${raw.trim()}`;
      allowed.add(new URL(candidate).origin);
    } catch {
      // Ignore malformed env values
    }
  };

  addUrl(expectedBaseUrl);
  // Only expand trusted platform origins when using default env config
  if (expectedBaseUrl === process.env.BETTER_AUTH_URL) {
    addUrl(process.env.VERCEL_URL);
    addUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  }
  return allowed;
}

/**
 * Validates `Origin` (or fallback `Referer`) against `BETTER_AUTH_URL`
 * (and trusted Vercel deployment env origins when unset/using default env)
 * on state-changing HTTP methods. Fails closed when header or config is missing.
 */
export function verifyCsrfOrigin(
  request: Request,
  expectedBaseUrl: string | undefined = process.env.BETTER_AUTH_URL,
): boolean {
  if (SAFE_METHODS.has(request.method.toUpperCase())) {
    return true;
  }

  const allowedOrigins = getAllowedOrigins(expectedBaseUrl);
  if (allowedOrigins.size === 0) {
    return false;
  }

  const originHeader = request.headers.get("origin");
  if (originHeader) {
    try {
      return allowedOrigins.has(new URL(originHeader).origin);
    } catch {
      return false;
    }
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader) {
    try {
      return allowedOrigins.has(new URL(refererHeader).origin);
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Converts an `AuthGuardError` into a minimal JSON NextResponse without leaking internals.
 */
export function authErrorToResponse(error: unknown): NextResponse {
  unstable_rethrow(error);

  if (error instanceof AuthGuardError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.status },
    );
  }
  return NextResponse.json(
    { error: "INTERNAL_ERROR", message: "An unexpected error occurred." },
    { status: 500 },
  );
}
