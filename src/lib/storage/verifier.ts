import { createHash } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import sharp from "sharp";
import type { AllowedImageMime, VerifiedImage } from "./types";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MiB
export const MAX_IMAGE_DIMENSION = 8192;
const MAX_INPUT_PIXELS = 40_000_000; // Decompression bomb guard

const ALLOWED_IMAGE_MIMES = new Set<AllowedImageMime>([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const EXPLICITLY_BLOCKED_MIMES = new Set<string>([
  "image/svg+xml",
  "text/html",
  "application/xhtml+xml",
  "application/pdf",
  "application/zip",
  "application/javascript",
  "text/javascript",
]);

/**
 * Verifies raw uploaded bytes via magic-byte inspection and neutralizes
 * EXIF metadata / polyglot payloads by re-encoding strictly to WebP.
 */
export async function verifyAndSanitizeImage(
  rawBuffer: Buffer,
): Promise<VerifiedImage> {
  if (!Buffer.isBuffer(rawBuffer) || rawBuffer.length === 0) {
    throw new Error("Image buffer is empty.");
  }

  if (rawBuffer.length > MAX_IMAGE_BYTES) {
    throw new Error(
      `Image exceeds maximum allowed size of ${MAX_IMAGE_BYTES} bytes.`,
    );
  }

  // Defense-in-depth: reject obvious active text payloads (SVG/HTML/JS) early.
  const headText = rawBuffer
    .subarray(0, Math.min(rawBuffer.length, 512))
    .toString("utf8")
    .trimStart()
    .toLowerCase();
  if (
    headText.startsWith("<svg") ||
    headText.startsWith("<?xml") ||
    headText.startsWith("<!doctype html") ||
    headText.startsWith("<html") ||
    headText.startsWith("<script")
  ) {
    throw new Error("Active markup payloads (SVG/HTML/XML) are not allowed.");
  }

  const detected = await fileTypeFromBuffer(rawBuffer);
  if (!detected) {
    throw new Error("Unable to verify image file signature (magic bytes).");
  }

  if (EXPLICITLY_BLOCKED_MIMES.has(detected.mime)) {
    throw new Error(`Rejected disallowed file type: ${detected.mime}.`);
  }

  if (!ALLOWED_IMAGE_MIMES.has(detected.mime as AllowedImageMime)) {
    throw new Error(
      `Unsupported image MIME type: ${detected.mime}. Allowed: jpeg, png, webp, avif.`,
    );
  }

  const sourceMimeType = detected.mime as AllowedImageMime;

  const { data: sanitizedBuffer, info } = await sharp(rawBuffer, {
    failOn: "error",
    limitInputPixels: MAX_INPUT_PIXELS,
  })
    .rotate()
    .webp({ quality: 86 })
    .toBuffer({ resolveWithObject: true });

  if (
    !info.width ||
    !info.height ||
    info.width > MAX_IMAGE_DIMENSION ||
    info.height > MAX_IMAGE_DIMENSION
  ) {
    throw new Error("Image dimensions are invalid or exceed safety limits.");
  }

  const sha256 = createHash("sha256").update(sanitizedBuffer).digest("hex");

  return {
    buffer: sanitizedBuffer,
    mimeType: "image/webp",
    extension: "webp",
    sourceMimeType,
    width: info.width,
    height: info.height,
    sizeBytes: sanitizedBuffer.length,
    sha256,
  };
}
