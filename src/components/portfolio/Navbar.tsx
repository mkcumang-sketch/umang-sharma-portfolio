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
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={prefersReduced ? false : { opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`sticky top-0 z-[70] transition-colors duration-300 ${
        scrolled || open
          ? "border-b border-white/12 bg-[#030306]/85 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-6 lg:px-12">
        <Link
          href="/"
          data-cursor="link"
          className="font-display text-xl font-bold uppercase tracking-[0.04em] text-[#F5F5F5] hover:text-white"
        >
          UMANG SHARMA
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
                className={`editorial-index text-[10px] transition-colors ${
                  active
                    ? "border-b border-[#E11D48] pb-0.5 text-white"
                    : "text-[#F5F0E6]/70 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/contact"
            data-cursor="link"
            aria-current={pathname === "/contact" ? "page" : undefined}
            className="inline-flex items-center gap-1.5 border border-[#E11D48] bg-[#C41E3A] px-4 py-2 editorial-index text-[10px] font-medium text-white transition-colors hover:border-white hover:bg-white hover:text-[#030306]"
          >
            START A PROJECT
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={open}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-white/15 bg-black/40 text-[#F5F5F5] transition-colors hover:border-white lg:hidden"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Smooth animated mobile hamburger drawer */}
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile navigation"
            initial={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 0, y: -12, scaleY: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scaleY: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: -10, scaleY: 0.96 }
            }
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            className="origin-top border-t border-white/12 bg-[#050508]/95 px-5 py-6 backdrop-blur-xl sm:px-6 lg:hidden"
          >
            <div className="flex flex-col space-y-4">
              {NAV_LINKS.map((link, idx) => {
                const active = isRouteActive(pathname, link.href);
                return (
                  <motion.div
                    key={link.href}
                    initial={prefersReduced ? false : { opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: prefersReduced ? 0 : idx * 0.04,
                      ease: "easeOut",
                    }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`block py-1 editorial-index text-xs tracking-[0.16em] ${
                        active ? "text-white" : "text-[#F5F0E6]/70"
                      }`}
                    >
                      {active ? "■ " : ""}
                      {link.label}
                    </Link>
                  </motion.div>
                );
              })}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: prefersReduced ? 0 : 0.26 }}
              >
                <Link
                  href="/contact"
                  onClick={() => setOpen(false)}
                  className="btn-wipe btn-wipe-white mt-2 inline-flex w-full items-center justify-center gap-2 px-5 py-3.5 editorial-index text-xs font-medium"
                >
                  START A PROJECT
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </motion.div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
