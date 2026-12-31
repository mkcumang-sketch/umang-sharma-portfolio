"use client";

import { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import type { PortfolioCapability } from "@/lib/portfolio-data";
import { SafeMediaImage } from "./SafeMediaImage";

/**
 * Interactive capabilities rows with sliding `#FFFFFF` active indicator (`layoutId="home-cap-indicator"`)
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
        className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-16 sm:px-6 sm:py-20 md:px-10 lg:px-12 lg:py-28"
      >
        <div className="mx-auto max-w-360">
          <div className="mb-12 border-b border-[var(--border)] pb-6">
            <p className="editorial-index mb-3 text-[var(--muted)]">
              ■ 03 / CAPABILITIES
            </p>
            <h2 className="display-heading font-bold uppercase text-[var(--fg-cream)]">
              Disciplines &amp; Execution
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)] lg:col-span-7">
              {capabilities.map((cap, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    onClick={() => setActiveIndex(index)}
                    className={`relative w-full cursor-pointer px-4 py-6 text-left transition-colors duration-150 sm:px-6 sm:py-7 ${
                      isActive
                        ? "bg-[var(--surface)]"
                        : "bg-transparent hover:bg-[var(--surface)]/70"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="home-cap-indicator"
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 top-0 w-0.5 bg-[var(--fg)]"
                      />
                    )}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-6">
                      <span
                        className={`editorial-index text-[11px] ${
                          isActive ? "text-[var(--fg)]" : "text-[var(--muted)]"
                        }`}
                      >
                        {cap.indexLabel}
                      </span>
                      <div className="flex-1">
                        <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-[var(--fg-cream)] sm:text-3xl">
                          {cap.title}
                        </h3>
                        <p className="mt-2 text-sm leading-[1.6] text-[var(--muted)]">
                          {cap.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-sm border border-[var(--border)] bg-[var(--surface)]">
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <AnimatePresence mode="wait">
                    {activeCapability && (
                      <motion.div
                        key={activeCapability.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.22, ease: "easeOut" }}
                        className="absolute inset-0"
                      >
                        <SafeMediaImage
                          src={activeCapability.previewMediaUrl}
                          alt={activeCapability.previewMediaAlt}
                          className="h-full w-full object-cover object-center grayscale contrast-110"
                          fallbackLabel={activeCapability.slotCode}
                          fallbackTitle={activeCapability.indexLabel}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {activeCapability && (
                  <div className="border-t border-[var(--border)] p-6">
                    <p className="editorial-index text-[11px] text-[var(--muted)]">
                      {activeCapability.indexLabel} / ACTIVE
                    </p>
                    <p className="font-display mt-2 text-2xl font-bold tracking-[-0.03em] text-[var(--fg-cream)]">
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
