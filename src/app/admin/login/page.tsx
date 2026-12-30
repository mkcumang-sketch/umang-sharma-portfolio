"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!response.ok) {
        // Generic error message prevents account enumeration.
        setError("Invalid credentials or access temporarily restricted.");
        return;
      }

      router.push("/admin");
    } catch {
      setError("Authentication service unavailable. Please try again.");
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
              ■ RESTRICTED CONSOLE
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold uppercase text-[#F5F5F5]">
              ADMIN SIGN IN
            </h1>
          </div>
          <Lock className="h-5 w-5 text-[#8A8A8A]" aria-hidden="true" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label
              htmlFor="admin-email"
              className="font-mono-label mb-2 block text-[10px] uppercase tracking-[0.2em] text-[#8A8A8A]"
            >
              EMAIL
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-4 py-3 text-sm text-[#F5F5F5] outline-none focus:border-[#FFFFFF]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="font-mono-label mb-2 block text-[10px] uppercase tracking-[0.2em] text-[#8A8A8A]"
            >
              PASSWORD
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[rgba(255,255,255,0.14)] bg-[#050505] px-4 py-3 text-sm text-[#F5F5F5] outline-none focus:border-[#FFFFFF]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="border border-[#FFFFFF] bg-[#050505] px-4 py-3 font-mono-label text-[11px] uppercase tracking-[0.1em] text-[#F5F5F5]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-[#FFFFFF] px-6 py-3.5 font-mono-label text-xs font-medium uppercase tracking-[0.18em] text-[#050505] transition-colors hover:bg-[#E5E5E5] disabled:opacity-60"
          >
            {loading ? "VERIFYING..." : "SIGN IN"}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <p className="mt-6 font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#8A8A8A]">
          SINGLE-ADMIN ZERO-TRUST ACCESS. SELF-REGISTRATION DISABLED.
        </p>
      </div>
    </main>
  );
}
