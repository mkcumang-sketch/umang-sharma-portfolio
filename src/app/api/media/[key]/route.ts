import { NextResponse } from "next/server";
import { getStorageAdapter } from "@/lib/storage";

const STRICT_MEDIA_KEY_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;

function isValidMediaKey(rawKey: string): boolean {
  if (!rawKey || rawKey.includes("\0")) return false;
  if (rawKey.includes("/") || rawKey.includes("\\") || rawKey.includes("..")) {
    return false;
  }
  return STRICT_MEDIA_KEY_REGEX.test(rawKey);
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string }> },
) {
  const { key } = await context.params;
  if (!isValidMediaKey(key)) {
    return NextResponse.json(
      { error: "INVALID_KEY", message: "Invalid media key." },
      { status: 400 },
    );
  }

  let data: Buffer | null;
  try {
    const adapter = getStorageAdapter();
    data = await adapter.read(key);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (/missing env vars|Unsupported STORAGE_PROVIDER/i.test(msg)) {
      return NextResponse.json(
        { error: "STORAGE_UNAVAILABLE", message: "Object storage is not configured." },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "INVALID_KEY", message: "Invalid media key." },
      { status: 400 },
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: "Media asset not found." },
      { status: 404 },
    );
  }

  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
