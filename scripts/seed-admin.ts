/**
 * One-time CLI script to seed the single ADMIN account.
 * NEVER hardcode credentials in source code.
 *
 * Usage:
 *   ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="..." pnpm exec tsx scripts/seed-admin.ts
 *   ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="..." pnpm exec tsx scripts/seed-admin.ts --reset-password
 */
import { hash } from "@node-rs/argon2";
import { ARGON2_OPTIONS } from "../src/lib/auth";
import { prisma } from "../src/lib/db";
import { logAuditEvent } from "../src/lib/security/audit";

const MIN_PASSWORD_LENGTH = 14;

async function main() {
  const resetPassword = process.argv.includes("--reset-password");
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Umang Sharma";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Valid ADMIN_EMAIL environment variable is required.");
  }

  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `ADMIN_PASSWORD environment variable is required (minimum ${MIN_PASSWORD_LENGTH} characters).`,
    );
  }

  const existingAdmin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    select: { id: true, email: true },
  });

  if (existingAdmin && !resetPassword) {
    throw new Error(
      "An ADMIN account already exists. Pass --reset-password explicitly to rotate its password.",
    );
  }

  const passwordHash = await hash(password, ARGON2_OPTIONS);

  await prisma.$transaction(async (tx) => {
    if (existingAdmin && resetPassword) {
      if (existingAdmin.email !== email) {
        throw new Error(
          "ADMIN_EMAIL does not match the existing ADMIN account.",
        );
      }

      await tx.user.update({
        where: { id: existingAdmin.id },
        data: {
          passwordHash,
          failedAttempts: 0,
          lockedUntil: null,
        },
      });

      await tx.account.upsert({
        where: {
          providerId_accountId: {
            providerId: "credential",
            accountId: existingAdmin.id,
          },
        },
        create: {
          userId: existingAdmin.id,
          providerId: "credential",
          accountId: existingAdmin.id,
          password: passwordHash,
        },
        update: {
          password: passwordHash,
        },
      });

      // Revoke all sessions upon password reset.
      await tx.session.updateMany({
        where: { userId: existingAdmin.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      await logAuditEvent(tx, {
        actorId: existingAdmin.id,
        actorEmail: existingAdmin.email,
        action: "auth.admin.password_reset_cli",
        resourceType: "User",
        resourceId: existingAdmin.id,
        riskLevel: "CRITICAL",
        riskReason: "Admin password rotated via CLI seed script",
      });

      console.log("Admin password rotated and active sessions revoked.");
      return;
    }

    const user = await tx.user.create({
      data: {
        email,
        emailVerified: true,
        name,
        role: "ADMIN",
        passwordHash,
        mfaEnabled: false,
      },
      select: { id: true, email: true },
    });

    await tx.account.create({
      data: {
        userId: user.id,
        providerId: "credential",
        accountId: user.id,
        password: passwordHash,
      },
    });

    await logAuditEvent(tx, {
      actorId: user.id,
      actorEmail: user.email,
      action: "auth.admin.seeded",
      resourceType: "User",
      resourceId: user.id,
      riskLevel: "HIGH",
      riskReason: "Initial admin account provisioned via CLI",
    });

    console.log("Single ADMIN account seeded. Complete TOTP MFA enrollment on first sign-in.");
  });
}

main()
  .catch((err) => {
    console.error("[seed-admin] Failed:", err instanceof Error ? err.message : "Unknown error");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
