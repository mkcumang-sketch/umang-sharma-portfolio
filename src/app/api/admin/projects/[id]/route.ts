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
import { cuidIdSchema, projectSchema } from "@/lib/validation";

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
        { error: "INVALID_ID", message: "Invalid project ID." },
        { status: 400 },
      );
    }

    const parsedBody = await parseJsonBody(request, 64 * 1024);
    if (!parsedBody.ok) return parsedBody.response;

    const validated = projectSchema.safeParse(parsedBody.data);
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
      const project = await tx.project.update({
        where: { id },
        data: {
          slug: data.slug,
          title: data.title,
          summary: data.summary,
          problem: data.problem,
          solution: data.solution,
          architecture: data.architecture,
          contribution: data.contribution,
          stackTags: data.stackTags,
          liveUrl: data.liveUrl ?? null,
          repoUrl: data.repoUrl ?? null,
          status: data.status,
          featured: data.featured,
          sortOrder: data.sortOrder,
          coverMediaId: data.coverMediaId ?? null,
          coverImageUrl: data.coverImageUrl ?? null,
          coverVideoUrl: data.coverVideoUrl ?? null,
          galleryMediaIds: data.galleryMediaIds ?? [],
          galleryUrls: data.galleryUrls ?? [],
          updatedBy: ctx.user.id,
        },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "project.updated",
        resourceType: "Project",
        resourceId: project.id,
        riskLevel: "LOW",
        ipHash,
        userAgent,
        metadata: { slug: project.slug, featured: project.featured },
      });

      return project;
    });

    revalidatePortfolio(updated.slug);
    return NextResponse.json({ project: updated }, { status: 200 });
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
        { error: "INVALID_ID", message: "Invalid project ID." },
        { status: 400 },
      );
    }

    const { ipHash, userAgent } = safeRequestMeta(request);

    await prisma.$transaction(async (tx) => {
      const deleted = await tx.project.delete({
        where: { id },
        select: { id: true, slug: true },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "project.deleted",
        resourceType: "Project",
        resourceId: deleted.id,
        riskLevel: "HIGH",
        riskReason: "Project permanently deleted",
        ipHash,
        userAgent,
        metadata: { slug: deleted.slug },
      });
    });

    revalidatePortfolio();
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
