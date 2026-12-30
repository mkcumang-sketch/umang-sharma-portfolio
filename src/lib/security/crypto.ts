import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
} from "node:crypto";

const AES_ALGORITHM = "aes-256-gcm";
const KEY_BYTE_LENGTH = 32;
const IV_BYTE_LENGTH = 12;
const AUTH_TAG_BYTE_LENGTH = 16;

const BASE64_REGEX = /^[A-Za-z0-9+/]*={0,2}$/;

function getTotpEncryptionKey(): Buffer {
  const raw = process.env.TOTP_ENCRYPTION_KEY?.trim();
  if (!raw) {
    throw new Error("TOTP_ENCRYPTION_KEY is missing. Refusing operation (fail closed).");
  }

  if (!BASE64_REGEX.test(raw) || raw.length % 4 !== 0) {
    throw new Error("TOTP_ENCRYPTION_KEY must be valid base64 encoding of 32 bytes.");
  }

  const key = Buffer.from(raw, "base64");
  if (key.length !== KEY_BYTE_LENGTH) {
    throw new Error(
      `TOTP_ENCRYPTION_KEY must decode to exactly ${KEY_BYTE_LENGTH} bytes (got ${key.length}).`,
    );
  }
  return key;
}

function getIpHashSalt(): string {
  const salt = process.env.IP_HASH_SALT?.trim();
  if (!salt || salt.length < 16) {
    throw new Error(
      "IP_HASH_SALT is missing or too short (minimum 16 characters). Refusing operation.",
    );
  }
  return salt;
}

/**
 * Encrypts a sensitive secret using AES-256-GCM with a random 12-byte IV
 * and 16-byte authentication tag. Output format: `<iv_b64>:<tag_b64>:<ct_b64>`.
 */
export function encryptSecret(plaintext: string): string {
  if (typeof plaintext !== "string" || plaintext.length === 0) {
    throw new Error("Cannot encrypt an empty secret.");
  }

  const key = getTotpEncryptionKey();
  const iv = randomBytes(IV_BYTE_LENGTH);
  const cipher = createCipheriv(AES_ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_BYTE_LENGTH,
  });

  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    iv.toString("base64"),
    authTag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(":");
}

/**
 * Decrypts a secret produced by `encryptSecret()`.
 * Fails closed on malformed envelopes, wrong key, or tampered IV/tag/ciphertext.
 */
export function decryptSecret(envelope: string): string {
  if (typeof envelope !== "string") {
    throw new Error("Encrypted secret envelope must be a string.");
  }

  const parts = envelope.split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted secret envelope.");
  }

  const [ivB64, tagB64, ctB64] = parts;
  if (
    !ivB64 ||
    !tagB64 ||
    !ctB64 ||
    !BASE64_REGEX.test(ivB64) ||
    !BASE64_REGEX.test(tagB64) ||
    !BASE64_REGEX.test(ctB64)
  ) {
    throw new Error("Malformed base64 segment in encrypted secret envelope.");
  }

  const key = getTotpEncryptionKey();
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(ctB64, "base64");

  if (iv.length !== IV_BYTE_LENGTH) {
    throw new Error("Invalid IV length in encrypted secret envelope.");
  }
  if (authTag.length !== AUTH_TAG_BYTE_LENGTH) {
    throw new Error("Invalid auth tag length in encrypted secret envelope.");
  }
  if (ciphertext.length === 0) {
    throw new Error("Empty ciphertext in encrypted secret envelope.");
  }

  const decipher = createDecipheriv(AES_ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_BYTE_LENGTH,
  });
  decipher.setAuthTag(authTag);

  const plaintext = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return plaintext.toString("utf8");
}

/**
 * Computes a keyed HMAC-SHA256 hex digest of an IP address so raw IPs are never stored.
 */
export function hashIp(ip: string): string {
  const normalized = (ip || "unknown").trim().toLowerCase();
  const salt = getIpHashSalt();
  return createHmac("sha256", salt).update(normalized, "utf8").digest("hex");
}

/**
 * Computes a lowercase hex SHA-256 digest of the input string.
 */
export function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}
