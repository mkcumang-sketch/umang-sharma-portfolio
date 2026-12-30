import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { handleAdminApiError, safeRequestMeta } from "@/lib/admin-api";
import {
  requirePreMfaAdminSession,
  requireRecentReauth,
  verifyCsrfOrigin,
} from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { generateTotpEnrollment } from "@/lib/mfa";
import { logAuditEvent } from "@/lib/security/audit";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  try {
    const ctx = await requirePreMfaAdminSession();

    // If MFA is already enabled, require recent step-up reauth before re-enrollment.
    if (ctx.user.mfaEnabled) {
      await requireRecentReauth(10, { loadSession: async () => ctx });
    }

    const { totpSecretEnc, otpauthUri } = generateTotpEnrollment(ctx.user.email);
    const manualSecret = new URL(otpauthUri).searchParams.get("secret") ?? "";

    // Generate QR strictly locally as a data URL so the TOTP secret never leaves this server.
    const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
      width: 240,
      margin: 2,
      color: { dark: "#050505", light: "#FFFFFF" },
    });

    const { ipHash, userAgent } = safeRequestMeta(request);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: ctx.user.id },
        data: { totpSecretEnc },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "auth.mfa.enroll_initiated",
        resourceType: "User",
        resourceId: ctx.user.id,
        riskLevel: "HIGH",
        riskReason: ctx.user.mfaEnabled
          ? "MFA re-enrollment initiated"
          : "Initial MFA enrollment initiated",
        ipHash,
        userAgent,
      });
    });

    return NextResponse.json(
      { ok: true, qrDataUrl, manualSecret },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}
