"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import type {
  PortfolioEducation,
  PortfolioExperience,
} from "@/lib/portfolio-data";

/**
 * Experience timeline with scroll-drawn glowing `#E11D48` vertical spine (`scaleY: 0 → 1`)
 * and alternating desktop slide-in role cards (clean `y: 20 → 0` on mobile).
 * Locked strictly to Black / Blue / White / Cream White — zero stacked backdrop-blur.
 */
export function ExperienceSection({
  experiences,
  education,
}: {
  experiences: PortfolioExperience[];
  education: PortfolioEducation[];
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
      className="border-b border-white/10 bg-[#030306] px-5 py-20 sm:px-6 lg:px-12 lg:py-28"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-14 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="editorial-index mb-3 text-[#E11D48]">
              ■ 05 / EXPERIENCE
            </p>
            <h2 className="font-display text-4xl font-bold uppercase text-white sm:text-6xl">
              TIMELINE &amp; ROLES
            </h2>
          </div>
          <p className="editorial-index text-[10px] text-[#F5F0E6]/70">
            {experiences.length} ORGANISATIONS
          </p>
        </div>

        {/* Scroll-drawn glowing #E11D48 vertical spine */}
        <div ref={wrapRef} className="relative pl-8 lg:pl-0">
          {/* Background track */}
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-[7px] top-0 w-px bg-white/12 lg:left-1/2 lg:-translate-x-1/2"
          />
          {/* Animated blue spine */}
          <motion.div
            aria-hidden="true"
            style={prefersReduced ? { scaleY: 1 } : { scaleY: spineScaleY }}
            className="absolute bottom-0 left-[6px] top-0 w-[3px] origin-top bg-[#E11D48] shadow-[0_0_16px_rgba(225, 29, 72,0.65)] will-change-transform lg:left-1/2 lg:-translate-x-1/2"
          />

          <div className="space-y-8">
            {experiences.map((item, idx) => {
              const isLeft = idx % 2 === 0;
              return (
                <div
                  key={item.id}
                  className={`relative lg:grid lg:grid-cols-2 lg:gap-12 ${
                    isLeft ? "" : ""
                  }`}
                >
                  {/* Node marker */}
                  <span
                    aria-hidden="true"
                    className={`absolute -left-8 top-8 block h-3.5 w-3.5 border lg:left-1/2 lg:-translate-x-1/2 ${
                      item.verified
                        ? "border-white bg-[#C41E3A]"
                        : "border-white/40 bg-[#07090F]"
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
                          : { opacity: 0, y: 20, x: isLeft ? -14 : 14 }
                      }
                      whileInView={{ opacity: 1, y: 0, x: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                      className="border border-white/10 border-l-2 border-l-[#E11D48] bg-[#07090F] p-6 transition-colors hover:border-[#E11D48]/60 sm:p-7"
                    >
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#E11D48]">
                        <span>{item.indexLabel}</span>
                        <span className="text-[#F5F0E6]/70">
                          {item.periodLabel}
                        </span>
                      </div>
                      <h3 className="font-display mb-1.5 text-2xl font-bold uppercase text-white">
                        {item.organisation}
                      </h3>
                      <p className="font-mono-label mb-3 text-[10px] uppercase tracking-[0.14em] text-[#F5F0E6]">
                        {item.role}
                      </p>
                      <p className="text-sm leading-relaxed text-[#F5F0E6]/75">
                        {item.description}
                      </p>
                    </motion.article>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compact Education Strip */}
        <div className="mt-14 border border-white/10 bg-[#07090F]">
          <div className="border-b border-white/10 px-6 py-4">
            <span className="editorial-index text-[10px] text-[#E11D48]">
              ■ EDUCATION
            </span>
          </div>
          <div className="grid grid-cols-1 divide-y divide-white/10 md:grid-cols-2 md:divide-x md:divide-y-0">
            {education.map((edu) => (
              <div
                key={edu.id}
                className="flex flex-col justify-between gap-2 p-6"
              >
                <div className="flex items-center justify-between font-mono-label text-[10px] uppercase tracking-[0.14em] text-[#F5F0E6]/65">
                  <span>{edu.label}</span>
                  <span>{edu.period}</span>
                </div>
                <p className="font-display text-2xl font-bold uppercase text-white">
                  {edu.institution}
                </p>
                <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-[#F5F0E6]/75">
                  {edu.details}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
