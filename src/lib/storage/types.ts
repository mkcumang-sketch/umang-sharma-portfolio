export type AllowedImageMime =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/avif";

export interface VerifiedImage {
  /** Re-encoded, metadata-stripped WebP bytes */
  buffer: Buffer;
  /** Output MIME type (always image/webp after sanitization) */
  mimeType: "image/webp";
  /** Output file extension without leading dot */
  extension: "webp";
  /** Detected source MIME type before re-encoding */
  sourceMimeType: AllowedImageMime;
  width: number;
  height: number;
  sizeBytes: number;
  /** Lowercase hex SHA-256 digest of the sanitized output buffer */
  sha256: string;
}

export interface StorageSaveResult {
  storageKey: string;
  provider: string;
  url: string;
}

export interface StorageAdapter {
  readonly provider: string;
  save(storageKey: string, data: Buffer, mimeType: string): Promise<StorageSaveResult>;
  read(storageKey: string): Promise<Buffer | null>;
  delete(storageKey: string): Promise<void>;
  getUrl(storageKey: string): string;
}
