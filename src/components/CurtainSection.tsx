"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

/**
 * Universal sticky-curtain wrapper for every route and Footer overlap.
 *
 * - `variant="sticky"`: Pins an outgoing top/hero band (`sticky top-0 overflow-x-clip`)
 *   and smoothly recedes (`scale 1 → 0.94`, `opacity 1 → 0.4`, `y 0 → -36px`).
 * - `variant="sheet"`: Renders an incoming solid overlapping architectural sheet
 *   (`rounded-t-[28px] md:rounded-t-[44px] border-t border-white/10 shadow-[0_-32px_90px_rgba(0,0,0,0.92)]`)
 *   with optional outgoing recession as the next higher-z sheet glides over it.
 */
export function CurtainSection({
  children,
  variant = "sheet",
  zClass = "z-20",
  bgClass = "bg-[var(--bg)]",
  className = "",
  fullHeight = false,
  recede = true,
}: {
  children: React.ReactNode;
  variant?: "sticky" | "sheet";
  zClass?: string;
  bgClass?: string;
  className?: string;
  fullHeight?: boolean;
  recede?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress: pageScroll } = useScroll();
  const { scrollYProgress: exitScroll } = useScroll({
    target: ref,
    offset: ["end end", "end start"],
  });

  // Top sticky band recedes across first ~45% of scroll distance
  const stickyScale = useTransform(pageScroll, [0, 0.35], [1, 0.94]);
  const stickyOpacity = useTransform(pageScroll, [0, 0.35], [1, 0.4]);
  const stickyY = useTransform(pageScroll, [0, 0.35], [0, -36]);

  // Sheet band subtly recedes as the next overlapping sheet glides over it
  const sheetScale = useTransform(exitScroll, [0, 1], [1, 0.95]);
  const sheetOpacity = useTransform(exitScroll, [0, 1], [1, 0.45]);
  const sheetY = useTransform(exitScroll, [0, 1], [0, -32]);

  if (variant === "sticky") {
    return (
      <div
        ref={ref}
        className={`sticky top-0 w-full overflow-x-clip ${fullHeight ? "min-h-[100dvh]" : ""} ${zClass} ${bgClass} ${className}`}
      >
        {!prefersReduced && recede ? (
          <motion.div
            style={{ scale: stickyScale, opacity: stickyOpacity, y: stickyY }}
            className="origin-top will-change-transform"
          >
            {children}
          </motion.div>
        ) : (
          children
        )}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className={`curtain-sheet relative w-full overflow-x-clip rounded-t-[28px] border-t border-[var(--border)] shadow-[var(--sheet-shadow)] md:rounded-t-[44px] ${zClass} ${bgClass} ${className}`}
    >
      {!prefersReduced && recede ? (
        <motion.div
          style={{ scale: sheetScale, opacity: sheetOpacity, y: sheetY }}
          className="origin-top will-change-transform"
        >
          {children}
        </motion.div>
      ) : (
        children
      )}
    </div>
  );
}
