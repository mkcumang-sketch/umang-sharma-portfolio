"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export function Preloader() {
  const [done, setDone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const topCurtainRef = useRef<HTMLDivElement>(null);
  const bottomCurtainRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const finish = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      window.dispatchEvent(new CustomEvent("portfolio:preloader-done"));
      setDone(true);
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      const id = requestAnimationFrame(finish);
      return () => cancelAnimationFrame(id);
    }

    const ctx = gsap.context(() => {
      const paths = svgRef.current
        ? Array.from(svgRef.current.querySelectorAll<SVGGeometryElement>("[data-sketch]"))
        : [];

      // Prepare every SVG stroke for real-time pencil drawing via strokeDashoffset
      for (const path of paths) {
        const len =
          typeof path.getTotalLength === "function" ? path.getTotalLength() : 400;
        gsap.set(path, {
          strokeDasharray: len,
          strokeDashoffset: len,
        });
      }

      const tl = gsap.timeline({ onComplete: finish });

      // 1. Draw the architectural wireframe + minimalist portrait blueprint (1.1s staggered)
      tl.to(paths, {
        strokeDashoffset: 0,
        duration: 1.1,
        stagger: 0.045,
        ease: "power2.inOut",
      })
        // 2. Morph/fade sketch and unveil bold UMANG SHARMA wordmark
        .to(svgRef.current, {
          opacity: 0.2,
          scale: 0.96,
          duration: 0.35,
          ease: "power2.out",
        })
        .fromTo(
          wordmarkRef.current,
          { opacity: 0, yPercent: 24 },
          { opacity: 1, yPercent: 0, duration: 0.4, ease: "power4.out" },
          "-=0.22",
        )
        .to(wordmarkRef.current, {
          opacity: 0,
          yPercent: -18,
          duration: 0.26,
          delay: 0.28,
          ease: "power3.in",
        })
        .to(svgRef.current, { opacity: 0, duration: 0.2 }, "<")
        // 3. Split open vertically (clip-path curtains)
        .to(
          topCurtainRef.current,
          {
            clipPath: "inset(0% 0% 100% 0%)",
            duration: 0.56,
            ease: "power4.inOut",
          },
          "-=0.08",
        )
        .to(
          bottomCurtainRef.current,
          {
            clipPath: "inset(100% 0% 0% 0%)",
            duration: 0.56,
            ease: "power4.inOut",
          },
          "<",
        );
    }, rootRef);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        ctx.revert();
        finish();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      ctx.revert();
    };
  }, []);

  const handleSkip = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    window.dispatchEvent(new CustomEvent("portfolio:preloader-done"));
    setDone(true);
  };

  if (done) return null;

  return (
    <div
      ref={rootRef}
      role="status"
      aria-label="Loading Umang Sharma portfolio"
      onClick={handleSkip}
      className="fixed inset-0 z-90 flex cursor-pointer items-center justify-center overflow-hidden"
    >
      {/* Top & bottom curtains */}
      <div
        ref={topCurtainRef}
        className="pointer-events-none fixed inset-0 bg-[var(--bg)]"
        style={{ clipPath: "inset(0% 0% 50% 0%)" }}
      />
      <div
        ref={bottomCurtainRef}
        className="pointer-events-none fixed inset-0 bg-[var(--bg)]"
        style={{ clipPath: "inset(50% 0% 0% 0%)" }}
      />

      {/* Minimalist monochrome pencil-sketch architectural blueprint & portrait wireframe */}
      <svg
        ref={svgRef}
        aria-hidden="true"
        viewBox="0 0 280 340"
        className="pointer-events-none relative z-10 h-auto max-h-[65dvh] w-[min(280px,78vw)]"
        fill="none"
      >
        {/* Outer hand-drawn-feel double border */}
        <path
          data-sketch
          d="M16 18 L264 16 L262 324 L18 322 Z"
          stroke="var(--fg)"
          strokeWidth="1.2"
        />
        <path
          data-sketch
          d="M28 28 L252 30 L252 312 L28 310 Z"
          stroke="var(--placeholder-muted)"
          strokeWidth="0.6"
        />

        {/* Construction crosshairs & extension lines */}
        <line data-sketch x1="140" y1="6" x2="140" y2="334" stroke="var(--placeholder-muted)" strokeWidth="0.5" />
        <line data-sketch x1="6" y1="170" x2="274" y2="170" stroke="var(--placeholder-muted)" strokeWidth="0.5" />

        {/* Subtle diagonal graphite crosshatching corners */}
        <path data-sketch d="M28 70 L70 28 M28 90 L90 28 M28 110 L110 28" stroke="var(--placeholder-muted)" strokeWidth="0.55" />
        <path data-sketch d="M210 312 L252 270 M190 312 L252 250 M170 312 L252 230" stroke="var(--placeholder-muted)" strokeWidth="0.55" />

        {/* Minimalist geometric portrait wireframe silhouette */}
        <path
          data-sketch
          d="M140 82 C164 82 178 102 176 128 C174 152 158 168 140 168 C122 168 106 152 104 128 C102 102 116 82 140 82 Z"
          stroke="var(--fg)"
          strokeWidth="1.3"
        />
        <path
          data-sketch
          d="M84 268 C88 218 112 194 140 194 C168 194 192 218 196 268"
          stroke="var(--fg)"
          strokeWidth="1.3"
        />
        {/* Inner structural shading lines */}
        <path data-sketch d="M126 168 L126 196 M154 168 L154 196" stroke="var(--placeholder-muted)" strokeWidth="0.8" />
        <path data-sketch d="M108 124 L172 124" stroke="var(--placeholder-muted)" strokeWidth="0.5" />
        <path data-sketch d="M124 228 L156 228 M116 244 L164 244" stroke="var(--placeholder-muted)" strokeWidth="0.55" />

        {/* Architectural registration corner marks */}
        <path data-sketch d="M8 26 L8 8 L26 8" stroke="var(--fg)" strokeWidth="1.2" />
        <path data-sketch d="M254 8 L272 8 L272 26" stroke="var(--fg)" strokeWidth="1.2" />
        <path data-sketch d="M272 314 L272 332 L254 332" stroke="var(--fg)" strokeWidth="1.2" />
        <path data-sketch d="M26 332 L8 332 L8 314" stroke="var(--fg)" strokeWidth="1.2" />
      </svg>

      {/* Unveiled wordmark */}
      <div
        ref={wordmarkRef}
        className="pointer-events-none fixed z-20 px-6 text-center opacity-0"
      >
        <span className="font-display block text-4xl font-bold uppercase text-[var(--fg)] sm:text-6xl">
          UMANG SHARMA
        </span>
      </div>

      <span className="editorial-index pointer-events-none fixed bottom-8 z-20 text-[var(--muted)]">
        CLICK OR ESC TO SKIP
      </span>
    </div>
  );
}
