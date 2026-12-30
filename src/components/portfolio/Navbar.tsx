"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";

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
      className={`sticky top-0 z-[70] border-b transition-colors duration-200 ${
        scrolled || open
          ? "border-white/[0.12] bg-[#050505]"
          : "border-white/[0.08] bg-[#050505]"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <Link
          href="/"
          data-cursor="link"
          className="flex items-center gap-3 text-[#FFFFFF] transition-opacity duration-150 hover:opacity-80"
        >
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-[1px] bg-[#FFFFFF]"
          />
          <span className="font-display text-base font-semibold uppercase tracking-[-0.03em] sm:text-lg">
            UMANG SHARMA
          </span>
          <span className="hidden border-l border-white/[0.12] pl-3 font-mono-label text-[11px] text-[#F5F0E6]/60 xl:inline">
            SYS.CMD
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 lg:flex"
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
                  active ? "text-[#FFFFFF]" : "text-[#F5F0E6]/65 hover:text-[#FFFFFF]"
                }`}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[2px] h-px bg-[#FFFFFF]"
                  />
                )}
              </Link>
            );
          })}
          <Link
            href="/contact"
            data-cursor="link"
            aria-current={pathname === "/contact" ? "page" : undefined}
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-2 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[#050505] transition-colors duration-150 hover:bg-transparent hover:text-[#FFFFFF]"
          >
            START PROJECT
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={open}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border border-white/[0.12] bg-white/[0.04] text-[#FFFFFF] transition-colors duration-150 hover:border-white/[0.24] lg:hidden"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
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
            className="border-t border-white/[0.12] bg-[#050505] px-4 py-5 sm:px-6 lg:hidden"
          >
            <div className="divide-y divide-white/[0.08]">
              {NAV_LINKS.map((link, idx) => {
                const active = isRouteActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center justify-between py-3 font-display text-sm font-medium uppercase tracking-[0.02em] ${
                      active ? "text-[#FFFFFF]" : "text-[#F5F0E6]/65"
                    }`}
                  >
                    <span>{link.label}</span>
                    <span className="font-mono-label text-[11px] text-[#F5F0E6]/55">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </Link>
                );
              })}
            </div>
            <Link
              href="/contact"
              onClick={() => setOpen(false)}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[#050505]"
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
