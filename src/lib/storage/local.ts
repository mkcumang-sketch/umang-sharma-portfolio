import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StorageAdapter, StorageSaveResult } from "./types";

const SAFE_KEY_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;

/**
 * Validates and resolves a storage key to a path strictly inside baseDir,
 * preventing path traversal (`../`), null bytes, and directory escapes.
 */
function resolveSafeFilePath(baseDir: string, rawKey: string): {
  safeKey: string;
  fullPath: string;
} {
  if (!rawKey || rawKey.includes("\0")) {
    throw new Error("Invalid storage key.");
  }

  // Strip any directory components explicitly as defense-in-depth.
  const baseName = path.basename(rawKey);
  if (
    baseName !== rawKey ||
    baseName === "." ||
    baseName === ".." ||
    !SAFE_KEY_PATTERN.test(baseName)
  ) {
    throw new Error("Invalid storage key format.");
  }

  const resolvedBase = path.resolve(baseDir);
  const fullPath = path.resolve(resolvedBase, baseName);

  // Confirm resolved path remains strictly inside resolvedBase.
  const relative = path.relative(resolvedBase, fullPath);
  if (
    !relative ||
    relative.startsWith("..") ||
    path.isAbsolute(relative)
  ) {
    throw new Error("Storage key escapes upload directory.");
  }

  return { safeKey: baseName, fullPath };
}

function assertOutsidePublicDir(uploadDir: string): string {
  const resolvedUpload = path.resolve(uploadDir);
  const publicDir = path.resolve(process.cwd(), "public");
  const relToPublic = path.relative(publicDir, resolvedUpload);
  const isInsidePublic =
    relToPublic === "" ||
    (!relToPublic.startsWith("..") && !path.isAbsolute(relToPublic));

  if (isInsidePublic) {
    throw new Error(
      "LOCAL_UPLOAD_DIR must be outside the public/ directory.",
    );
  }
  return resolvedUpload;
}

export class LocalStorageAdapter implements StorageAdapter {
  public readonly provider = "local";
  private readonly baseDir: string;

  constructor(uploadDir?: string) {
    const targetDir =
      uploadDir ?? process.env.LOCAL_UPLOAD_DIR ?? "./.local-uploads";
    this.baseDir = assertOutsidePublicDir(targetDir);
  }

  async save(
    storageKey: string,
    data: Buffer,
    _mimeType: string,
  ): Promise<StorageSaveResult> {
    void _mimeType;
    const { safeKey, fullPath } = resolveSafeFilePath(this.baseDir, storageKey);
    await mkdir(this.baseDir, { recursive: true, mode: 0o750 });
    await writeFile(fullPath, data, { flag: "wx", mode: 0o640 });

    return {
      storageKey: safeKey,
      provider: this.provider,
      url: this.getUrl(safeKey),
    };
  }

  async delete(storageKey: string): Promise<void> {
    const { fullPath } = resolveSafeFilePath(this.baseDir, storageKey);
    try {
      await unlink(fullPath);
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
        return;
      }
      throw err;
    }
  }

  async read(storageKey: string): Promise<Buffer | null> {
    const { fullPath } = resolveSafeFilePath(this.baseDir, storageKey);
    try {
      return await readFile(fullPath);
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
        return null;
      }
      throw err;
    }
  }

  getUrl(storageKey: string): string {
    const { safeKey } = resolveSafeFilePath(this.baseDir, storageKey);
    return `/api/media/${encodeURIComponent(safeKey)}`;
  }
}
