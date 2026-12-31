import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { AuthGuardError } from "@/lib/auth-guards";
import { hashIp } from "@/lib/security/crypto";
import { extractClientIp } from "@/lib/security/rate-limit";

export const DEFAULT_MAX_JSON_BYTES = 64 * 1024; // 64 KiB

/**
 * Formats Zod validation issues into a concise, human-readable message
 * so admin forms show exact field errors instead of failing generically.
 */
export function formatZodIssues(error: z.ZodError): string {
  const details = error.issues.slice(0, 4).map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "payload";
    return `${path}: ${issue.message}`;
  });
  return details.length > 0
    ? `Validation failed — ${details.join("; ")}`
    : "Invalid payload.";
}

export function safeRequestMeta(request: Request): {
  ipHash: string | null;
  userAgent: string;
} {
  let ipHash: string | null = null;
  try {
    ipHash = hashIp(extractClientIp(request));
  } catch {
    ipHash = null;
  }
  const userAgent = (request.headers.get("user-agent") ?? "unknown").slice(0, 512);
  return { ipHash, userAgent };
}

export async function parseJsonBody(
  request: Request,
  maxBytes = DEFAULT_MAX_JSON_BYTES,
): Promise<
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse }
> {
  const declared = request.headers.get("content-length");
  if (declared) {
    const n = Number(declared);
    if (Number.isFinite(n) && n > maxBytes) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "PAYLOAD_TOO_LARGE", message: "Request body exceeds size limit." },
          { status: 413 },
        ),
      };
    }
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "INVALID_BODY", message: "Unable to read request body." },
        { status: 400 },
      ),
    };
  }

  if (Buffer.byteLength(raw, "utf8") > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "PAYLOAD_TOO_LARGE", message: "Request body exceeds size limit." },
        { status: 413 },
      ),
    };
  }

  try {
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "INVALID_JSON", message: "Request body must be valid JSON." },
        { status: 400 },
      ),
    };
  }
}

export function maskSessionId(id: string): string {
  if (id.length <= 8) return "****";
  return `${id.slice(0, 4)}…${id.slice(-4)}`;
}

export function handleAdminApiError(error: unknown): NextResponse {
  // Never swallow Next.js internal dynamic/prerender bailout errors under cacheComponents.
  unstable_rethrow(error);

  if (error instanceof AuthGuardError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.status },
    );
  }

  const code = (error as { code?: unknown })?.code;
  if (code === "P2025") {
    return NextResponse.json(
      { error: "NOT_FOUND", message: "Record not found." },
      { status: 404 },
    );
  }
  if (code === "P2002") {
    return NextResponse.json(
      { error: "CONFLICT", message: "A record with this unique value already exists." },
      { status: 409 },
    );
  }

  const errorName = error instanceof Error ? error.name : "";
  const errorMessage = error instanceof Error ? error.message : "";
  const isStorageReadOnly =
    code === "EROFS" ||
    code === "EACCES" ||
    code === "EPERM" ||
    /read-only file system/i.test(errorMessage);
  const isStorageConfigError =
    /STORAGE_PROVIDER|R2_ACCOUNT_ID|R2_ACCESS_KEY_ID|R2_SECRET_ACCESS_KEY|R2_BUCKET_NAME/i.test(
      errorMessage,
    );

  if (isStorageReadOnly) {
    return NextResponse.json(
      {
        error: "STORAGE_READ_ONLY",
        message:
          "Serverless filesystem is read-only. Configure STORAGE_PROVIDER=\"r2\" with object storage credentials, or paste an https:// image URL instead.",
      },
      { status: 503 },
    );
  }

  if (isStorageConfigError) {
    return NextResponse.json(
      {
        error: "STORAGE_UNAVAILABLE",
        message:
          "Object storage is not configured on the server. Set STORAGE_PROVIDER=\"r2\" and R2 credentials, or paste an https:// image URL.",
      },
      { status: 503 },
    );
  }

  const isConfigUnavailable =
    errorName === "BetterAuthError" ||
    /BETTER_AUTH_SECRET|TOTP_ENCRYPTION_KEY|IP_HASH_SALT|DATABASE_URL|Environment variable not found/i.test(
      errorMessage,
    );

  if (isConfigUnavailable) {
    return NextResponse.json(
      {
        error: "SERVICE_UNAVAILABLE",
        message: "Required server configuration is missing.",
      },
      { status: 503 },
    );
  }

  console.error(
    "[admin-api] Unexpected error:",
    error instanceof Error ? error.name : "UnknownError",
    code ?? "",
  );
  return NextResponse.json(
    { error: "INTERNAL_ERROR", message: "An unexpected error occurred." },
    { status: 500 },
  );
}