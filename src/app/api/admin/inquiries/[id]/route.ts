import { NextResponse } from "next/server";
import {
  handleAdminApiError,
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
import { cuidIdSchema, inquiryUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  try {
    const ctx = await requireAdminSession();
    const { id } = await context.params;
    if (!cuidIdSchema.safeParse(id).success) {
      return NextResponse.json(
        { error: "INVALID_ID", message: "Invalid inquiry ID." },
        { status: 400 },
      );
    }

    const parsedBody = await parseJsonBody(request, 4096);
    if (!parsedBody.ok) return parsedBody.response;

    const validated = inquiryUpdateSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return NextResponse.json(
        { error: "VALIDATION_FAILED", message: "Invalid inquiry status." },
        { status: 400 },
      );
    }

    const { ipHash, userAgent } = safeRequestMeta(request);

    const updated = await prisma.$transaction(async (tx) => {
      const inquiry = await tx.inquiry.update({
        where: { id },
        data: { status: validated.data.status },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "inquiry.status_updated",
        resourceType: "Inquiry",
        resourceId: inquiry.id,
        riskLevel: "LOW",
        ipHash,
        userAgent,
        metadata: { status: inquiry.status },
      });

      return inquiry;
    });

    return NextResponse.json({ inquiry: updated }, { status: 200 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  try {
    const ctx = await requireRecentReauth(10);
    const { id } = await context.params;
    if (!cuidIdSchema.safeParse(id).success) {
      return NextResponse.json(
        { error: "INVALID_ID", message: "Invalid inquiry ID." },
        { status: 400 },
      );
    }

    const { ipHash, userAgent } = safeRequestMeta(request);

    await prisma.$transaction(async (tx) => {
      const deleted = await tx.inquiry.delete({
        where: { id },
        select: { id: true },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "inquiry.deleted",
        resourceType: "Inquiry",
        resourceId: deleted.id,
        riskLevel: "HIGH",
        riskReason: "Inquiry deleted permanently",
        ipHash,
        userAgent,
      });
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
