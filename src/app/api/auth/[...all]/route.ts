import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/auth-guards";
import { hashIp } from "@/lib/security/crypto";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

const handlers = toNextJsHandler(auth);

const AUTH_GET_LIMIT = 60;
const AUTH_POST_LIMIT = 20;
const AUTH_WINDOW_SECONDS = 60;

function getClientIpKey(request: Request, method: string): string | null {
  try {
    const ipHash = hashIp(extractClientIp(request));
    return `auth:${method}:${ipHash}`;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const rateKey = getClientIpKey(request, "GET");
  if (!rateKey) {
    return NextResponse.json(
      { error: "SERVICE_UNAVAILABLE", message: "Security configuration incomplete." },
      { status: 503 },
    );
  }

  const rl = await checkRateLimit(rateKey, AUTH_GET_LIMIT, AUTH_WINDOW_SECONDS);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many requests. Try again later." },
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

  return handlers.GET(request);
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  const rateKey = getClientIpKey(request, "POST");
  if (!rateKey) {
    return NextResponse.json(
      { error: "SERVICE_UNAVAILABLE", message: "Security configuration incomplete." },
      { status: 503 },
    );
  }

  const rl = await checkRateLimit(rateKey, AUTH_POST_LIMIT, AUTH_WINDOW_SECONDS);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many requests. Try again later." },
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

  return handlers.POST(request);
}
