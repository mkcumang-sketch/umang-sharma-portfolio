"use client";

import { useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import type { PortfolioCapability } from "@/lib/portfolio-data";
import { SafeMediaImage } from "./SafeMediaImage";
import { TiltSlab3D } from "./TiltSlab3D";

const PROCESS_STEPS = [
  { step: "01", title: "DISCOVERY", detail: "Map workflows, constraints, failure modes, and security boundaries." },
  { step: "02", title: "BUILD", detail: "Ship clean typed systems, guarded automations, and modular UI." },
  { step: "03", title: "DEPLOY", detail: "Zero-trust env configuration, least-privilege DB roles, CI gates." },
  { step: "04", title: "SCALE", detail: "Audit logs, rate limits, runbooks, and measurable observability." },
] as const;

export function CapabilitiesChapters({
  capabilities,
}: {
  capabilities: PortfolioCapability[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = capabilities.at(activeIndex) ?? capabilities.at(0) ?? null;

  return (
    <MotionConfig reducedMotion="user">
    <div className="bg-transparent">
      <section className="border-b border-[rgba(255,255,255,0.12)] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Interactive chapter list */}
          <div className="divide-y divide-[rgba(255,255,255,0.12)] border-y border-[rgba(255,255,255,0.12)] lg:col-span-7">
            {capabilities.map((cap, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={cap.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  className={`relative w-full cursor-pointer py-8 text-left transition-colors ${
                    isActive
                      ? "bg-[#1A0509]/70 px-5"
                      : "bg-transparent px-2 hover:bg-[#080B14]/40"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-capability-indicator"
                      transition={{ type: "spring", stiffness: 360, damping: 32 }}
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 top-0 w-[3px] bg-[#E11D48] shadow-[0_0_16px_rgba(225, 29, 72,0.8)]"
                    />
                  )}
                  <div className="flex items-start justify-between gap-4">
                    <span
                      className={`editorial-index text-[10px] ${
                        isActive ? "text-[#E11D48]" : "text-[#8A8A8A]"
                      }`}
                    >
                      {cap.indexLabel} / DISCIPLINE
                    </span>
                    <span
                      aria-hidden="true"
                      className={`inline-block h-2 w-2 transition-colors ${
                        isActive ? "bg-[#E11D48]" : "bg-[#8A8A8A]/40"
                      }`}
                    />
                  </div>
                  <h2 className="font-display mt-3 text-3xl font-bold uppercase text-[#F5F5F5] sm:text-4xl">
                    {cap.title}
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                    {cap.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Sticky visual preview panel */}
          <div className="lg:col-span-5">
            <div className="sticky top-24">
              <TiltSlab3D
                maxTilt={5}
                className="overflow-hidden border border-[rgba(255,255,255,0.16)] bg-[#080B14]/85 backdrop-blur-sm"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#030306]">
                  {capabilities.map((cap, idx) => (
                    <div
                      key={cap.id}
                      className={`absolute inset-0 transition-opacity duration-300 ${
                        idx === activeIndex ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      <SafeMediaImage
                        src={cap.previewMediaUrl}
                        alt={cap.previewMediaAlt}
                        className="h-full w-full object-cover object-center grayscale contrast-110"
                        fallbackLabel={cap.slotCode}
                        fallbackTitle={cap.indexLabel}
                      />
                    </div>
                  ))}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(225, 29, 72,0.18),transparent_60%)]"
                  />
                </div>
                {active && (
                  <div className="border-t border-[rgba(255,255,255,0.12)] p-6">
                    <p className="editorial-index text-[10px] text-[#E11D48]">
                      {active.indexLabel} / ACTIVE CHAPTER
                    </p>
                    <p className="font-display mt-2 text-2xl font-bold uppercase text-[#F5F5F5]">
                      {active.title}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                      {active.description}
                    </p>
                  </div>
                )}
              </TiltSlab3D>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Process Strip */}
      <section className="border-b border-[rgba(255,255,255,0.12)] bg-[#030306]/60 px-5 py-20 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1440px]">
          <p className="editorial-index mb-3 text-[#8A8A8A]">
            ■ DELIVERY CADENCE
          </p>
          <h2 className="font-display mb-10 text-4xl font-bold uppercase text-[#F5F5F5] sm:text-5xl">
            DISCOVERY → SCALE
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((p) => (
              <TiltSlab3D
                key={p.step}
                maxTilt={4}
                className="border border-[rgba(255,255,255,0.14)] bg-[#080B14]/80 p-6"
              >
                <p className="editorial-index text-[10px] text-[#E11D48]">
                  {p.step}
                </p>
                <h3 className="font-display mt-3 text-2xl font-bold uppercase text-[#F5F5F5]">
                  {p.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                  {p.detail}
                </p>
              </TiltSlab3D>
            ))}
          </div>
        </div>
      </section>
    </div>
    </MotionConfig>
  );
}
