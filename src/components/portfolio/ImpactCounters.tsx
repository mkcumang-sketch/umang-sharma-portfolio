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
      className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-16 sm:px-6 sm:py-20 md:px-10 lg:px-12 lg:py-24"
    >
      <div className="mx-auto max-w-360">
        <p className="editorial-index mb-8 text-[var(--muted)]">
          ■ SYSTEMS TELEMETRY
        </p>
        <div className="grid grid-cols-1 gap-px border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric, idx) => (
            <motion.div
              key={metric.label}
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: idx * 0.05, ease: "easeOut" }}
              className="bg-[var(--surface)] p-7 transition-colors duration-150 hover:bg-[var(--surface-hover)]"
            >
              <p className="editorial-index text-[11px] text-[var(--muted)]">
                {String(idx + 1).padStart(2, "0")} / {metric.label}
              </p>
              <p className="font-display font-mono-label mt-4 text-5xl font-bold tracking-[-0.04em] text-[var(--fg-cream)] tabular-nums sm:text-6xl">
                {(counts.at(idx) ?? 0).toLocaleString()}
                {metric.suffix ?? ""}
              </p>
              <p className="mt-3 text-sm leading-[1.55] text-[var(--muted)]">
                {metric.detail}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
