import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { handleAdminApiError, safeRequestMeta } from "@/lib/admin-api";
import { requireAdminSession, verifyCsrfOrigin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { revalidatePortfolio } from "@/lib/revalidate-portfolio";
import { logAuditEvent } from "@/lib/security/audit";
import {
  getStorageAdapter,
  MAX_IMAGE_BYTES,
  verifyAndSanitizeImage,
} from "@/lib/storage";

export async function GET() {
  try {
    await requireAdminSession();
    const assets = await prisma.mediaAsset.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        storageKey: true,
        storageProvider: true,
        mimeType: true,
        sizeBytes: true,
        width: true,
        height: true,
        altText: true,
        sha256: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        assets: assets.map((asset) => ({
          ...asset,
          url: `/api/media/${encodeURIComponent(asset.storageKey)}`,
        })),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { error: "CSRF_REJECTED", message: "Invalid request origin." },
      { status: 403 },
    );
  }

  try {
    const ctx = await requireAdminSession();

    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
      const declared = Number(contentLengthHeader);
      // Allow small multipart boundary overhead (128 KiB) above 5 MiB image cap.
      if (Number.isFinite(declared) && declared > MAX_IMAGE_BYTES + 128 * 1024) {
        return NextResponse.json(
          { error: "PAYLOAD_TOO_LARGE", message: "File exceeds maximum 5 MiB size limit." },
          { status: 413 },
        );
      }
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "INVALID_MULTIPART", message: "Expected multipart/form-data upload." },
        { status: 400 },
      );
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "FILE_REQUIRED", message: "Image file field 'file' is required." },
        { status: 400 },
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "EMPTY_FILE", message: "Uploaded file is empty." },
        { status: 400 },
      );
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "PAYLOAD_TOO_LARGE", message: "File exceeds maximum 5 MiB size limit." },
        { status: 413 },
      );
    }

    const rawAlt = formData.get("altText");
    const altText =
      typeof rawAlt === "string" ? rawAlt.trim().slice(0, 200) : "";

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    if (rawBuffer.length > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "PAYLOAD_TOO_LARGE", message: "File exceeds maximum 5 MiB size limit." },
        { status: 413 },
      );
    }

    let verified;
    try {
      verified = await verifyAndSanitizeImage(rawBuffer);
    } catch (verifyError) {
      const msg =
        verifyError instanceof Error
          ? verifyError.message
          : "Unsupported or invalid image.";
      const isOversized = /maximum allowed size/i.test(msg);
      return NextResponse.json(
        {
          error: isOversized ? "PAYLOAD_TOO_LARGE" : "UNSUPPORTED_MEDIA_TYPE",
          message: msg,
        },
        { status: isOversized ? 413 : 415 },
      );
    }

    const storageKey = `${randomUUID()}.${verified.extension}`;
    const adapter = getStorageAdapter();
    const saved = await adapter.save(
      storageKey,
      verified.buffer,
      verified.mimeType,
    );

    const { ipHash, userAgent } = safeRequestMeta(request);

    let asset;
    try {
      asset = await prisma.$transaction(async (tx) => {
        const created = await tx.mediaAsset.create({
          data: {
            storageKey: saved.storageKey,
            storageProvider: saved.provider,
            mimeType: verified.mimeType,
            sizeBytes: verified.sizeBytes,
            width: verified.width,
            height: verified.height,
            altText,
            sha256: verified.sha256,
            uploadedBy: ctx.user.id,
          },
        });

        await logAuditEvent(tx, {
          actorId: ctx.user.id,
          actorEmail: ctx.user.email,
          action: "media.uploaded",
          resourceType: "MediaAsset",
          resourceId: created.id,
          riskLevel: "MEDIUM",
          ipHash,
          userAgent,
          metadata: {
            storageKey: created.storageKey,
            sizeBytes: created.sizeBytes,
            sha256: created.sha256,
          },
        });

        return created;
      });
    } catch (dbError) {
      // Clean up orphaned file if DB transaction/audit fails closed.
      await adapter.delete(saved.storageKey).catch(() => undefined);
      throw dbError;
    }

    revalidatePortfolio();
    return NextResponse.json(
      { asset: { ...asset, url: saved.url } },
      { status: 201 },
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}
