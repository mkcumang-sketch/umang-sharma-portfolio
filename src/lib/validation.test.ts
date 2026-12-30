import { describe, expect, it } from "vitest";
import { inquirySchema, projectSchema } from "./validation";

const validInquiry = {
  name: "Umang Sharma",
  email: "umang@example.com",
  phone: "+1 555-0100",
  scopes: ["Architecture", "Security Audit"],
  message: "Interested in discussing a monochrome portfolio redesign.",
  website: "",
};

const validProject = {
  slug: "zero-trust-portfolio",
  title: "Zero-Trust Portfolio",
  summary: "A monochrome engineering portfolio hardened to ASVS 5.0.",
  problem: "Most personal portfolios neglect CSP, audit trails, and upload safety.",
  solution: "Built a strict Next.js App Router foundation with append-only audits.",
  architecture: "PostgreSQL role separation with swappable WebP-sanitizing storage.",
  contribution: "End-to-end architecture, schema design, and security verification.",
  stackTags: ["Next.js", "PostgreSQL", "Prisma"],
  liveUrl: "https://example.com",
  repoUrl: "https://github.com/example/portfolio",
  status: "IN_PROGRESS" as const,
  featured: true,
  sortOrder: 1,
  coverMediaId: "cm1234567890abcdefghijklm",
};

describe("inquirySchema", () => {
  it("accepts a valid inquiry with an empty honeypot", () => {
    const parsed = inquirySchema.safeParse(validInquiry);
    expect(parsed.success).toBe(true);
  });

  it("rejects unexpected extra fields (.strict())", () => {
    const parsed = inquirySchema.safeParse({
      ...validInquiry,
      role: "ADMIN",
      isAdmin: true,
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects a filled honeypot website field", () => {
    const parsed = inquirySchema.safeParse({
      ...validInquiry,
      website: "https://spam.example.com",
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects empty scopes or >6 scopes", () => {
    expect(
      inquirySchema.safeParse({ ...validInquiry, scopes: [] }).success,
    ).toBe(false);
    expect(
      inquirySchema.safeParse({
        ...validInquiry,
        scopes: ["1", "2", "3", "4", "5", "6", "7"],
      }).success,
    ).toBe(false);
  });
});

describe("projectSchema", () => {
  it("accepts a valid project payload", () => {
    const parsed = projectSchema.safeParse(validProject);
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid slug characters", () => {
    expect(
      projectSchema.safeParse({ ...validProject, slug: "Bad_Slug!" }).success,
    ).toBe(false);
  });

  it("rejects javascript: URLs in liveUrl/repoUrl", () => {
    expect(
      projectSchema.safeParse({
        ...validProject,
        liveUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("rejects unexpected extra fields (.strict())", () => {
    expect(
      projectSchema.safeParse({ ...validProject, injected: "nope" }).success,
    ).toBe(false);
  });

  it("rejects non-CUID coverMediaId", () => {
    expect(
      projectSchema.safeParse({ ...validProject, coverMediaId: "../../secret" })
        .success,
    ).toBe(false);
  });
});
