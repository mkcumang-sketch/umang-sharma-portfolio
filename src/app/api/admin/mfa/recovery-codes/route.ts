import { NextResponse } from "next/server";
import { handleAdminApiError, safeRequestMeta } from "@/lib/admin-api";
import { requireRecentReauth, verifyCsrfOrigin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { generateRecoveryCodes } from "@/lib/mfa";
import { logAuditEvent } from "@/lib/security/audit";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  try {
    const ctx = await requireRecentReauth(10);
    const { plaintextCodes, hashedCodes } = await generateRecoveryCodes(10);
    const { ipHash, userAgent } = safeRequestMeta(request);

    await prisma.$transaction(async (tx) => {
      await tx.recoveryCode.deleteMany({
        where: { userId: ctx.user.id },
      });

      await tx.recoveryCode.createMany({
        data: hashedCodes.map((codeHash) => ({
          userId: ctx.user.id,
          codeHash,
        })),
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "auth.recovery_codes.regenerated",
        resourceType: "RecoveryCode",
        resourceId: ctx.user.id,
        riskLevel: "HIGH",
        riskReason: "Recovery codes regenerated after step-up reauth",
        ipHash,
        userAgent,
      });
    });

    return NextResponse.json(
      { ok: true, recoveryCodes: plaintextCodes },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}
