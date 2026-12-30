"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield } from "lucide-react";

export default function AdminMfaVerifyPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"totp" | "recovery">("totp");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleVerify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), mode }),
      });
      const data = (await res.json().catch(() => null)) as {
        mustReenroll?: boolean;
        error?: string;
        message?: string;
      } | null;

      if (!res.ok) {
        if (data?.error === "MFA_NOT_ENROLLED") {
          router.push("/admin/mfa-setup");
          return;
        }
        setError(data?.message ?? "Verification failed.");
        return;
      }

      if (data?.mustReenroll) {
        router.push("/admin/login");
        return;
      }

      router.push("/admin");
    } catch {
      setError("Network error during MFA verification.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050505] px-5 py-12">
      <div className="w-full max-w-md border border-[rgba(255,255,255,0.18)] bg-[#0E0E0E] p-8 sm:p-10">
        <div className="mb-8 flex items-center justify-between border-b border-[rgba(255,255,255,0.14)] pb-5">
          <div>
            <p className="font-mono-label text-[10px] uppercase tracking-[0.22em] text-[#8A8A8A]">
              ■ SECOND FACTOR
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold uppercase text-[#F5F5F5]">
              MFA VERIFY
            </h1>
          </div>
          <Shield className="h-5 w-5 text-[#F5F5F5]" aria-hidden="true" />
        </div>

        <div className="mb-6 grid grid-cols-2 border border-[rgba(255,255,255,0.14)]">
          <button
            type="button"
            onClick={() => {
              setMode("totp");
              setCode("");
              setError(null);
            }}
            className={`cursor-pointer px-3 py-2.5 font-mono-label text-[10px] uppercase tracking-[0.16em] ${
              mode === "totp"
                ? "bg-[#FFFFFF] text-[#050505]"
                : "bg-[#050505] text-[#8A8A8A]"
            }`}
          >
            TOTP CODE
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("recovery");
              setCode("");
              setError(null);
            }}
            className={`cursor-pointer px-3 py-2.5 font-mono-label text-[10px] uppercase tracking-[0.16em] ${
              mode === "recovery"
                ? "bg-[#FFFFFF] text-[#050505]"
                : "bg-[#050505] text-[#8A8A8A]"
            }`}
          >
            RECOVERY CODE
          </button>
        </div>

        <form onSubmit={handleVerify} className="space-y-5">
          <div>
            <label
              htmlFor="mfa-code"
              className="font-mono-label mb-2 block text-[10px] uppercase tracking-[0.2em] text-[#8A8A8A]"
            >
              {mode === "totp" ? "6-DIGIT AUTHENTICATOR CODE" : "SINGLE-USE RECOVERY CODE"}
            </label>
            <input
              id="mfa-code"
              type="text"
              required
              autoComplete="one-time-code"
              placeholder={mode === "totp" ? "000000" : "XXXX-XXXX-XXXX"}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-4 py-3 text-center font-mono-label text-base tracking-[0.25em] text-[#F5F5F5] outline-none focus:border-[#FFFFFF]"
            />
          </div>

          {mode === "recovery" && (
            <p className="font-mono-label text-[10px] uppercase leading-relaxed tracking-[0.12em] text-[#8A8A8A]">
              Using a recovery code revokes all active sessions and requires fresh MFA enrollment.
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="border border-[#FFFFFF] bg-[#050505] px-4 py-3 font-mono-label text-[11px] uppercase text-[#F5F5F5]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer bg-[#FFFFFF] px-6 py-3.5 font-mono-label text-xs font-medium uppercase tracking-[0.18em] text-[#050505] hover:bg-[#E5E5E5] disabled:opacity-60"
          >
            {loading ? "VERIFYING..." : "VERIFY & ENTER CONSOLE"}
          </button>
        </form>

        <div className="mt-6 border-t border-[rgba(255,255,255,0.14)] pt-4 text-center">
          <Link
            href="/admin/mfa-setup"
            className="font-mono-label text-[10px] uppercase tracking-[0.16em] text-[#8A8A8A] hover:text-[#F5F5F5]"
          >
            FIRST-TIME SETUP? ENROLL TOTP
          </Link>
        </div>
      </div>
    </main>
  );
}
