import { NextResponse } from "next/server";
import {
  formatZodIssues,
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
import { revalidatePortfolio } from "@/lib/revalidate-portfolio";
import { logAuditEvent } from "@/lib/security/audit";
import { capabilitySchema, cuidIdSchema } from "@/lib/validation";

export async function PUT(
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
        { error: "INVALID_ID", message: "Invalid capability ID." },
        { status: 400 },
      );
    }

    const parsedBody = await parseJsonBody(request, 16 * 1024);
    if (!parsedBody.ok) return parsedBody.response;

    const validated = capabilitySchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "VALIDATION_FAILED",
          message: formatZodIssues(validated.error),
        },
        { status: 400 },
      );
    }

    const { ipHash, userAgent } = safeRequestMeta(request);
    const data = validated.data;

    const updated = await prisma.$transaction(async (tx) => {
      const cap = await tx.capability.update({
        where: { id },
        data: {
          title: data.title,
          description: data.description,
          previewMediaId: data.previewMediaId ?? null,
          visualUrl: data.visualUrl ?? null,
          sortOrder: data.sortOrder,
        },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "capability.updated",
        resourceType: "Capability",
        resourceId: cap.id,
        riskLevel: "LOW",
        ipHash,
        userAgent,
      });

      return cap;
    });

    revalidatePortfolio();
    return NextResponse.json({ capability: updated }, { status: 200 });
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
        { error: "INVALID_ID", message: "Invalid capability ID." },
        { status: 400 },
      );
    }

    const { ipHash, userAgent } = safeRequestMeta(request);

    await prisma.$transaction(async (tx) => {
      const deleted = await tx.capability.delete({
        where: { id },
        select: { id: true },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "capability.deleted",
        resourceType: "Capability",
        resourceId: deleted.id,
        riskLevel: "HIGH",
        riskReason: "Capability deleted",
        ipHash,
        userAgent,
      });
    });

    revalidatePortfolio();
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
