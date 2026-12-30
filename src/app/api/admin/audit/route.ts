import { NextResponse } from "next/server";
import { handleAdminApiError } from "@/lib/admin-api";
import { requireAdminSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { verifyAuditChain } from "@/lib/security/audit";

const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;

export async function GET(request: Request) {
  try {
    await requireAdminSession();

    const url = new URL(request.url);
    const rawPage = Number(url.searchParams.get("page") ?? "1");
    const rawSize = Number(url.searchParams.get("pageSize") ?? String(DEFAULT_PAGE_SIZE));
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const pageSize =
      Number.isFinite(rawSize) && rawSize >= 1
        ? Math.min(MAX_PAGE_SIZE, Math.floor(rawSize))
        : DEFAULT_PAGE_SIZE;

    const riskParam = url.searchParams.get("riskLevel")?.toUpperCase();
    const validRisk =
      riskParam === "LOW" ||
      riskParam === "MEDIUM" ||
      riskParam === "HIGH" ||
      riskParam === "CRITICAL"
        ? riskParam
        : undefined;

    // Fetch full ordered chain for cryptographic integrity verification.
    const allForVerification = await prisma.auditLog.findMany({
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        actorId: true,
        action: true,
        resourceType: true,
        resourceId: true,
        riskLevel: true,
        riskReason: true,
        createdAt: true,
        prevHash: true,
        rowHash: true,
      },
    });
    const integrity = verifyAuditChain(allForVerification);

    const [total, entries] = await Promise.all([
      prisma.auditLog.count({
        where: validRisk ? { riskLevel: validRisk } : undefined,
      }),
      prisma.auditLog.findMany({
        where: validRisk ? { riskLevel: validRisk } : undefined,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          actorId: true,
          actorEmail: true,
          action: true,
          resourceType: true,
          resourceId: true,
          riskLevel: true,
          riskReason: true,
          ipHash: true,
          userAgent: true,
          metadataJson: true,
          prevHash: true,
          rowHash: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json(
      {
        entries,
        chainValid: integrity.valid,
        brokenAtId: integrity.brokenAtId ?? null,
        page,
        pageSize,
        total,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}
