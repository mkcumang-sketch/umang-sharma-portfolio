"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUp, ArrowUpRight, PhoneCall } from "lucide-react";
import type { PortfolioSettings } from "@/lib/portfolio-data";

const COPYRIGHT_YEAR = 2026;

const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Selected Work", href: "/work" },
  { label: "Capabilities", href: "/capabilities" },
  { label: "Experience", href: "/experience" },
  { label: "Automations", href: "/automations" },
  { label: "Contact", href: "/contact" },
] as const;

const CAPABILITY_ITEMS = [
  "AI Automation & Agents",
  "Full-Stack & Vibe Coding",
  "DevOps & Infrastructure",
  "Shopify & E-commerce",
  "Workflow Orchestration",
] as const;

const DEFAULT_SOCIALS = [
  { label: "GitHub", href: "https://github.com/mkcumang-sketch" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/umang-sharma-4a21a5350/",
  },
  { label: "Instagram", href: "https://www.instagram.com/truvofficial_/" },
] as const;

export function Footer({ settings }: { settings?: PortfolioSettings }) {
  const prefersReduced = useReducedMotion();

  const location = settings?.location ?? "Kanpur, Uttar Pradesh, India";
  const availabilityActive = settings?.availabilityActive ?? true;
  const socialLinks =
    settings?.socialLinks && settings.socialLinks.length > 0
      ? settings.socialLinks
      : DEFAULT_SOCIALS;

  function scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }

  const fadeAnim = prefersReduced
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
      };

  return (
    <footer className="curtain-sheet relative z-[60] w-full overflow-x-clip rounded-t-[28px] border-t border-white/10 bg-[#030306] text-white shadow-[0_-12px_32px_rgba(0,0,0,0.6)] md:rounded-t-[44px]">
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 pt-16 pb-10 sm:px-6 lg:px-12 lg:pt-24">
        {/* Top Floating CTA Card */}
        <motion.div
          {...fadeAnim}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="footer-cta-card relative overflow-hidden border border-[#E11D48]/25 bg-gradient-to-b from-[#22060B]/90 to-[#05070d]/95 p-7 md:p-10"
        >
          {/* Subtle top-edge blue glow highlight line */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-10 right-10 top-0 h-px bg-gradient-to-r from-transparent via-[#E11D48] to-transparent"
          />

          <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-display text-3xl font-bold uppercase leading-[1.08] tracking-[0.02em] text-white sm:text-5xl">
                LET&apos;S BUILD SOMETHING UNSTOPPABLE
              </h2>
              <p className="text-[15px] leading-[1.65] text-[#F5F0E6]/75 md:text-base">
                Available for custom systems, automation pipelines, and
                engineering deployments.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/contact"
                data-cursor="link"
                className="popup-pill inline-flex items-center gap-2 bg-[#C41E3A] px-6 py-3 editorial-index text-[10px] font-medium text-white shadow-[0_0_24px_rgba(196, 30, 58,0.45)] transition-colors hover:bg-[#E11D48]"
              >
                START A PROJECT
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                data-cursor="link"
                className="popup-pill inline-flex items-center gap-2 border border-[#E11D48]/40 bg-[#1A0509]/60 px-6 py-3 editorial-index text-[10px] font-medium text-[#F5F0E6] transition-colors hover:border-[#E11D48] hover:text-white"
              >
                <PhoneCall className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
                DROP YOUR NUMBER
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Main 4-Column Grid */}
        <div className="grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand */}
          <motion.div
            {...fadeAnim}
            transition={{ duration: 0.45, delay: 0.04, ease: "easeOut" }}
            className="space-y-3"
          >
            <p className="font-display text-2xl font-bold uppercase tracking-[0.03em] text-white">
              UMANG SHARMA
            </p>
            <p className="text-sm leading-relaxed text-[#F5F0E6]/65">
              TRUV Tech &amp; Consultancy
              <br />
              {location}
            </p>
            <div className="inline-flex items-center gap-2 pt-1">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  availabilityActive
                    ? "availability-dot bg-[#E11D48]"
                    : "bg-[#F5F0E6]/40"
                }`}
              />
              <span className="font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#F5F0E6]/80">
                Available for Systems Work
              </span>
            </div>
          </motion.div>

          {/* Column 2: Navigation */}
          <motion.div
            {...fadeAnim}
            transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
          >
            <p className="editorial-index mb-4 text-[#F5F0E6]/50">NAVIGATION</p>
            <ul className="space-y-2.5">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    data-cursor="link"
                    className="text-sm text-[#F5F0E6]/75 transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Column 3: Capabilities */}
          <motion.div
            {...fadeAnim}
            transition={{ duration: 0.45, delay: 0.12, ease: "easeOut" }}
          >
            <p className="editorial-index mb-4 text-[#F5F0E6]/50">
              CAPABILITIES
            </p>
            <ul className="space-y-2.5">
              {CAPABILITY_ITEMS.map((cap) => (
                <li key={cap} className="text-sm text-[#F5F0E6]/75">
                  {cap}
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Column 4: Connect */}
          <motion.div
            {...fadeAnim}
            transition={{ duration: 0.45, delay: 0.16, ease: "easeOut" }}
          >
            <p className="editorial-index mb-4 text-[#F5F0E6]/50">CONNECT</p>
            <ul className="space-y-2.5">
              {socialLinks.map((social) => (
                <li key={social.href}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="link"
                    className="inline-flex items-center gap-1.5 text-sm text-[#F5F0E6]/75 transition-colors hover:text-white"
                  >
                    {social.label}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
              {settings?.contactEmail && (
                <li className="text-sm text-[#F5F0E6]/75">
                  {settings.contactEmail}
                </li>
              )}
            </ul>

            <Link
              href="/contact"
              data-cursor="link"
              className="popup-pill mt-6 inline-flex items-center gap-2 border border-[#E11D48]/40 bg-[#1A0509]/60 px-4 py-2 editorial-index text-[10px] text-[#F5F0E6] transition-colors hover:border-[#E11D48] hover:text-white"
            >
              <PhoneCall className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
              DROP YOUR NUMBER
            </Link>
          </motion.div>
        </div>

        {/* Giant Unclipped Watermark Wordmark */}
        <div
          aria-hidden="true"
          className="relative select-none px-2 py-8 text-center"
        >
          <div className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto h-40 max-w-4xl -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(196, 30, 58,0.16),transparent_70%)]" />
          <p className="font-display relative z-10 whitespace-nowrap text-center text-[clamp(2.5rem,11.6vw,11.5rem)] font-black leading-[0.9] tracking-[0.02em] text-[#F5F0E6]/[0.07]">
            UMANG SHARMA
          </p>
        </div>

        {/* Bottom Legal & Back-to-Top Bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
          <p className="text-center font-mono-label text-[11px] uppercase tracking-wider text-[#F5F0E6]/50 sm:text-left">
            © {COPYRIGHT_YEAR} UMANG SHARMA · TRUV TECH &amp; CONSULTANCY. ALL
            RIGHTS RESERVED.
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            data-cursor="link"
            className="popup-pill inline-flex cursor-pointer items-center gap-2 border border-[#E11D48]/40 bg-[#1A0509]/60 px-4 py-2 editorial-index text-[10px] text-[#F5F0E6] transition-colors hover:border-[#E11D48] hover:bg-[#C41E3A] hover:text-white"
          >
            BACK TO TOP
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
