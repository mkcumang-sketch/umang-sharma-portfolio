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
import { capabilitySchema } from "@/lib/validation";

export async function GET() {
  try {
    await requireAdminSession();
    const capabilities = await prisma.capability.findMany({
      orderBy: [{ sortOrder: "asc" }],
      include: { previewMedia: { select: { id: true, storageKey: true } } },
    });
    return NextResponse.json(
      { capabilities },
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

    const created = await prisma.$transaction(async (tx) => {
      const cap = await tx.capability.create({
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
        action: "capability.created",
        resourceType: "Capability",
        resourceId: cap.id,
        riskLevel: "LOW",
        ipHash,
        userAgent,
      });

      return cap;
    });

    revalidatePortfolio();
    return NextResponse.json({ capability: created }, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
