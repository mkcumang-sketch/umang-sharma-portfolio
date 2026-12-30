import { randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import * as OTPAuth from "otpauth";
import { ARGON2_OPTIONS } from "@/lib/auth";
import { logAuditEvent, type AuditDbClient } from "@/lib/security/audit";
import { decryptSecret, encryptSecret } from "@/lib/security/crypto";

export const TOTP_PERIOD_SECONDS = 30;
export const TOTP_DIGITS = 6;
export const TOTP_WINDOW = 1; // ±1 step tolerance
export const RECOVERY_CODE_COUNT = 10;
export const LOCKOUT_MAX_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MINUTES = 15;

// Crockford-like unambiguous uppercase alphabet (no 0/O/1/I)
const RECOVERY_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function buildTotp(secretBase32: string, label: string, issuer: string) {
  return new OTPAuth.TOTP({
    issuer,
    label,
    algorithm: "SHA1",
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD_SECONDS,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });
}

/**
 * Generates a fresh RFC 6238 TOTP secret, encrypts it at rest using AES-256-GCM,
 * and returns the encrypted envelope plus provisioning URI.
 */
export function generateTotpEnrollment(
  accountEmail: string,
  issuer = "Umang Sharma Portfolio",
): { totpSecretEnc: string; otpauthUri: string } {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = buildTotp(secret.base32, accountEmail, issuer);
  return {
    totpSecretEnc: encryptSecret(secret.base32),
    otpauthUri: totp.toString(),
  };
}

/**
 * Decrypts `totpSecretEnc` and verifies a 6-digit RFC 6238 TOTP token (±1 window).
 */
export function verifyTotpToken(
  totpSecretEnc: string,
  candidateToken: string,
  timestampMs?: number,
): boolean {
  const normalized = candidateToken.trim();
  if (!/^\d{6}$/.test(normalized)) return false;

  let secretBase32: string;
  try {
    secretBase32 = decryptSecret(totpSecretEnc);
  } catch {
    return false;
  }

  const totp = buildTotp(secretBase32, "admin", "Umang Sharma Portfolio");
  const delta = totp.validate({
    token: normalized,
    window: TOTP_WINDOW,
    timestamp: timestampMs,
  });
  return delta !== null;
}

function generateSingleRecoveryCode(): string {
  const bytes = randomBytes(12);
  let raw = "";
  for (let i = 0; i < 12; i++) {
    const byte = bytes.at(i) ?? 0;
    const idx = byte % RECOVERY_ALPHABET.length;
    raw += RECOVERY_ALPHABET.charAt(idx);
  }
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function normalizeRecoveryCode(code: string): string {
  return code.trim().toUpperCase();
}

/**
 * Generates `count` single-use CSPRNG recovery codes and Argon2id hashes.
 * Display `plaintextCodes` ONCE to the admin; store only `hashedCodes`.
 */
export async function generateRecoveryCodes(
  count = RECOVERY_CODE_COUNT,
): Promise<{ plaintextCodes: string[]; hashedCodes: string[] }> {
  const plaintextCodes: string[] = [];
  const hashedCodes: string[] = [];

  for (let i = 0; i < count; i++) {
    const code = generateSingleRecoveryCode();
    plaintextCodes.push(code);
    hashedCodes.push(await hash(normalizeRecoveryCode(code), ARGON2_OPTIONS));
  }

  return { plaintextCodes, hashedCodes };
}

export interface RecoveryDbClient extends AuditDbClient {
  recoveryCode: {
    findMany: (args: {
      where: { userId: string; usedAt: null };
      select: { id: true; codeHash: true };
    }) => Promise<Array<{ id: string; codeHash: string }>>;
    update: (args: {
      where: { id: string };
      data: { usedAt: Date };
    }) => Promise<unknown>;
  };
  session: {
    updateMany: (args: {
      where: { userId: string; revokedAt: null };
      data: { revokedAt: Date };
    }) => Promise<unknown>;
  };
}

/**
 * Verifies and consumes a single-use recovery code.
 * On success: marks `usedAt`, revokes ALL active sessions for the user, and
 * emits a HIGH-severity append-only audit log.
 */
export async function consumeRecoveryCode(
  dbClient: RecoveryDbClient,
  params: {
    userId: string;
    actorEmail: string;
    candidateCode: string;
    ipHash?: string | null;
    userAgent?: string | null;
  },
): Promise<boolean> {
  const normalized = normalizeRecoveryCode(params.candidateCode);
  if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalized)) {
    return false;
  }

  const unused = await dbClient.recoveryCode.findMany({
    where: { userId: params.userId, usedAt: null },
    select: { id: true, codeHash: true },
  });

  let matchedId: string | null = null;
  for (const row of unused) {
    try {
      const ok = await verify(row.codeHash, normalized, ARGON2_OPTIONS);
      if (ok && matchedId === null) {
        matchedId = row.id;
      }
    } catch {
      // Continue scanning without leaking hash format errors.
    }
  }

  if (!matchedId) {
    return false;
  }

  const now = new Date();
  await dbClient.recoveryCode.update({
    where: { id: matchedId },
    data: { usedAt: now },
  });

  // Global session revocation whenever a recovery code is used.
  await dbClient.session.updateMany({
    where: { userId: params.userId, revokedAt: null },
    data: { revokedAt: now },
  });

  await logAuditEvent(dbClient, {
    actorId: params.userId,
    actorEmail: params.actorEmail,
    action: "auth.recovery_code.used",
    resourceType: "RecoveryCode",
    resourceId: matchedId,
    riskLevel: "HIGH",
    riskReason: "MFA recovery code consumed; all active sessions revoked",
    ipHash: params.ipHash ?? null,
    userAgent: params.userAgent ?? null,
  });

  return true;
}

