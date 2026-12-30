import { hash, verify, type Options as Argon2Options } from "@node-rs/argon2";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/db";

const isProduction = process.env.NODE_ENV === "production";

/**
 * Argon2id parameters aligned with OWASP Password Storage Cheat Sheet.
 * Uses numeric discriminant `2` (Algorithm.Argon2id) because @node-rs/argon2
 * declares an ambient const enum incompatible with `isolatedModules`.
 */
export const ARGON2_OPTIONS: Argon2Options = {
  algorithm: 2,
  memoryCost: 65536, // 64 MiB
  timeCost: 3,
  parallelism: 1,
};

export async function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  if (!password || !storedHash) return false;
  try {
    return await verify(storedHash, password, ARGON2_OPTIONS);
  } catch {
    return false;
  }
}

export function getAuthSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret || secret.length < 32) {
    // Allow build-time/static module analysis in non-production without hardcoding a secret.
    if (isProduction) {
      throw new Error(
        "BETTER_AUTH_SECRET must be set and at least 32 characters in production.",
      );
    }
    return "";
  }
  return secret;
}

const trustedOrigins = process.env.BETTER_AUTH_URL
  ? [new URL(process.env.BETTER_AUTH_URL).origin]
  : [];

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    // Single-admin portfolio: public self-registration is strictly disabled.
    disableSignUp: true,
    minPasswordLength: 14,
    maxPasswordLength: 128,
    password: {
      hash: hashPassword,
      verify: async ({ password, hash: storedHash }) =>
        verifyPassword(password, storedHash),
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "ADMIN",
        input: false,
      },
      mfaEnabled: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      lockedUntil: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 8, // 8 hours
    updateAge: 60 * 15, // 15 minutes sliding refresh
    /**
     * AUDIT FINDING (Phase 5 — verified in better-auth@1.7.32 internal-adapter.mjs:347):
     * Better Auth generates a random 32-char opaque token and stores it RAW in the DB
     * column mapped from `token` (currently `sessions.tokenHash` — name retained to
     * avoid destructive migration). Compensating controls:
     *   1. Cookies are HMAC-SHA256 signed with BETTER_AUTH_SECRET (DB read alone cannot
     *      forge a valid session cookie without BETTER_AUTH_SECRET).
     *   2. HttpOnly + SameSite=Strict + Secure + __Host- cookie prefix in production.
     *   3. Short 8h TTL, server-side revocation checks, mfaVerified + step-up reauth.
     *   4. Runtime app_rw least-privilege DB role; rotating BETTER_AUTH_SECRET revokes all cookies.
     */
    fields: {
      token: "tokenHash",
      ipAddress: "ipHash",
    },
    additionalFields: {
      mfaVerified: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      lastReauthAt: {
        type: "date",
        required: false,
        input: false,
      },
      revokedAt: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },
  advanced: {
    useSecureCookies: isProduction,
    // __Host- prefix enforces Secure, Path=/, and no Domain attribute in production.
    cookiePrefix: isProduction ? "__Host-portfolio" : "portfolio",
    defaultCookieAttributes: {
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
      path: "/",
    },
  },
  plugins: [nextCookies()],
});

export type AuthInstance = typeof auth;
