import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AdminConsole } from "@/components/admin/AdminConsole";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function AdminDashboardPage() {
  const hdrs = await headers();

  let session: Awaited<ReturnType<typeof auth.api.getSession>> = null;
  try {
    session = await auth.api.getSession({ headers: hdrs });
  } catch {
    // Fail closed if auth or DB configuration is unavailable.
    redirect("/admin/login");
  }

  if (
    !session?.session?.id ||
    !session?.user?.id ||
    (session.user as { role?: string }).role !== "ADMIN"
  ) {
    redirect("/admin/login");
  }

  // Cross-check live session revocation, expiry, role, and lockout state in PostgreSQL.
  let dbSession: {
    expiresAt: Date;
    revokedAt: Date | null;
    user: {
      role: string;
      lockedUntil: Date | null;
    };
  } | null = null;

  try {
    dbSession = await prisma.session.findUnique({
      where: { id: session.session.id },
      select: {
        expiresAt: true,
        revokedAt: true,
        user: {
          select: {
            role: true,
            lockedUntil: true,
          },
        },
      },
    });
  } catch {
    redirect("/admin/login");
  }

  const now = new Date();
  if (
    !dbSession ||
    dbSession.revokedAt !== null ||
    dbSession.expiresAt.getTime() <= now.getTime() ||
    dbSession.user.role !== "ADMIN" ||
    (dbSession.user.lockedUntil !== null &&
      dbSession.user.lockedUntil.getTime() > now.getTime())
  ) {
    redirect("/admin/login");
  }

  return <AdminConsole />;
}
