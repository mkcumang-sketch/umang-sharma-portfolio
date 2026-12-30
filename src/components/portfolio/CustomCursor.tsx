"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const cursorRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (coarse || reduced) return;

    const frame = requestAnimationFrame(() => setEnabled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!enabled || !cursorRef.current) return;

    const el = cursorRef.current;
    const labelEl = labelRef.current;
    const xTo = gsap.quickTo(el, "x", { duration: 0.16, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.16, ease: "power3.out" });
    let currentMode: "default" | "link" | "view" = "default";

    const handleMove = (event: MouseEvent) => {
      xTo(event.clientX);
      yTo(event.clientY);
      el.style.opacity = "1";

      const target = event.target as HTMLElement | null;
      const mode: "default" | "link" | "view" = target?.closest(
        "[data-cursor='view']",
      )
        ? "view"
        : target?.closest(
              "[data-cursor='link'], a, button, input, textarea, select, [role='button']",
            )
          ? "link"
          : "default";

      if (mode !== currentMode) {
        currentMode = mode;
        if (mode === "view") {
          gsap.to(el, { scale: 3.2, duration: 0.22, ease: "power3.out" });
          if (labelEl) {
            labelEl.textContent = "+";
            labelEl.style.opacity = "1";
          }
        } else if (mode === "link") {
          gsap.to(el, { scale: 2.5, duration: 0.2, ease: "power3.out" });
          if (labelEl) {
            labelEl.textContent = "";
            labelEl.style.opacity = "0";
          }
        } else {
          gsap.to(el, { scale: 1, duration: 0.2, ease: "power3.out" });
          if (labelEl) {
            labelEl.textContent = "";
            labelEl.style.opacity = "0";
          }
        }
      }
    };

    const handleLeave = () => {
      el.style.opacity = "0";
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    document.addEventListener("mouseleave", handleLeave);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseleave", handleLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[100] hidden h-[12px] w-[12px] -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-[#FFFFFF] opacity-0 mix-blend-difference will-change-transform md:flex"
    >
      <span
        ref={labelRef}
        className="font-mono-label text-[5px] font-bold leading-none text-[#050505] opacity-0 transition-opacity duration-150"
      />
    </div>
  );
}
