"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUp, ArrowUpRight, PhoneCall } from "lucide-react";
import { BrandIcon, resolveSocialBrand } from "@/components/BrandIcon";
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
  "Full-Stack Engineering",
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
  { label: "Instagram", href: "https://www.instagram.com/_imumang25_/" },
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
        initial: { opacity: 0, y: 14 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
      };

  return (
    <footer className="curtain-sheet relative z-60 w-full overflow-x-clip border-t border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]">
      <div className="mx-auto max-w-360 px-4 pt-14 pb-10 sm:px-6 md:px-10 lg:px-12 lg:pt-20">
        {/* Sharp Monochrome Command CTA Block */}
        <motion.div
          {...fadeAnim}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-sm border border-[var(--border)] bg-[var(--surface)] p-7 md:p-10"
        >
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2.5">
              <p className="editorial-index text-[var(--muted)]">
                ■ INITIATE ENGAGEMENT
              </p>
              <h2 className="font-display text-3xl font-bold leading-[1.02] tracking-[-0.04em] text-[var(--fg)] sm:text-5xl">
                Let&apos;s build reliable systems.
              </h2>
              <p className="text-[15px] leading-[1.6] text-[var(--muted)]">
                Available for custom software, automation pipelines, and production infrastructure deployments.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/contact"
                data-cursor="link"
                className="inline-flex items-center gap-2 rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-5 py-3 font-display text-xs font-semibold uppercase tracking-[0.03em] text-[var(--cta-fg)] transition-colors duration-150 hover:bg-transparent hover:text-[var(--fg)]"
              >
                Start a Project
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                data-cursor="link"
                className="inline-flex items-center gap-2 rounded-xs border border-[var(--border-strong)] bg-[var(--tint-base)] px-5 py-3 font-display text-xs font-medium uppercase tracking-[0.03em] text-[var(--fg-cream)] transition-colors duration-150 hover:border-[var(--fg)] hover:text-[var(--fg)]"
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                Drop Your Number
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Asymmetric 12-col Swiss Footer Grid */}
        <div className="grid grid-cols-1 gap-10 border-b border-[var(--border)] py-14 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column (5 cols) */}
          <motion.div
            {...fadeAnim}
            transition={{ duration: 0.35, delay: 0.04 }}
            className="space-y-3 lg:col-span-5"
          >
            <p className="font-display text-2xl font-bold uppercase tracking-[-0.03em] text-[var(--fg-cream)]">
              UMANG SHARMA
            </p>
            <p className="text-sm leading-relaxed text-[var(--muted)]">
              TRUV Tech &amp; Consultancy
              <br />
              {location}
            </p>
            <div className="inline-flex items-center gap-2 pt-1 font-mono-label text-[11px] uppercase tracking-[0.08em] text-[var(--fg-cream)]">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-[1px] ${
                  availabilityActive
                    ? "availability-dot bg-[var(--fg-cream)]"
                    : "bg-[var(--muted)]"
                }`}
              />
              <span>Available for Systems Work</span>
            </div>
          </motion.div>

          {/* Navigation (2 cols) */}
          <motion.div
            {...fadeAnim}
            transition={{ duration: 0.35, delay: 0.08 }}
            className="lg:col-span-2"
          >
            <p className="editorial-index mb-4 text-[var(--muted)]">INDEX</p>
            <ul className="space-y-2">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    data-cursor="link"
                    className="text-sm text-[var(--muted)] transition-colors duration-150 hover:text-[var(--fg)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Capabilities (3 cols) */}
          <motion.div
            {...fadeAnim}
            transition={{ duration: 0.35, delay: 0.12 }}
            className="lg:col-span-3"
          >
            <p className="editorial-index mb-4 text-[var(--muted)]">DISCIPLINES</p>
            <ul className="space-y-2">
              {CAPABILITY_ITEMS.map((cap) => (
                <li key={cap} className="text-sm text-[var(--muted)]">
                  {cap}
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Connect with authentic brand icons (2 cols) */}
          <motion.div
            {...fadeAnim}
            transition={{ duration: 0.35, delay: 0.16 }}
            className="lg:col-span-2"
          >
            <p className="editorial-index mb-4 text-[var(--muted)]">CHANNELS</p>
            <ul className="space-y-2.5">
              {socialLinks.map((social) => {
                const brand = resolveSocialBrand(social.label);
                return (
                  <li key={social.href}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="link"
                      className="inline-flex items-center gap-2 text-sm text-[var(--muted)] transition-colors duration-150 hover:text-[var(--fg)]"
                    >
                      {brand && (
                        <BrandIcon slug={brand} className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{social.label}</span>
                      <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
                    </a>
                  </li>
                );
              })}
              {settings?.contactEmail && (
                <li className="break-all pt-1 font-mono-label text-[11px] text-[var(--muted)]">
                  {settings.contactEmail}
                </li>
              )}
            </ul>
          </motion.div>
        </div>

        {/* Restrained Architectural Wordmark */}
        <div aria-hidden="true" className="select-none overflow-hidden py-8">
          <p className="font-display whitespace-nowrap text-center text-[clamp(2rem,11.2vw,11rem)] font-bold leading-[0.9] tracking-[-0.045em] text-[var(--fg-ghost)]">
            UMANG SHARMA
          </p>
        </div>

        {/* Bottom Legal & Return Bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-[var(--border)] pt-6 sm:flex-row">
          <p className="font-mono-label text-[11px] text-[var(--muted)]">
            © {COPYRIGHT_YEAR} UMANG SHARMA · TRUV TECH &amp; CONSULTANCY
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            data-cursor="link"
            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xs border border-[var(--border)] bg-[var(--tint-base)] px-4 py-2 font-mono-label text-[11px] uppercase tracking-[0.06em] text-[var(--fg)] transition-colors duration-150 hover:border-[var(--cta-bg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)] sm:w-auto"
          >
            Back to Top
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
