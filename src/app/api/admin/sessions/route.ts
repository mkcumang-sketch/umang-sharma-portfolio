import { NextResponse } from "next/server";
import {
  handleAdminApiError,
  maskSessionId,
  parseJsonBody,
  safeRequestMeta,
} from "@/lib/admin-api";
import {
  requireAdminSession,
  requireRecentReauth,
  verifyCsrfOrigin,
} from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { logAuditEvent } from "@/lib/security/audit";
import { sessionDeleteSchema } from "@/lib/validation";

export async function GET() {
  try {
    const ctx = await requireAdminSession();

    const sessions = await prisma.session.findMany({
      where: {
        userId: ctx.user.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        ipHash: true,
        userAgent: true,
        createdAt: true,
        lastReauthAt: true,
        expiresAt: true,
        mfaVerified: true,
      },
    });

    return NextResponse.json(
      {
        sessions: sessions.map((s) => ({
          id: s.id,
          maskedId: maskSessionId(s.id),
          ipHashLabel: s.ipHash ? `${s.ipHash.slice(0, 12)}…` : "unknown",
          userAgent: s.userAgent,
          createdAt: s.createdAt.toISOString(),
          lastReauthAt: s.lastReauthAt ? s.lastReauthAt.toISOString() : null,
          expiresAt: s.expiresAt.toISOString(),
          mfaVerified: s.mfaVerified,
          isCurrent: s.id === ctx.session.id,
        })),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  try {
    const ctx = await requireAdminSession();

    const parsedBody = await parseJsonBody(request, 4096);
    if (!parsedBody.ok) return parsedBody.response;

    const validated = sessionDeleteSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return NextResponse.json(
        { error: "VALIDATION_FAILED", message: "Invalid session revocation payload." },
        { status: 400 },
      );
    }

    const { ipHash, userAgent } = safeRequestMeta(request);
    const now = new Date();

    if (validated.data.mode === "others") {
      await requireRecentReauth(10, { loadSession: async () => ctx });

      const result = await prisma.$transaction(async (tx) => {
        const revoked = await tx.session.updateMany({
          where: {
            userId: ctx.user.id,
            revokedAt: null,
            id: { not: ctx.session.id },
          },
          data: { revokedAt: now },
        });

        await logAuditEvent(tx, {
          actorId: ctx.user.id,
          actorEmail: ctx.user.email,
          action: "auth.sessions.revoked_all_others",
          resourceType: "Session",
          resourceId: ctx.session.id,
          riskLevel: "HIGH",
          riskReason: "Admin revoked all other active sessions",
          ipHash,
          userAgent,
          metadata: { revokedCount: revoked.count },
        });

        return revoked.count;
      });

      return NextResponse.json({ ok: true, revokedCount: result });
    }

    if (!validated.data.sessionId) {
      return NextResponse.json(
        { error: "VALIDATION_FAILED", message: "sessionId is required for single revoke." },
        { status: 400 },
      );
    }

    const targetId = validated.data.sessionId;
    await prisma.$transaction(async (tx) => {
      const target = await tx.session.findFirst({
        where: { id: targetId, userId: ctx.user.id, revokedAt: null },
        select: { id: true },
      });

      if (!target) {
        throw Object.assign(new Error("Session not found"), { code: "P2025" });
      }

      await tx.session.update({
        where: { id: target.id },
        data: { revokedAt: now },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "auth.session.revoked",
        resourceType: "Session",
        resourceId: target.id,
        riskLevel: "HIGH",
        riskReason: "Admin revoked an active session",
        ipHash,
        userAgent,
      });
    });

    return NextResponse.json({ ok: true, revokedId: maskSessionId(targetId) });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
