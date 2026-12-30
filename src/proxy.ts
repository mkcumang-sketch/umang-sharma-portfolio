import { NextRequest, NextResponse } from "next/server";

/**
 * Safely normalizes an optional R2 public domain into an HTTPS origin for CSP img-src.
 * Rejects malformed values or non-HTTPS schemes to prevent CSP header injection.
 */
function getSafeR2ImgOrigin(raw: string | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";

  try {
    const candidate = trimmed.startsWith("https://")
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:") return "";
    // Disallow whitespace, semicolons, quotes, or wildcards in origin.
    if (/[\s;'"]/.test(parsed.origin) || parsed.hostname.includes("*")) {
      return "";
    }
    return ` ${parsed.origin}`;
  } catch {
    return "";
  }
}

export function buildContentSecurityPolicy(
  nonce: string,
  r2PublicDomain?: string,
  isProduction: boolean = process.env.NODE_ENV === "production",
  isDevelopment: boolean = process.env.NODE_ENV === "development",
): string {
  const r2Origin = getSafeR2ImgOrigin(r2PublicDomain);
  // Next.js/React development mode requires 'unsafe-eval' for callstack reconstruction.
  // Production (and non-dev) CSP stays strictly free of 'unsafe-eval'.
  const scriptSrc = isDevelopment
    ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'`
    : `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`;

  const directives = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${r2Origin}`,
    "font-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isProduction ? ["upgrade-insecure-requests"] : []),
  ];

  return `${directives.join("; ")};`;
}

/**
 * Next.js 16 Proxy convention (replaces deprecated middleware.ts).
 * Runs on the Node.js runtime and forwards per-request CSP nonces.
 */
export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const cspHeader = buildContentSecurityPolicy(
    nonce,
    process.env.R2_PUBLIC_DOMAIN,
  );

  // Forward nonce and CSP on request headers so Server Components can read x-nonce.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set("Content-Security-Policy", cspHeader);
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload",
  );
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  response.headers.set("X-Frame-Options", "DENY");

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
