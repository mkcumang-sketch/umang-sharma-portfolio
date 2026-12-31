"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

/**
 * Scroll-safe deck-of-cards container.
 * Uses `overflow-x-clip` (never `overflow-hidden`) so `position: sticky` works on every route.
 */
export function StackDeck({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative w-full overflow-x-clip ${className}`}>
      {children}
    </div>
  );
}

/**
 * Physical deck-of-cards sticky layer (60fps GPU-only: transform + opacity).
 *
 * - Short sections pin at `top: 0`; tall sections scroll completely into view and lock
 *   at their bottom edge (`top = viewportHeight - layerHeight`) so nothing is ever clipped.
 * - Outgoing recession scales subtly (`1 → 0.96`, `y: 0 → -28px`) with a lightweight solid
 *   black scrim (`opacity: 0 → 0.45`) — zero `filter: blur()` or `brightness()` repaint cost.
 */
export function StackLayer({
  children,
  zClass = "z-10",
  zIndex,
  minHeightClass = "min-h-[100dvh]",
  bgClass = "bg-[var(--surface)]",
  className = "",
  first = false,
  recede = true,
  centerContent = false,
  id,
}: {
  children: React.ReactNode;
  zClass?: string;
  zIndex?: number;
  minHeightClass?: string;
  bgClass?: string;
  className?: string;
  first?: boolean;
  recede?: boolean;
  centerContent?: boolean;
  id?: string;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [stickyTop, setStickyTop] = useState(0);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    const recalc = () => {
      const vh = window.innerHeight || 1;
      const h = el.offsetHeight;
      const next = h > vh ? Math.round(vh - h) : 0;
      setStickyTop((prev) => (prev === next ? prev : next));
    };

    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    window.addEventListener("resize", recalc, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", recalc);
    };
  }, []);

  const { scrollYProgress: exitProgress } = useScroll({
    target: layerRef,
    offset: ["end end", "end start"],
  });

  const outScale = useTransform(exitProgress, [0, 1], [1, 0.96]);
  const outY = useTransform(exitProgress, [0, 1], [0, -28]);
  const scrimOpacity = useTransform(exitProgress, [0, 1], [0, 0.45]);

  const sheetClasses = first
    ? ""
    : "stack-deck-sheet rounded-t-[32px] border-t border-[var(--border)] shadow-[var(--sheet-shadow)] md:rounded-t-[48px]";

  const motionEnabled = !prefersReduced && recede;

  return (
    <div
      id={id}
      ref={layerRef}
      style={
        zIndex !== undefined ? { top: stickyTop, zIndex } : { top: stickyTop }
      }
      className={`sticky flex ${minHeightClass} w-full flex-col overflow-x-clip ${
        centerContent ? "justify-center" : "justify-start"
      } ${zIndex === undefined ? zClass : ""} ${bgClass} ${sheetClasses} ${className}`}
    >
      {motionEnabled ? (
        <motion.div
          style={{ scale: outScale, y: outY }}
          className="relative flex w-full flex-1 flex-col origin-top [transform:translateZ(0)] will-change-transform"
        >
          {children}
        </motion.div>
      ) : (
        <div className="flex w-full flex-1 flex-col">{children}</div>
      )}

      {/* Lightweight solid scrim overlay — zero GPU filter repaint */}
      {motionEnabled && (
        <motion.div
          aria-hidden="true"
          style={{ opacity: scrimOpacity }}
          className="pointer-events-none absolute inset-0 z-20 bg-[var(--stack-scrim)] will-change-opacity"
        />
      )}
    </div>
  );
}
