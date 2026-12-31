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
import { getStorageAdapter } from "@/lib/storage";
import { cuidIdSchema, mediaAltUpdateSchema } from "@/lib/validation";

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
        { error: "INVALID_ID", message: "Invalid media ID." },
        { status: 400 },
      );
    }

    const parsedBody = await parseJsonBody(request, 4096);
    if (!parsedBody.ok) return parsedBody.response;

    const validated = mediaAltUpdateSchema.safeParse(parsedBody.data);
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

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.mediaAsset.update({
        where: { id },
        data: { altText: validated.data.altText },
        select: { id: true, altText: true, storageKey: true },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "media.alt_updated",
        resourceType: "MediaAsset",
        resourceId: record.id,
        riskLevel: "LOW",
        ipHash,
        userAgent,
      });

      return record;
    });

    revalidatePortfolio();
    return NextResponse.json({ asset: updated }, { status: 200 });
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
        { error: "INVALID_ID", message: "Invalid media ID." },
        { status: 400 },
      );
    }

    const { ipHash, userAgent } = safeRequestMeta(request);

    const deleted = await prisma.$transaction(async (tx) => {
      const record = await tx.mediaAsset.delete({
        where: { id },
        select: { id: true, storageKey: true, sha256: true },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "media.deleted",
        resourceType: "MediaAsset",
        resourceId: record.id,
        riskLevel: "HIGH",
        riskReason: "Media asset permanently deleted",
        ipHash,
        userAgent,
        metadata: { storageKey: record.storageKey, sha256: record.sha256 },
      });

      return record;
    });

    const adapter = getStorageAdapter();
    await adapter.delete(deleted.storageKey);

    revalidatePortfolio();
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
