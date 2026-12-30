import { NextResponse } from "next/server";
import {
  handleAdminApiError,
  parseJsonBody,
  safeRequestMeta,
} from "@/lib/admin-api";
import { requirePreMfaAdminSession, verifyCsrfOrigin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import {
  consumeRecoveryCode,
  generateRecoveryCodes,
  verifyTotpToken,
} from "@/lib/mfa";
import { logAuditEvent } from "@/lib/security/audit";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { mfaVerifySchema } from "@/lib/validation";

const MFA_MAX_ATTEMPTS = 10;
const MFA_WINDOW_SECONDS = 300; // 5 min

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  try {
    const ctx = await requirePreMfaAdminSession();

    const rl = await checkRateLimit(
      `mfa:${ctx.user.id}`,
      MFA_MAX_ATTEMPTS,
      MFA_WINDOW_SECONDS,
    );
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "RATE_LIMITED", message: "Too many MFA attempts. Try again later." },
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

    const parsedBody = await parseJsonBody(request, 4096);
    if (!parsedBody.ok) return parsedBody.response;

    const validated = mfaVerifySchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return NextResponse.json(
        { error: "VALIDATION_FAILED", message: "Invalid verification code format." },
        { status: 400 },
      );
    }

    const { code, mode } = validated.data;
    const isRecoveryAttempt =
      mode === "recovery" || code.includes("-");
    const { ipHash, userAgent } = safeRequestMeta(request);

    if (isRecoveryAttempt) {
      const result = await prisma.$transaction(async (tx) => {
        const consumed = await consumeRecoveryCode(tx, {
          userId: ctx.user.id,
          actorEmail: ctx.user.email,
          candidateCode: code,
          ipHash,
          userAgent,
        });

        if (!consumed) {
          await logAuditEvent(tx, {
            actorId: ctx.user.id,
            actorEmail: ctx.user.email,
            action: "auth.recovery_code.failed",
            resourceType: "User",
            resourceId: ctx.user.id,
            riskLevel: "HIGH",
            riskReason: "Invalid MFA recovery code attempted",
            ipHash,
            userAgent,
          });
          return false;
        }

        // Force fresh MFA re-enrollment after recovery code consumption.
        await tx.user.update({
          where: { id: ctx.user.id },
          data: { mfaEnabled: false, totpSecretEnc: null },
        });
        return true;
      });

      if (!result) {
        return NextResponse.json(
          { error: "INVALID_CODE", message: "Invalid verification code." },
          { status: 401 },
        );
      }

      return NextResponse.json(
        {
          ok: true,
          recoveryUsed: true,
          mustReenroll: true,
          message:
            "Recovery code consumed. All sessions were revoked and MFA must be re-enrolled.",
        },
        { status: 200, headers: { "Cache-Control": "no-store" } },
      );
    }

    // TOTP path
    const userRecord = await prisma.user.findUnique({
      where: { id: ctx.user.id },
      select: { id: true, mfaEnabled: true, totpSecretEnc: true },
    });

    if (!userRecord?.totpSecretEnc) {
      return NextResponse.json(
        { error: "MFA_NOT_ENROLLED", message: "MFA enrollment has not been started." },
        { status: 400 },
      );
    }

    const valid = verifyTotpToken(userRecord.totpSecretEnc, code);
    if (!valid) {
      await prisma.$transaction(async (tx) => {
        await logAuditEvent(tx, {
          actorId: ctx.user.id,
          actorEmail: ctx.user.email,
          action: "auth.mfa.verify_failed",
          resourceType: "User",
          resourceId: ctx.user.id,
          riskLevel: "MEDIUM",
          riskReason: "Invalid TOTP code supplied",
          ipHash,
          userAgent,
        });
      });

      return NextResponse.json(
        { error: "INVALID_CODE", message: "Invalid verification code." },
        { status: 401 },
      );
    }

    const now = new Date();
    const isInitialEnrollment = !userRecord.mfaEnabled;

    if (isInitialEnrollment) {
      const { plaintextCodes, hashedCodes } = await generateRecoveryCodes(10);

      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: ctx.user.id },
          data: { mfaEnabled: true },
        });

        await tx.recoveryCode.deleteMany({
          where: { userId: ctx.user.id },
        });

        await tx.recoveryCode.createMany({
          data: hashedCodes.map((codeHash) => ({
            userId: ctx.user.id,
            codeHash,
          })),
        });

        await tx.session.update({
          where: { id: ctx.session.id },
          data: { mfaVerified: true, lastReauthAt: now },
        });

        await logAuditEvent(tx, {
          actorId: ctx.user.id,
          actorEmail: ctx.user.email,
          action: "auth.mfa.enrolled",
          resourceType: "User",
          resourceId: ctx.user.id,
          riskLevel: "HIGH",
          riskReason: "TOTP MFA enabled and 10 recovery codes generated",
          ipHash,
          userAgent,
        });
      });

      return NextResponse.json(
        {
          ok: true,
          enrolled: true,
          recoveryCodes: plaintextCodes,
        },
        { status: 200, headers: { "Cache-Control": "no-store" } },
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.session.update({
        where: { id: ctx.session.id },
        data: { mfaVerified: true, lastReauthAt: now },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "auth.mfa.verified",
        resourceType: "Session",
        resourceId: ctx.session.id,
        riskLevel: "LOW",
        ipHash,
        userAgent,
      });
    });

    return NextResponse.json(
      { ok: true, mfaVerified: true },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}
