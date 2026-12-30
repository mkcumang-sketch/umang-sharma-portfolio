import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { AuthGuardError } from "@/lib/auth-guards";
import { hashIp } from "@/lib/security/crypto";
import { extractClientIp } from "@/lib/security/rate-limit";

export const DEFAULT_MAX_JSON_BYTES = 64 * 1024; // 64 KiB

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
  );
  return NextResponse.json(
    { error: "INTERNAL_ERROR", message: "An unexpected error occurred." },
    { status: 500 },
  );
}