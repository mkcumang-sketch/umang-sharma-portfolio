import { NextResponse } from "next/server";
import { handleAdminApiError } from "@/lib/admin-api";
import { requireAdminSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  try {
    await requireAdminSession();

    const url = new URL(request.url);
    const statusParam = url.searchParams.get("status")?.toUpperCase();
    const validStatus =
      statusParam === "NEW" ||
      statusParam === "REVIEWED" ||
      statusParam === "ARCHIVED"
        ? statusParam
        : undefined;

    const inquiries = await prisma.inquiry.findMany({
      where: validStatus ? { status: validStatus } : undefined,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        scopes: true,
        message: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(
      { inquiries },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}
