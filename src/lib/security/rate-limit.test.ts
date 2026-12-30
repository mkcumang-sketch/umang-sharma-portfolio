import { describe, expect, it, vi } from "vitest";
import { checkRateLimit, type RateLimitDbClient } from "./rate-limit";

describe("atomic checkRateLimit", () => {
  it("allows requests within maxRequests using atomic queryRaw", async () => {
    const now = new Date("2026-12-30T12:00:00.000Z");
    const resetAt = new Date(now.getTime() + 60_000);
    const db: RateLimitDbClient = {
      $queryRaw: vi.fn().mockResolvedValueOnce([{ count: 2, resetAt }]),
    };

    const result = await checkRateLimit("inquiry:abc", 5, 60, db, now);
    expect(result).toEqual({ allowed: true, remaining: 3, resetAt });
    expect(db.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it("blocks requests exceeding maxRequests", async () => {
    const now = new Date("2026-12-30T12:00:00.000Z");
    const resetAt = new Date(now.getTime() + 60_000);
    const db: RateLimitDbClient = {
      $queryRaw: vi.fn().mockResolvedValueOnce([{ count: 6, resetAt }]),
    };

    const result = await checkRateLimit("inquiry:abc", 5, 60, db, now);
    expect(result).toEqual({ allowed: false, remaining: 0, resetAt });
  });

  it("fails closed (allowed: false) on unexpected DB errors", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const db: RateLimitDbClient = {
      $queryRaw: vi.fn().mockRejectedValueOnce(new Error("DB connection lost")),
    };

    const result = await checkRateLimit("auth:POST:xyz", 20, 60, db);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    errorSpy.mockRestore();
  });
});
