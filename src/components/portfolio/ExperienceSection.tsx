"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import type { PortfolioExperience } from "@/lib/portfolio-data";

/**
 * Experience timeline with scroll-drawn glowing `#FFFFFF` vertical spine (`scaleY: 0 → 1`)
 * and alternating desktop slide-in role cards (clean `y: 20 → 0` on mobile).
 * Locked strictly to Black / Blue / White / Cream White — zero stacked backdrop-blur.
 */
export function ExperienceSection({
  experiences,
}: {
  experiences: PortfolioExperience[];
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ["start 0.78", "end 0.55"],
  });
  const spineScaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section
      id="experience"
      className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-16 sm:px-6 md:px-10 lg:px-12 lg:py-24"
    >
      <div className="mx-auto max-w-360">
        <div className="mb-14 flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="editorial-index mb-3 text-[var(--muted)]">
              ■ 05 / EXPERIENCE
            </p>
            <h2 className="display-heading font-bold uppercase text-[var(--fg-cream)]">
              Timeline &amp; Roles
            </h2>
          </div>
          <p className="editorial-index text-[11px] text-[var(--muted)]">
            {experiences.length} Organisations
          </p>
        </div>

        {/* Scroll-drawn hairline vertical spine */}
        <div ref={wrapRef} className="relative pl-8 lg:pl-0">
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-[7px] top-0 w-px bg-[var(--border)] lg:left-1/2 lg:-translate-x-1/2"
          />
          <motion.div
            aria-hidden="true"
            style={prefersReduced ? { scaleY: 1 } : { scaleY: spineScaleY }}
            className="absolute bottom-0 left-[6px] top-0 w-0.5 origin-top bg-[var(--fg)] will-change-transform lg:left-1/2 lg:-translate-x-1/2"
          />

          <div className="space-y-6">
            {experiences.map((item, idx) => {
              const isLeft = idx % 2 === 0;
              return (
                <div
                  key={item.id}
                  className="relative lg:grid lg:grid-cols-2 lg:gap-12"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-8 top-8 block h-3 w-3 rounded-[1px] border lg:left-1/2 lg:-translate-x-1/2 ${
                      item.verified
                        ? "border-[var(--fg)] bg-[var(--fg)]"
                        : "border-[var(--border-strong)] bg-[var(--surface)]"
                    }`}
                  />

                  <div
                    className={
                      isLeft
                        ? "lg:col-start-1 lg:pr-8"
                        : "lg:col-start-2 lg:pl-8"
                    }
                  >
                    <motion.article
                      initial={
                        prefersReduced
                          ? false
                          : { opacity: 0, y: 14 }
                      }
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                      className="rounded-[3px] border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] sm:p-7"
                    >
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 font-mono-label text-[11px] text-[var(--muted)]">
                        <span className="text-[var(--fg)]">{item.indexLabel}</span>
                        <span>{item.periodLabel}</span>
                      </div>
                      <h3 className="font-display mb-1.5 text-2xl font-bold tracking-[-0.03em] text-[var(--fg-cream)]">
                        {item.organisation}
                      </h3>
                      <p className="font-mono-label mb-3 text-[11px] uppercase tracking-[0.06em] text-[var(--fg-cream)]">
                        {item.role}
                      </p>
                      <p className="text-sm leading-[1.6] text-[var(--muted)]">
                        {item.description}
                      </p>
                    </motion.article>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
