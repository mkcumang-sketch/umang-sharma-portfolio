import type { Metadata } from "next";
import { headers } from "next/headers";

export const metadata: Metadata = {
  title: "Console — Restricted Access",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

// Admin console must always render dynamically under strict nonce CSP.
export const instant = false;

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Reading x-nonce forces per-request dynamic rendering so proxy.ts nonce CSP applies.
  const requestHeaders = await headers();
  void requestHeaders.get("x-nonce");

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-[var(--bg)] text-[var(--fg)]">
      {children}
    </div>
  );
}
