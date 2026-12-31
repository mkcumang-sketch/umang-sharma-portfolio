"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const NAV_LINKS = [
  { label: "HOME", href: "/" },
  { label: "ABOUT", href: "/about" },
  { label: "WORK", href: "/work" },
  { label: "AUTOMATIONS", href: "/automations" },
  { label: "CAPABILITIES", href: "/capabilities" },
  { label: "EXPERIENCE", href: "/experience" },
] as const;

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname() ?? "/";
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={prefersReduced ? false : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`sticky top-0 z-70 border-b transition-colors duration-200 ${
        scrolled || open
          ? "border-[var(--border)] bg-[var(--bg)]"
          : "border-[var(--border-faint)] bg-[var(--bg)]"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-360 items-center justify-between gap-2 px-4 sm:px-6 md:px-10 lg:px-12">
        <Link
          href="/"
          data-cursor="link"
          className="flex min-w-0 items-center gap-2.5 text-[var(--fg)] transition-opacity duration-150 hover:opacity-80 sm:gap-3"
        >
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-[1px] bg-[var(--fg)]"
          />
          <span className="font-display truncate text-sm font-semibold uppercase tracking-[-0.03em] sm:text-base lg:text-lg">
            UMANG SHARMA
          </span>
          <span className="hidden shrink-0 border-l border-[var(--border)] pl-3 font-mono-label text-[11px] text-[var(--muted)] xl:inline">
            SYS.CMD
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-5 lg:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = isRouteActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                data-cursor="link"
                aria-current={active ? "page" : undefined}
                className={`relative py-1 font-display text-xs font-medium uppercase tracking-[0.04em] transition-colors duration-150 ${
                  active ? "text-[var(--fg)]" : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-px bg-[var(--fg)]"
                  />
                )}
              </Link>
            );
          })}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/contact"
              data-cursor="link"
              aria-current={pathname === "/contact" ? "page" : undefined}
              className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-4 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)] transition-colors duration-150 hover:bg-transparent hover:text-[var(--fg)]"
            >
              START PROJECT
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </nav>

        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xs border border-[var(--border)] bg-[var(--tint-base)] text-[var(--fg)] transition-colors duration-150 hover:border-[var(--border-strong)]"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile navigation"
            initial={
              prefersReduced ? { opacity: 1 } : { opacity: 0, y: -8 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[var(--border)] bg-[var(--bg)] px-4 py-5 sm:px-6 md:px-10 lg:hidden"
          >
            <div className="divide-y divide-[var(--border-faint)]">
              {NAV_LINKS.map((link, idx) => {
                const active = isRouteActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] items-center justify-between py-2.5 font-display text-sm font-medium uppercase tracking-[0.02em] ${
                      active ? "text-[var(--fg)]" : "text-[var(--muted)]"
                    }`}
                  >
                    <span>{link.label}</span>
                    <span className="font-mono-label text-[11px] text-[var(--fg-subtle)]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </Link>
                );
              })}
            </div>
            <Link
              href="/contact"
              onClick={() => setOpen(false)}
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-4 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)]"
            >
              START PROJECT
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