export interface LockoutDbClient extends AuditDbClient {
  user: {
    findUnique: (args: {
      where: { id: string };
      select: {
        id: true;
        email: true;
        failedAttempts: true;
        lockedUntil: true;
        updatedAt: true;
      };
    }) => Promise<{
      id: string;
      email: string;
      failedAttempts: number;
      lockedUntil: Date | null;
      updatedAt: Date;
    } | null>;
    update: (args: {
      where: { id: string };
      data: { failedAttempts: number; lockedUntil: Date | null };
    }) => Promise<unknown>;
  };
}

/**
 * Deterministic account lockout:
 * 5 failed login attempts within 15 minutes -> lock for 15 minutes + HIGH audit log.
 */
export async function recordFailedLoginAttempt(
  dbClient: LockoutDbClient,
  params: {
    userId: string;
    ipHash?: string | null;
    userAgent?: string | null;
    now?: Date;
  },
): Promise<{ locked: boolean; failedAttempts: number; lockedUntil: Date | null }> {
  const now = params.now ?? new Date();
  const windowMs = LOCKOUT_DURATION_MINUTES * 60 * 1000;

  const user = await dbClient.user.findUnique({
    where: { id: params.userId },
    select: {
      id: true,
      email: true,
      failedAttempts: true,
      lockedUntil: true,
      updatedAt: true,
    },
  });

  if (!user) {
    return { locked: false, failedAttempts: 0, lockedUntil: null };
  }

  const withinWindow = now.getTime() - user.updatedAt.getTime() <= windowMs;
  const nextAttempts = withinWindow ? user.failedAttempts + 1 : 1;
  const shouldLock = nextAttempts >= LOCKOUT_MAX_ATTEMPTS;
  const lockedUntil = shouldLock ? new Date(now.getTime() + windowMs) : null;

  await dbClient.user.update({
    where: { id: user.id },
    data: {
      failedAttempts: nextAttempts,
      lockedUntil,
    },
  });

  await logAuditEvent(dbClient, {
    actorId: user.id,
    actorEmail: user.email,
    action: shouldLock ? "auth.account.locked" : "auth.login.failed",
    resourceType: "User",
    resourceId: user.id,
    riskLevel: shouldLock ? "HIGH" : "MEDIUM",
    riskReason: shouldLock ? "Repeated failed logins" : "Invalid login credentials",
    ipHash: params.ipHash ?? null,
    userAgent: params.userAgent ?? null,
    metadata: { failedAttempts: nextAttempts },
    createdAt: now,
  });

  return { locked: shouldLock, failedAttempts: nextAttempts, lockedUntil };
}
