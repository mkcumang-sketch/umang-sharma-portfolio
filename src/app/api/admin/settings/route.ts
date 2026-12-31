import type { Prisma } from "@prisma/client";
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
import { settingsSchema } from "@/lib/validation";

export async function GET() {
  try {
    await requireAdminSession();
    const settings = await prisma.siteSettings.findUnique({
      where: { id: "singleton" },
    });
    return NextResponse.json(
      { settings },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function PUT(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  try {
    const ctx = await requireRecentReauth(10);

    const parsedBody = await parseJsonBody(request, 64 * 1024);
    if (!parsedBody.ok) return parsedBody.response;

    const validated = settingsSchema.safeParse(parsedBody.data);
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
      const saved = await tx.siteSettings.upsert({
        where: { id: "singleton" },
        create: {
          id: "singleton",
          heroTitle: data.heroTitle,
          heroSubtitle: data.heroSubtitle,
          availabilityText: data.availabilityText,
          availabilityActive: data.availabilityActive,
          heroPortraitUrl: data.heroPortraitUrl ?? null,
          aboutMainImageUrl: data.aboutMainImageUrl ?? null,
          aboutSecondaryImageUrl: data.aboutSecondaryImageUrl ?? null,
          contactPhotoUrl: data.contactPhotoUrl ?? null,
          aboutJson: data.aboutJson as Prisma.InputJsonValue,
          contactEmail: data.contactEmail ?? "",
          socialLinksJson: data.socialLinksJson as Prisma.InputJsonValue,
          updatedBy: ctx.user.id,
        },
        update: {
          heroTitle: data.heroTitle,
          heroSubtitle: data.heroSubtitle,
          availabilityText: data.availabilityText,
          availabilityActive: data.availabilityActive,
          heroPortraitUrl: data.heroPortraitUrl ?? null,
          aboutMainImageUrl: data.aboutMainImageUrl ?? null,
          aboutSecondaryImageUrl: data.aboutSecondaryImageUrl ?? null,
          contactPhotoUrl: data.contactPhotoUrl ?? null,
          aboutJson: data.aboutJson as Prisma.InputJsonValue,
          contactEmail: data.contactEmail ?? "",
          socialLinksJson: data.socialLinksJson as Prisma.InputJsonValue,
          updatedBy: ctx.user.id,
        },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "settings.updated",
        resourceType: "SiteSettings",
        resourceId: "singleton",
        riskLevel: "HIGH",
        riskReason: "Site settings or contact configuration updated",
        ipHash,
        userAgent,
      });

      return saved;
    });

    revalidatePortfolio();
    return NextResponse.json({ settings: updated }, { status: 200 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
