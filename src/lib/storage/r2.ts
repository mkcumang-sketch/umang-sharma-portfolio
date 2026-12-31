import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import type { StorageAdapter, StorageSaveResult } from "./types";

const SAFE_OBJECT_KEY_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;

function assertSafeObjectKey(rawKey: string): string {
  if (
    !rawKey ||
    rawKey.includes("\0") ||
    rawKey.includes("/") ||
    rawKey.includes("\\") ||
    rawKey.includes("..") ||
    !SAFE_OBJECT_KEY_PATTERN.test(rawKey)
  ) {
    throw new Error("Invalid object storage key.");
  }
  return rawKey;
}

function getSafePublicBaseUrl(raw: string | undefined): string | null {
  if (!raw?.trim()) return null;
  try {
    const candidate = raw.trim().startsWith("https://")
      ? raw.trim()
      : `https://${raw.trim()}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:") return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export interface R2StorageConfig {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicDomain?: string;
  /** Optional custom S3-compatible endpoint (e.g., Backblaze B2). */
  endpoint?: string;
}

function loadR2ConfigFromEnv(): R2StorageConfig {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() ?? "";
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() ?? "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() ?? "";
  const bucketName = process.env.R2_BUCKET_NAME?.trim() ?? "";

  const missing: string[] = [];
  if (!accountId) missing.push("R2_ACCOUNT_ID");
  if (!accessKeyId) missing.push("R2_ACCESS_KEY_ID");
  if (!secretAccessKey) missing.push("R2_SECRET_ACCESS_KEY");
  if (!bucketName) missing.push("R2_BUCKET_NAME");

  if (missing.length > 0) {
    throw new Error(
      `STORAGE_PROVIDER="r2" requires missing env vars: ${missing.join(", ")} (fail closed).`,
    );
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicDomain: process.env.R2_PUBLIC_DOMAIN,
    endpoint: process.env.R2_ENDPOINT?.trim() || undefined,
  };
}

/**
 * S3-compatible object storage adapter for Cloudflare R2 (or Backblaze B2 via R2_ENDPOINT).
 * Fails closed if required credentials or bucket configuration are missing.
 */
export class R2StorageAdapter implements StorageAdapter {
  public readonly provider = "r2";
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicBaseUrl: string | null;

  constructor(config?: R2StorageConfig) {
    const resolved = config ?? loadR2ConfigFromEnv();
    const endpoint =
      resolved.endpoint ??
      `https://${resolved.accountId}.r2.cloudflarestorage.com`;

    this.bucket = resolved.bucketName;
    this.publicBaseUrl = getSafePublicBaseUrl(resolved.publicDomain);
    this.client = new S3Client({
      region: "auto",
      endpoint,
      credentials: {
        accessKeyId: resolved.accessKeyId,
        secretAccessKey: resolved.secretAccessKey,
      },
    });
  }

  async save(
    storageKey: string,
    data: Buffer,
    mimeType: string,
  ): Promise<StorageSaveResult> {
    const safeKey = assertSafeObjectKey(storageKey);

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
        Body: data,
        ContentType: mimeType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );

    return {
      storageKey: safeKey,
      provider: this.provider,
      url: this.getUrl(safeKey),
    };
  }

  async read(storageKey: string): Promise<Buffer | null> {
    const safeKey = assertSafeObjectKey(storageKey);

    try {
      const response = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: safeKey,
        }),
      );
      if (!response.Body) return null;
      const bytes = await response.Body.transformToByteArray();
      return Buffer.from(bytes);
    } catch (err: unknown) {
      const status = (err as { $metadata?: { httpStatusCode?: number } })
        ?.$metadata?.httpStatusCode;
      const name = err instanceof Error ? err.name : "";
      if (status === 404 || name === "NoSuchKey" || name === "NotFound") {
        return null;
      }
      throw err;
    }
  }

  async delete(storageKey: string): Promise<void> {
    const safeKey = assertSafeObjectKey(storageKey);

    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
      }),
    );
  }

  getUrl(storageKey: string): string {
    const safeKey = assertSafeObjectKey(storageKey);
    if (this.publicBaseUrl) {
      return `${this.publicBaseUrl}/${encodeURIComponent(safeKey)}`;
    }
    return `/api/media/${encodeURIComponent(safeKey)}`;
  }
}
