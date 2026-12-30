import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

export interface RateLimitRow {
  count: number;
  resetAt: Date;
}

export interface RateLimitDbClient {
  $queryRaw: (query: Prisma.Sql) => Promise<RateLimitRow[]>;
}

/**
 * Extracts the best-effort client IP from standard proxy headers.
 * Always hash the returned value via `hashIp()` before storing or keying logs.
 */
export function extractClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

/**
 * Atomic, race-free DB-backed fixed-window rate limiter using a single
 * parameterized PostgreSQL `INSERT ... ON CONFLICT ("key") DO UPDATE`.
 *
 * Eliminates the READ COMMITTED findUnique -> upsert/update race window.
 * FAILS CLOSED (`allowed: false`) on unexpected DB errors.
 */
export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number,
  dbClient: RateLimitDbClient = prisma,
  now: Date = new Date(),
): Promise<RateLimitResult> {
  const windowMs = Math.max(1, windowSeconds) * 1000;
  const nextResetAt = new Date(now.getTime() + windowMs);

  if (!key || maxRequests <= 0 || windowSeconds <= 0) {
    return { allowed: false, remaining: 0, resetAt: nextResetAt };
  }

  try {
    const query = Prisma.sql`
      INSERT INTO "public"."rate_limits" ("key", "count", "resetAt")
      VALUES (${key}, 1, ${nextResetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "rate_limits"."resetAt" <= ${now} THEN 1
          ELSE "rate_limits"."count" + 1
        END,
        "resetAt" = CASE
          WHEN "rate_limits"."resetAt" <= ${now} THEN ${nextResetAt}
          ELSE "rate_limits"."resetAt"
        END
      RETURNING "count", "resetAt";
    `;

    const rows = await dbClient.$queryRaw(query);
    const row = rows[0];
    if (!row || typeof row.count !== "number" || !(row.resetAt instanceof Date)) {
      return { allowed: false, remaining: 0, resetAt: nextResetAt };
    }

    const allowed = row.count <= maxRequests;
    const remaining = Math.max(0, maxRequests - row.count);
    return { allowed, remaining, resetAt: row.resetAt };
  } catch (error) {
    console.error(
      "[rate-limit] DB error; failing closed:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return {
      allowed: false,
      remaining: 0,
      resetAt: nextResetAt,
    };
  }
}
