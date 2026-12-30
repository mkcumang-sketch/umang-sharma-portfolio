import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST } from "./route";

const ORIGIN = "http://localhost:3000";

const validBody = {
  name: "Umang Test",
  email: "test@example.com",
  scopes: ["AUTOMATION / N8N"],
  message: "Testing the inquiry API validation path end to end.",
  website: "",
};

function makePost(body: unknown, origin = ORIGIN) {
  return new Request(`${ORIGIN}/api/inquiries`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/inquiries", () => {
  const originalBaseUrl = process.env.BETTER_AUTH_URL;
  const originalDbUrl = process.env.DATABASE_URL;

  beforeEach(() => {
    process.env.BETTER_AUTH_URL = ORIGIN;
    delete process.env.DATABASE_URL;
  });

  afterEach(() => {
    if (originalBaseUrl === undefined) delete process.env.BETTER_AUTH_URL;
    else process.env.BETTER_AUTH_URL = originalBaseUrl;

    if (originalDbUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = originalDbUrl;
  });

  it("rejects cross-origin CSRF requests with 403", async () => {
    const res = await POST(makePost(validBody, "https://attacker.example.net"));
    expect(res.status).toBe(403);
  });

  it("rejects invalid payload with 400", async () => {
    const res = await POST(
      makePost({ ...validBody, email: "not-an-email", message: "short" }),
    );
    expect(res.status).toBe(400);
  });

  it("rejects filled honeypot website field with 400", async () => {
    const res = await POST(
      makePost({ ...validBody, website: "https://spam.example.com" }),
    );
    expect(res.status).toBe(400);
  });

  it("rejects unexpected extra fields (.strict()) with 400", async () => {
    const res = await POST(
      makePost({ ...validBody, status: "REVIEWED", role: "ADMIN" }),
    );
    expect(res.status).toBe(400);
  });

  it("rejects oversized body (>16 KiB) with 413", async () => {
    const huge = JSON.stringify({ ...validBody, message: "x".repeat(20_000) });
    const res = await POST(makePost(huge));
    expect(res.status).toBe(413);
  });

  it("returns 503 cleanly (never fakes success) when DB is not connected", async () => {
    const res = await POST(makePost(validBody));
    expect(res.status).toBe(503);
  });
});
