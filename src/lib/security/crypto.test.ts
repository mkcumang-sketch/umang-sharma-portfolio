import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, hashIp, sha256Hex } from "./crypto";

const VALID_KEY = randomBytes(32).toString("base64");
const VALID_SALT = "test-ip-hash-salt-minimum-16-chars";

describe("crypto utilities", () => {
  const originalKey = process.env.TOTP_ENCRYPTION_KEY;
  const originalSalt = process.env.IP_HASH_SALT;

  beforeEach(() => {
    process.env.TOTP_ENCRYPTION_KEY = VALID_KEY;
    process.env.IP_HASH_SALT = VALID_SALT;
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.TOTP_ENCRYPTION_KEY;
    else process.env.TOTP_ENCRYPTION_KEY = originalKey;

    if (originalSalt === undefined) delete process.env.IP_HASH_SALT;
    else process.env.IP_HASH_SALT = originalSalt;
  });

  it("round-trips AES-256-GCM encryption and uses random IVs", () => {
    const plaintext = "JBSWY3DPEHPK3PXP";
    const env1 = encryptSecret(plaintext);
    const env2 = encryptSecret(plaintext);

    expect(env1).not.toBe(env2);
    expect(env1.split(":")).toHaveLength(3);
    expect(decryptSecret(env1)).toBe(plaintext);
    expect(decryptSecret(env2)).toBe(plaintext);
  });

  it("throws when ciphertext is tampered", () => {
    const envelope = encryptSecret("SUPERSECRETBASE32");
    const [iv, tag, ct] = envelope.split(":");
    const tamperedCt = Buffer.from(ct!, "base64");
    tamperedCt[0] = tamperedCt[0]! ^ 0xff;
    const tampered = `${iv}:${tag}:${tamperedCt.toString("base64")}`;

    expect(() => decryptSecret(tampered)).toThrow();
  });

  it("throws when authentication tag is tampered", () => {
    const envelope = encryptSecret("SUPERSECRETBASE32");
    const [iv, tag, ct] = envelope.split(":");
    const tamperedTag = Buffer.from(tag!, "base64");
    tamperedTag[0] = tamperedTag[0]! ^ 0x01;
    const tampered = `${iv}:${tamperedTag.toString("base64")}:${ct}`;

    expect(() => decryptSecret(tampered)).toThrow();
  });

  it("fails closed when TOTP_ENCRYPTION_KEY is missing or wrong length", () => {
    delete process.env.TOTP_ENCRYPTION_KEY;
    expect(() => encryptSecret("secret")).toThrow(/missing/i);

    process.env.TOTP_ENCRYPTION_KEY = randomBytes(16).toString("base64");
    expect(() => encryptSecret("secret")).toThrow(/32 bytes/i);
  });

  it("hashes IP with HMAC-SHA256 and never returns the raw IP", () => {
    const rawIp = "203.0.113.42";
    const digest = hashIp(rawIp);

    expect(digest).toMatch(/^[a-f0-9]{64}$/);
    expect(digest).not.toContain(rawIp);
    expect(hashIp("  203.0.113.42 ")).toBe(digest);
  });

  it("computes deterministic lowercase SHA-256 hex", () => {
    expect(sha256Hex("hello")).toBe(
      "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824",
    );
  });
});
