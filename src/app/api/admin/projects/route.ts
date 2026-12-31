import { NextResponse } from "next/server";
import {
  formatZodIssues,
  handleAdminApiError,
  parseJsonBody,
  safeRequestMeta,
} from "@/lib/admin-api";
import { requireAdminSession, verifyCsrfOrigin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { revalidatePortfolio } from "@/lib/revalidate-portfolio";
import { logAuditEvent } from "@/lib/security/audit";
import { projectSchema } from "@/lib/validation";

export async function GET() {
  try {
    await requireAdminSession();

    const projects = await prisma.project.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      include: {
        coverMedia: {
          select: { id: true, storageKey: true, altText: true },
        },
      },
    });

    return NextResponse.json(
      { projects },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  try {
    const ctx = await requireAdminSession();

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

    const created = await prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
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
        action: "project.created",
        resourceType: "Project",
        resourceId: project.id,
        riskLevel: "LOW",
        ipHash,
        userAgent,
        metadata: { slug: project.slug, status: project.status },
      });

      return project;
    });

    revalidatePortfolio(created.slug);
    return NextResponse.json({ project: created }, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
