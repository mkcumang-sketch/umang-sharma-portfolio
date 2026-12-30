import { afterEach, describe, expect, it } from "vitest";
import { getStorageAdapter, R2StorageAdapter } from "./index";

describe("R2StorageAdapter", () => {
  const savedEnv = {
    STORAGE_PROVIDER: process.env.STORAGE_PROVIDER,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
    R2_PUBLIC_DOMAIN: process.env.R2_PUBLIC_DOMAIN,
  };

  afterEach(() => {
    Object.entries(savedEnv).forEach(([k, v]) => {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    });
  });

  it("fails closed when STORAGE_PROVIDER='r2' and env vars are missing", () => {
    process.env.STORAGE_PROVIDER = "r2";
    delete process.env.R2_ACCOUNT_ID;
    delete process.env.R2_ACCESS_KEY_ID;
    delete process.env.R2_SECRET_ACCESS_KEY;
    delete process.env.R2_BUCKET_NAME;

    expect(() => getStorageAdapter()).toThrow(/missing env vars/i);
  });

  it("rejects traversal keys in getUrl", () => {
    const adapter = new R2StorageAdapter({
      accountId: "test-account",
      accessKeyId: "test-key",
      secretAccessKey: "test-secret",
      bucketName: "test-bucket",
      publicDomain: "https://media.example.com",
    });

    expect(() => adapter.getUrl("../secret.webp")).toThrow(/Invalid object/i);
    expect(adapter.getUrl("asset-123.webp")).toBe(
      "https://media.example.com/asset-123.webp",
    );
  });
});
