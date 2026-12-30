import { NextResponse } from "next/server";
import { authErrorToResponse, requireAdminSession } from "@/lib/auth-guards";

export async function GET() {
  try {
    await requireAdminSession();
    return NextResponse.json({ ok: true, mfaVerified: true }, { status: 200 });
  } catch (error) {
    return authErrorToResponse(error);
  }
}
