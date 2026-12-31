"use client";

import { motion, useScroll, useSpring } from "framer-motion";

/**
 * Razor-thin glowing top scroll progress bar powered by Framer Motion useScroll + useSpring.
 * Mounted once globally in RootLayout so every route shares a consistent scroll indicator.
 */
export function ScrollProgressRail() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-80 h-0.5 bg-transparent"
    >
      <motion.div
        style={{ scaleX }}
        className="h-full w-full origin-left bg-[var(--fg)] will-change-transform"
      />
    </div>
  );
}
