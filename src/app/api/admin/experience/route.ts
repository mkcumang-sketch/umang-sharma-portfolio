import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  handleAdminApiError,
  parseJsonBody,
  safeRequestMeta,
} from "@/lib/admin-api";
import { requireAdminSession, verifyCsrfOrigin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { logAuditEvent } from "@/lib/security/audit";
import { experienceSchema } from "@/lib/validation";

export async function GET() {
  try {
    await requireAdminSession();
    const experiences = await prisma.experience.findMany({
      orderBy: [{ sortOrder: "asc" }],
    });
    return NextResponse.json(
      { experiences },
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

    const validated = experienceSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return NextResponse.json(
        { error: "VALIDATION_FAILED", message: "Invalid experience payload." },
        { status: 400 },
      );
    }

    const { ipHash, userAgent } = safeRequestMeta(request);
    const data = validated.data;

    const created = await prisma.$transaction(async (tx) => {
      const exp = await tx.experience.create({
        data: {
          organisation: data.organisation,
          role: data.role,
          periodLabel: data.periodLabel,
          description: data.description,
          sortOrder: data.sortOrder,
          verified: data.verified,
        },
      });

      await logAuditEvent(tx, {
        actorId: ctx.user.id,
        actorEmail: ctx.user.email,
        action: "experience.created",
        resourceType: "Experience",
        resourceId: exp.id,
        riskLevel: "LOW",
        ipHash,
        userAgent,
      });

      return exp;
    });

    revalidatePath("/");
    return NextResponse.json({ experience: created }, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
