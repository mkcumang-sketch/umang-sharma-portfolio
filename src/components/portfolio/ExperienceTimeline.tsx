"use client";

import { useEffect, useRef } from "react";
import type {
  PortfolioEducation,
  PortfolioExperience,
} from "@/lib/portfolio-data";
import { TiltSlab3D } from "./TiltSlab3D";

/**
 * Scroll-drawn glowing vertical timeline spine that fills via GPU scaleY
 * as the user scrolls down the Experience page.
 */
export function ExperienceTimeline({
  experiences,
  education,
}: {
  experiences: PortfolioExperience[];
  education: PortfolioEducation[];
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const spineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      if (spineRef.current) spineRef.current.style.transform = "scaleY(1)";
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const wrap = wrapRef.current;
      const spine = spineRef.current;
      if (!wrap || !spine) return;

      const rect = wrap.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = Math.min(
        1,
        Math.max(0, (vh * 0.72 - rect.top) / Math.max(1, rect.height)),
      );
      spine.style.transform = `scaleY(${progress.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section className="border-b border-[rgba(255,255,255,0.12)] bg-transparent px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
      <div className="mx-auto max-w-[1160px]">
        <div ref={wrapRef} className="relative pl-8 sm:pl-14">
          {/* Background track */}
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-[7px] top-0 w-px bg-[rgba(255,255,255,0.12)] sm:left-[15px]"
          />
          {/* Glowing scroll-drawn spine */}
          <div
            ref={spineRef}
            aria-hidden="true"
            className="absolute bottom-0 left-[6px] top-0 w-[3px] origin-top bg-[linear-gradient(180deg,rgba(225, 29, 72,0.95),rgba(255,255,255,0.95))] shadow-[0_0_16px_rgba(225, 29, 72,0.65)] will-change-transform sm:left-[14px]"
            style={{ transform: "scaleY(0)" }}
          />

          <div className="space-y-8">
            {experiences.map((exp) => (
              <div key={exp.id} className="relative">
                {/* Node marker */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-8 top-8 block h-3.5 w-3.5 border sm:-left-[48px] ${
                    exp.verified
                      ? "border-[#FFFFFF] bg-[#E11D48]"
                      : "border-[rgba(255,255,255,0.4)] bg-[#050505]"
                  }`}
                />
                <TiltSlab3D
                  maxTilt={3}
                  className="border border-[rgba(255,255,255,0.14)] bg-[#080B14]/80 p-7 backdrop-blur-sm sm:p-9"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 editorial-index text-[10px]">
                    <span className="text-[#E11D48]">
                      {exp.indexLabel} / {exp.periodLabel}
                    </span>
                    <span className="border border-[rgba(255,255,255,0.2)] px-2.5 py-0.5 text-[#F5F5F5]">
                      {exp.verified ? "PRIMARY ROLE" : "COLLABORATION"}
                    </span>
                  </div>
                  <h2 className="font-display mt-4 text-3xl font-bold uppercase text-[#F5F5F5] sm:text-4xl">
                    {exp.organisation}
                  </h2>
                  <p className="editorial-index mt-1 text-[11px] text-[#F5F5F5]/80">
                    {exp.role}
                  </p>
                  <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                    {exp.description}
                  </p>
                </TiltSlab3D>
              </div>
            ))}
          </div>
        </div>

        {/* Education Strip */}
        <div className="mt-16 border border-[rgba(255,255,255,0.14)] bg-[#080B14]/80 backdrop-blur-sm">
          <div className="border-b border-[rgba(255,255,255,0.12)] px-6 py-4">
            <span className="editorial-index text-[10px] text-[#E11D48]">
              ■ EDUCATION
            </span>
          </div>
          <div className="grid grid-cols-1 divide-y divide-[rgba(255,255,255,0.12)] md:grid-cols-2 md:divide-x md:divide-y-0">
            {education.map((edu) => (
              <div key={edu.id} className="space-y-2 p-6 sm:p-8">
                <div className="flex items-center justify-between editorial-index text-[10px] text-[#8A8A8A]">
                  <span>{edu.label}</span>
                  <span>{edu.period}</span>
                </div>
                <p className="font-display text-2xl font-bold uppercase text-[#F5F5F5]">
                  {edu.institution}
                </p>
                <p className="editorial-index text-[10px] text-[#A1A1AA]">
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
