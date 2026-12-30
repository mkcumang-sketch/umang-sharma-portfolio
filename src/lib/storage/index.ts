import { LocalStorageAdapter } from "./local";
import { R2StorageAdapter } from "./r2";
import type { StorageAdapter } from "./types";

export type {
  AllowedImageMime,
  StorageAdapter,
  StorageSaveResult,
  VerifiedImage,
} from "./types";
export {
  MAX_IMAGE_BYTES,
  MAX_IMAGE_DIMENSION,
  verifyAndSanitizeImage,
} from "./verifier";
export { LocalStorageAdapter } from "./local";
export { R2StorageAdapter } from "./r2";

export function getStorageAdapter(): StorageAdapter {
  const provider = (process.env.STORAGE_PROVIDER ?? "local")
    .trim()
    .toLowerCase();

  switch (provider) {
    case "local":
      return new LocalStorageAdapter();
    case "r2":
      return new R2StorageAdapter();
    default:
      throw new Error(
        `Unsupported STORAGE_PROVIDER: "${provider}". Allowed: "local", "r2".`,
      );
  }
}
