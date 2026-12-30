"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, ShieldCheck } from "lucide-react";

export default function AdminMfaSetupPage() {
  const router = useRouter();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [manualSecret, setManualSecret] = useState<string>("");
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startEnrollment() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/mfa/enroll", { method: "POST" });
      const data = (await res.json().catch(() => null)) as {
        qrDataUrl?: string;
        manualSecret?: string;
        message?: string;
      } | null;

      if (!res.ok || !data?.qrDataUrl) {
        setError(data?.message ?? "Unable to initiate MFA enrollment.");
        return;
      }
      setQrDataUrl(data.qrDataUrl);
      setManualSecret(data.manualSecret ?? "");
    } catch {
      setError("Network error while starting MFA enrollment.");
    } finally {
      setLoading(false);
    }
  }

  async function confirmEnrollment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), mode: "totp" }),
      });
      const data = (await res.json().catch(() => null)) as {
        recoveryCodes?: string[];
        message?: string;
      } | null;

      if (!res.ok) {
        setError(data?.message ?? "Invalid 6-digit verification code.");
        return;
      }

      if (Array.isArray(data?.recoveryCodes)) {
        setRecoveryCodes(data.recoveryCodes);
      } else {
        router.push("/admin");
      }
    } catch {
      setError("Network error while verifying TOTP.");
    } finally {
      setLoading(false);
    }
  }

  async function copySecret() {
    if (!manualSecret) return;
    await navigator.clipboard.writeText(manualSecret);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050505] px-5 py-12">
      <div className="w-full max-w-lg border border-[rgba(255,255,255,0.18)] bg-[#0E0E0E] p-8 sm:p-10">
        <div className="mb-8 flex items-center justify-between border-b border-[rgba(255,255,255,0.14)] pb-5">
          <div>
            <p className="font-mono-label text-[10px] uppercase tracking-[0.22em] text-[#8A8A8A]">
              ■ MANDATORY MFA
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold uppercase text-[#F5F5F5]">
              TOTP ENROLLMENT
            </h1>
          </div>
          <ShieldCheck className="h-5 w-5 text-[#F5F5F5]" aria-hidden="true" />
        </div>

        {recoveryCodes ? (
          <div className="space-y-6">
            <div className="border border-[#FFFFFF] bg-[#050505] p-4 font-mono-label text-[11px] uppercase tracking-[0.1em] text-[#F5F5F5]">
              SAVE THESE 10 RECOVERY CODES NOW. THEY WILL NOT BE SHOWN AGAIN.
            </div>
            <ul className="grid grid-cols-2 gap-2 border border-[rgba(255,255,255,0.14)] bg-[#050505] p-4 font-mono-label text-xs tracking-[0.12em] text-[#F5F5F5]">
              {recoveryCodes.map((rc) => (
                <li key={rc} className="border border-[rgba(255,255,255,0.12)] px-3 py-2 text-center">
                  {rc}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => router.push("/admin")}
              className="w-full cursor-pointer bg-[#FFFFFF] px-6 py-3.5 font-mono-label text-xs font-medium uppercase tracking-[0.18em] text-[#050505] hover:bg-[#E5E5E5]"
            >
              I HAVE STORED THEM — ENTER CONSOLE
            </button>
          </div>
        ) : !qrDataUrl ? (
          <div className="space-y-6">
            <p className="text-sm leading-relaxed text-[#8A8A8A]">
              Generate a fresh RFC 6238 authenticator key locally on the server.
              Secrets are encrypted at rest with AES-256-GCM and never sent to external QR APIs.
            </p>
            {error && (
              <div
                role="alert"
                className="border border-[#FFFFFF] bg-[#050505] px-4 py-3 font-mono-label text-[11px] uppercase text-[#F5F5F5]"
              >
                {error}
              </div>
            )}
            <button
              type="button"
              onClick={startEnrollment}
              disabled={loading}
              className="w-full cursor-pointer bg-[#FFFFFF] px-6 py-3.5 font-mono-label text-xs font-medium uppercase tracking-[0.18em] text-[#050505] hover:bg-[#E5E5E5] disabled:opacity-60"
            >
              {loading ? "GENERATING..." : "GENERATE TOTP SECRET"}
            </button>
          </div>
        ) : (
          <form onSubmit={confirmEnrollment} className="space-y-6">
            <div className="flex flex-col items-center gap-4 border border-[rgba(255,255,255,0.14)] bg-[#FFFFFF] p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt="TOTP authenticator QR code"
                width={220}
                height={220}
                className="block"
              />
            </div>

            {manualSecret && (
              <div className="border border-[rgba(255,255,255,0.14)] bg-[#050505] p-3">
                <p className="font-mono-label mb-1 text-[9px] uppercase tracking-[0.18em] text-[#8A8A8A]">
                  MANUAL KEY
                </p>
                <div className="flex items-center justify-between gap-3">
                  <code className="break-all font-mono-label text-xs tracking-[0.1em] text-[#F5F5F5]">
                    {manualSecret}
                  </code>
                  <button
                    type="button"
                    onClick={copySecret}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 border border-[rgba(255,255,255,0.2)] px-2.5 py-1.5 font-mono-label text-[10px] uppercase text-[#F5F5F5] hover:bg-[#FFFFFF] hover:text-[#050505]"
                  >
                    <Copy className="h-3 w-3" />
                    {copied ? "COPIED" : "COPY"}
                  </button>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="totp-setup-code"
                className="font-mono-label mb-2 block text-[10px] uppercase tracking-[0.2em] text-[#8A8A8A]"
              >
                ENTER 6-DIGIT CODE TO CONFIRM
              </label>
              <input
                id="totp-setup-code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-4 py-3 text-center font-mono-label text-lg tracking-[0.35em] text-[#F5F5F5] outline-none focus:border-[#FFFFFF]"
              />
            </div>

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
              disabled={loading || code.length !== 6}
              className="w-full cursor-pointer bg-[#FFFFFF] px-6 py-3.5 font-mono-label text-xs font-medium uppercase tracking-[0.18em] text-[#050505] hover:bg-[#E5E5E5] disabled:opacity-60"
            >
              {loading ? "CONFIRMING..." : "ENABLE MFA & GENERATE RECOVERY CODES"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
