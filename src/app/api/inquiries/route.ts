import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { hashIp } from "@/lib/security/crypto";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { inquirySchema } from "@/lib/validation";

const MAX_INQUIRY_BODY_BYTES = 16 * 1024; // 16 KiB
const INQUIRY_RATE_LIMIT = 5;
const INQUIRY_RATE_WINDOW_SECONDS = 3600; // 1 hour

export async function POST(request: Request) {
  // 1. CSRF Origin/Referer verification
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  const dbConfigured = Boolean(process.env.DATABASE_URL?.trim());
  let ipHash: string | null = null;

  // 2. When DB is configured, enforce rate limit immediately to protect parsing/DB paths.
  if (dbConfigured) {
    try {
      ipHash = hashIp(extractClientIp(request));
    } catch {
      return NextResponse.json(
        {
          error: "SERVICE_UNAVAILABLE",
          message: "Inquiry service is temporarily unavailable.",
        },
        { status: 503 },
      );
    }

    const rl = await checkRateLimit(
      `inquiry:${ipHash}`,
      INQUIRY_RATE_LIMIT,
      INQUIRY_RATE_WINDOW_SECONDS,
    );
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: "RATE_LIMITED",
          message: "Too many inquiries submitted. Please try again later.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.max(1, Math.ceil((rl.resetAt.getTime() - Date.now()) / 1000)),
            ),
          },
        },
      );
    }
  }

  // 3. Enforce request body size limit before parsing JSON.
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_INQUIRY_BODY_BYTES) {
      return NextResponse.json(
        { error: "PAYLOAD_TOO_LARGE", message: "Request body exceeds size limit." },
        { status: 413 },
      );
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { error: "INVALID_BODY", message: "Unable to read request body." },
      { status: 400 },
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_INQUIRY_BODY_BYTES) {
    return NextResponse.json(
      { error: "PAYLOAD_TOO_LARGE", message: "Request body exceeds size limit." },
      { status: 413 },
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  // 4. Strict Zod validation (.strict() + empty honeypot website field).
  const validated = inquirySchema.safeParse(parsedJson);
  if (!validated.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_FAILED",
        message: "Please review your inquiry details and try again.",
      },
      { status: 400 },
    );
  }

  // 5. Never fake persistence if DB is not connected in local preview.
  if (!dbConfigured || !ipHash) {
    return NextResponse.json(
      {
        error: "SERVICE_UNAVAILABLE",
        message:
          "Database is not configured in this preview environment. Inquiry was not saved.",
      },
      { status: 503 },
    );
  }

  try {
    await prisma.inquiry.create({
      data: {
        name: validated.data.name,
        email: validated.data.email,
        phone: validated.data.phone ?? null,
        scopes: validated.data.scopes,
        message: validated.data.message,
        ipHash,
      },
    });

    return NextResponse.json(
      { ok: true, message: "Inquiry submitted. Thank you for reaching out." },
      { status: 201 },
    );
  } catch (error) {
    console.error(
      "[inquiries] Failed to persist inquiry:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return NextResponse.json(
      {
        error: "SERVICE_UNAVAILABLE",
        message: "Unable to save inquiry right now. Please try again later.",
      },
      { status: 503 },
    );
  }
}
