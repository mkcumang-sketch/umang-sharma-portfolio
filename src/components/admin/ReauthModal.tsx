"use client";

import { useState } from "react";
import { ShieldAlert, X } from "lucide-react";

interface ReauthModalProps {
  open: boolean;
  onClose: () => void;
  onVerified: () => void;
}

export function ReauthModal({ open, onClose, onVerified }: ReauthModalProps) {
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/reauth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, totpCode: totpCode.trim() }),
      });

      const data = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!res.ok) {
        setError(data?.message ?? "Step-up verification failed.");
        return;
      }

      setPassword("");
      setTotpCode("");
      onVerified();
    } catch {
      setError("Network error during reauthentication.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reauth-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-5"
    >
      <div className="w-full max-w-md border border-[#FFFFFF] bg-[#0E0E0E] p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between border-b border-[rgba(255,255,255,0.14)] pb-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-1 h-5 w-5 shrink-0 text-[#FFFFFF]" />
            <div>
              <p className="font-mono-label text-[10px] uppercase tracking-[0.2em] text-[#8A8A8A]">
                STEP-UP REQUIRED
              </p>
              <h2
                id="reauth-modal-title"
                className="font-display text-2xl font-bold uppercase text-[#F5F5F5]"
              >
                REAUTHENTICATE
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reauthentication modal"
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[rgba(255,255,255,0.2)] text-[#F5F5F5] hover:bg-[#FFFFFF] hover:text-[#050505]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-5 text-xs leading-relaxed text-[#8A8A8A]">
          This high-impact action requires fresh password + TOTP confirmation
          (valid for 10 minutes).
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reauth-password"
              className="font-mono-label mb-1.5 block text-[10px] uppercase tracking-[0.18em] text-[#8A8A8A]"
            >
              CURRENT PASSWORD
            </label>
            <input
              id="reauth-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2.5 text-sm text-[#F5F5F5] outline-none focus:border-[#FFFFFF]"
            />
          </div>

          <div>
            <label
              htmlFor="reauth-totp"
              className="font-mono-label mb-1.5 block text-[10px] uppercase tracking-[0.18em] text-[#8A8A8A]"
            >
              6-DIGIT TOTP CODE
            </label>
            <input
              id="reauth-totp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
              className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-3 py-2.5 text-center font-mono-label text-base tracking-[0.3em] text-[#F5F5F5] outline-none focus:border-[#FFFFFF]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="border border-[#FFFFFF] bg-[#050505] px-3 py-2 font-mono-label text-[10px] uppercase text-[#F5F5F5]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || totpCode.length !== 6}
            className="w-full cursor-pointer bg-[#FFFFFF] px-5 py-3 font-mono-label text-[11px] font-medium uppercase tracking-[0.18em] text-[#050505] hover:bg-[#E5E5E5] disabled:opacity-60"
          >
            {loading ? "VERIFYING..." : "CONFIRM IDENTITY"}
          </button>
        </form>
      </div>
    </div>
  );
}
