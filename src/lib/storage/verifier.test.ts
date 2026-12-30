import { describe, expect, it } from "vitest";
import {
  LocalStorageAdapter,
  MAX_IMAGE_BYTES,
  verifyAndSanitizeImage,
} from "./index";

// Minimal valid 1x1 transparent PNG (67 bytes)
const MINIMAL_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("verifyAndSanitizeImage", () => {
  it("rejects empty buffers", async () => {
    await expect(verifyAndSanitizeImage(Buffer.alloc(0))).rejects.toThrow(
      /empty/i,
    );
  });

  it("rejects oversized buffers (>5 MB)", async () => {
    const oversized = Buffer.alloc(MAX_IMAGE_BYTES + 1, 0xff);
    await expect(verifyAndSanitizeImage(oversized)).rejects.toThrow(
      /maximum allowed size/i,
    );
  });

  it("rejects spoofed SVG bytes masquerading as .png", async () => {
    const svgPayload = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      "utf8",
    );
    await expect(verifyAndSanitizeImage(svgPayload)).rejects.toThrow();
  });

  it("rejects spoofed HTML bytes masquerading as .png", async () => {
    const htmlPayload = Buffer.from(
      "<!DOCTYPE html><html><body><script>alert(1)</script></body></html>",
      "utf8",
    );
    await expect(verifyAndSanitizeImage(htmlPayload)).rejects.toThrow();
  });

  it("rejects PDF magic bytes", async () => {
    const pdfPayload = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n", "utf8");
    await expect(verifyAndSanitizeImage(pdfPayload)).rejects.toThrow();
  });

  it("passes a valid minimal PNG and returns sanitized WebP + SHA-256", async () => {
    const pngBuffer = Buffer.from(MINIMAL_PNG_BASE64, "base64");
    const result = await verifyAndSanitizeImage(pngBuffer);

    expect(result.mimeType).toBe("image/webp");
    expect(result.extension).toBe("webp");
    expect(result.sourceMimeType).toBe("image/png");
    expect(result.width).toBe(1);
    expect(result.height).toBe(1);
    expect(result.sizeBytes).toBe(result.buffer.length);
    expect(result.sizeBytes).toBeGreaterThan(0);
    // WebP magic bytes: RIFF....WEBP
    expect(result.buffer.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(result.buffer.subarray(8, 12).toString("ascii")).toBe("WEBP");
    expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
  });
});

describe("LocalStorageAdapter path traversal guards", () => {
  it("refuses to initialize inside public/", () => {
    expect(() => new LocalStorageAdapter("./public/uploads")).toThrow(
      /outside the public/i,
    );
  });

  it("rejects path traversal keys in getUrl", () => {
    const adapter = new LocalStorageAdapter("./.local-uploads-test");
    expect(() => adapter.getUrl("../etc/passwd")).toThrow();
    expect(() => adapter.getUrl("foo\\..\\bar.webp")).toThrow();
    expect(adapter.getUrl("safe-image_01.webp")).toBe(
      "/api/media/safe-image_01.webp",
    );
  });
});
