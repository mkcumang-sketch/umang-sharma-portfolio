"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface FactualMetric {
  label: string;
  value: number;
  suffix?: string;
  detail: string;
}

/**
 * Scroll-triggered count-up metrics band locked to Black / Blue / White / Cream White.
 * Zero stacked backdrop-blur for silky 60fps performance.
 */
export function ImpactCounters({ metrics }: { metrics: FactualMetric[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();
  const [counts, setCounts] = useState<number[]>(() => metrics.map(() => 0));
  const startedRef = useRef(false);

  useEffect(() => {
    if (prefersReduced) {
      const id = requestAnimationFrame(() =>
        setCounts(metrics.map((m) => m.value)),
      );
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || startedRef.current) return;
        startedRef.current = true;
        observer.disconnect();

        const duration = 850;
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setCounts(metrics.map((m) => Math.round(m.value * eased)));
          if (t < 1) {
            window.requestAnimationFrame(step);
          }
        };
        window.requestAnimationFrame(step);
      },
      { threshold: 0.2 },
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }
    return () => observer.disconnect();
  }, [metrics, prefersReduced]);

  return (
    <section
      ref={sectionRef}
      className="border-b border-white/10 bg-[#030306] px-5 py-20 sm:px-6 lg:px-12 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <p className="editorial-index mb-8 text-[#E11D48]">
          ■ SYSTEMS INDEX
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric, idx) => (
            <motion.div
              key={metric.label}
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.06, ease: "easeOut" }}
              whileHover={prefersReduced ? undefined : { y: -4 }}
              className="border border-white/10 border-l-2 border-l-[#E11D48] bg-[#07090F] p-7 transition-colors hover:border-[#E11D48]/60"
            >
              <p className="editorial-index text-[10px] text-[#F5F0E6]/70">
                {String(idx + 1).padStart(2, "0")} / {metric.label}
              </p>
              <p className="font-display mt-4 text-5xl font-bold text-white sm:text-6xl">
                {(counts.at(idx) ?? 0).toLocaleString()}
                {metric.suffix ?? ""}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#F5F0E6]/70">
                {metric.detail}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
