"use client";

import { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import type { PortfolioCapability } from "@/lib/portfolio-data";
import { SafeMediaImage } from "./SafeMediaImage";

/**
 * Interactive capabilities rows with sliding `#C41E3A` active indicator (`layoutId="home-cap-indicator"`)
 * and smooth cross-fade visual preview — locked to Black / Blue / White / Cream White.
 */
export function CapabilitiesSection({
  capabilities,
}: {
  capabilities: PortfolioCapability[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeCapability = capabilities.at(activeIndex) ?? capabilities.at(0) ?? null;

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="capabilities"
        className="border-b border-white/10 bg-[#07090F] px-5 py-20 sm:px-6 lg:px-12 lg:py-28"
      >
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-12 border-b border-white/10 pb-6">
            <p className="editorial-index mb-3 text-[#E11D48]">
              ■ 03 / CAPABILITIES
            </p>
            <h2 className="font-display text-4xl font-bold uppercase text-white sm:text-6xl">
              DISCIPLINES &amp; EXECUTION
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Interactive Rows with sliding Blue layoutId indicator */}
            <div className="divide-y divide-white/10 border-y border-white/10 lg:col-span-7">
              {capabilities.map((cap, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    onClick={() => setActiveIndex(index)}
                    className={`relative w-full cursor-pointer px-4 py-6 text-left transition-colors sm:px-6 sm:py-7 ${
                      isActive ? "bg-[#C41E3A]/10" : "bg-transparent hover:bg-white/[0.02]"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="home-cap-indicator"
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 top-0 w-[3px] bg-[#C41E3A]"
                      />
                    )}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-6">
                      <span
                        className={`editorial-index text-[10px] ${
                          isActive ? "text-[#E11D48]" : "text-[#F5F0E6]/50"
                        }`}
                      >
                        {cap.indexLabel}
                      </span>
                      <div className="flex-1">
                        <h3 className="font-display text-2xl font-bold uppercase text-white sm:text-3xl">
                          {cap.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#F5F0E6]/75">
                          {cap.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Smooth cross-fade preview panel */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden border border-white/10 bg-[#030306]">
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <AnimatePresence mode="wait">
                    {activeCapability && (
                      <motion.div
                        key={activeCapability.id}
                        initial={{ opacity: 0, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.28, ease: "easeOut" }}
                        className="absolute inset-0"
                      >
                        <SafeMediaImage
                          src={activeCapability.previewMediaUrl}
                          alt={activeCapability.previewMediaAlt}
                          className="h-full w-full object-cover object-center grayscale contrast-110"
                          fallbackLabel={activeCapability.slotCode}
                          fallbackTitle={activeCapability.indexLabel}
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(196, 30, 58,0.22),transparent_60%)]"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {activeCapability && (
                  <div className="border-t border-white/10 p-6">
                    <p className="editorial-index text-[10px] text-[#E11D48]">
                      {activeCapability.indexLabel} / ACTIVE
                    </p>
                    <p className="font-display mt-2 text-2xl font-bold uppercase text-white">
                      {activeCapability.title}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
