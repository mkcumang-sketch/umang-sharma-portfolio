import { NextResponse } from "next/server";
import {
  handleAdminApiError,
  parseJsonBody,
  safeRequestMeta,
} from "@/lib/admin-api";
import { verifyPassword } from "@/lib/auth";
import { requireAdminSession, verifyCsrfOrigin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { verifyTotpToken } from "@/lib/mfa";
import { logAuditEvent } from "@/lib/security/audit";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { reauthSchema } from "@/lib/validation";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  try {
    const ctx = await requireAdminSession();

    const rl = await checkRateLimit(`reauth:${ctx.user.id}`, 8, 300);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "RATE_LIMITED", message: "Too many reauthentication attempts." },
        { status: 429 },
      );
    }

    const parsedBody = await parseJsonBody(request, 4096);
    if (!parsedBody.ok) return parsedBody.response;

    const validated = reauthSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return NextResponse.json(
        { error: "VALIDATION_FAILED", message: "Password and 6-digit TOTP code required." },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: ctx.user.id },
      select: { passwordHash: true, totpSecretEnc: true, mfaEnabled: true },
    });

    if (!user?.totpSecretEnc || !user.mfaEnabled || !user.passwordHash) {
      return NextResponse.json(
        { error: "MFA_REQUIRED", message: "MFA must be enabled." },
        { status: 403 },
      );
    }

    const [passwordOk, totpOk] = await Promise.all([
      verifyPassword(validated.data.password, user.passwordHash),
      Promise.resolve(verifyTotpToken(user.totpSecretEnc, validated.data.totpCode)),
    ]);

    const { ipHash, userAgent } = safeRequestMeta(request);

    if (!passwordOk || !totpOk) {
      await prisma.$transaction(async (tx) => {
        await logAuditEvent(tx, {
          actorId: ctx.user.id,
          actorEmail: ctx.user.email,
          action: "auth.reauth.failed",
          resourceType: "Session",
          resourceId: ctx.session.id,
          riskLevel: "HIGH",
          riskReason: "Step-up reauthentication failed",
          ipHash,
          userAgent,
        });
      });

      return NextResponse.json(
        { error: "INVALID_CREDENTIALS", message: "Verification failed." },
        { status: 401 },
      );
    }

    const now = new Date();
    await prisma.$transaction(async (tx) => {
      await tx.session.update({
        where: { id: ctx.session.id },
        data: { lastReauthAt: now },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "auth.reauth.succeeded",
        resourceType: "Session",
        resourceId: ctx.session.id,
        riskLevel: "MEDIUM",
        riskReason: "Step-up reauthentication verified",
        ipHash,
        userAgent,
      });
    });

    return NextResponse.json(
      { ok: true, lastReauthAt: now.toISOString() },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}
