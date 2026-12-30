"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ChevronDown } from "lucide-react";
import type { PortfolioSettings } from "@/lib/portfolio-data";

function isValidHeroPortraitUrl(raw: string): boolean {
  if (!raw || raw.includes("..") || raw.includes("\\") || raw.includes("\0")) {
    return false;
  }
  if (/^\/api\/media\/[a-zA-Z0-9][a-zA-Z0-9._%-]{0,160}$/.test(raw)) {
    return true;
  }
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function HeroSection({ settings }: { settings: PortfolioSettings }) {
  const sectionRef = useRef<HTMLElement>(null);
  const recedeRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const marqueeWrapRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGSVGElement>(null);
  const metaRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [portraitFailed, setPortraitFailed] = useState(false);

  const heroName = (settings.heroTitle || "UMANG SHARMA").trim().toUpperCase();
  const rawPortraitUrl = settings.heroPortraitMedia?.url?.trim() ?? "";
  const showPortrait =
    rawPortraitUrl.length > 0 &&
    isValidHeroPortraitUrl(rawPortraitUrl) &&
    !portraitFailed;

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let revealed = false;

    const ctx = gsap.context(() => {
      const validMeta = metaRefs.current.filter(Boolean);

      gsap.set(marqueeWrapRef.current, { opacity: 0, y: 18, scale: 0.97 });
      if (portraitRef.current) {
        gsap.set(portraitRef.current, { opacity: 0, y: 28, scale: 0.96 });
      }
      gsap.set(validMeta, { opacity: 0, y: 14 });

      const playEntrance = () => {
        if (revealed) return;
        revealed = true;
        const tl = gsap.timeline();
        tl.to(marqueeWrapRef.current, {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.65,
          ease: "power3.out",
        });
        if (portraitRef.current) {
          tl.to(
            portraitRef.current,
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.7,
              ease: "power3.out",
            },
            "-=0.45",
          );
        }
        tl.to(
          validMeta,
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.08,
            ease: "power3.out",
          },
          "-=0.42",
        );
      };

      const onPreloaderDone = () => playEntrance();
      window.addEventListener("portfolio:preloader-done", onPreloaderDone);
      // Fast safety trigger on mobile so hero never waits awkwardly
      const fallback = window.setTimeout(playEntrance, 1200);

      return () => {
        window.removeEventListener("portfolio:preloader-done", onPreloaderDone);
        window.clearTimeout(fallback);
      };
    }, sectionRef);

    // Sticky-curtain depth recession driven directly by window scrollY
    // (avoids ScrollTrigger pin measurement glitches on position: sticky elements).
    let rafId = 0;
    const applyScrollDepth = () => {
      rafId = 0;
      const vh = Math.max(window.innerHeight, 1);
      const progress = Math.min(1, Math.max(0, window.scrollY / vh));

      if (recedeRef.current) {
        const scale = 1 - progress * 0.06; // 1 → 0.94
        const opacity = 1 - progress * 0.65; // 1 → 0.35
        const translateY = -progress * 40; // 0 → -40px
        recedeRef.current.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        recedeRef.current.style.opacity = opacity.toFixed(3);
      }

      if (ringRef.current) {
        const rotate = progress * 48;
        const ringScale = 1 + progress * 0.16;
        const ringOpacity = 0.3 - progress * 0.16;
        ringRef.current.style.transform = `translate3d(-50%, -50%, 0) rotate(${rotate.toFixed(2)}deg) scale(${ringScale.toFixed(3)})`;
        ringRef.current.style.opacity = ringOpacity.toFixed(3);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyScrollDepth);
      }
    };

    applyScrollDepth();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      ctx.revert();
    };
  }, []);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="sticky top-0 z-10 min-h-screen w-full overflow-hidden border-b border-[rgba(255,255,255,0.12)] bg-transparent"
    >
      {/* Semantic page H1 */}
      <h1 className="sr-only">{heroName}</h1>

      <div
        ref={recedeRef}
        className="relative flex min-h-screen w-full flex-col justify-between px-5 py-7 will-change-transform sm:px-6 lg:px-12"
      >

      {/* Subtle Blue ambient halo behind cutout */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_50%_54%,rgba(255,255,255,0.06),rgba(255,255,255,0.06)_40%,transparent_68%)]"
      />

      {/* Subtle scroll-rotating 3D geometric ring behind marquee */}
      <svg
        ref={ringRef}
        aria-hidden="true"
        viewBox="0 0 600 600"
        fill="none"
        className="pointer-events-none absolute left-1/2 top-1/2 z-[5] h-[58vw] max-h-[640px] w-[58vw] max-w-[640px] -translate-x-1/2 -translate-y-1/2 opacity-30 will-change-transform"
      >
        <circle cx="300" cy="300" r="245" stroke="rgba(255,255,255,0.35)" strokeWidth="0.8" strokeDasharray="10 14" />
        <ellipse cx="300" cy="300" rx="280" ry="120" stroke="rgba(255,255,255,0.06)" strokeWidth="0.9" transform="rotate(-18 300 300)" />
        <ellipse cx="300" cy="300" rx="270" ry="110" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" transform="rotate(24 300 300)" />
      </svg>

      {/* Top minimal metadata strip */}
      <div
        ref={(el) => {
          metaRefs.current[0] = el;
        }}
        className="relative z-30 flex flex-wrap items-center justify-between gap-4 editorial-index text-[#F5F0E6]/70"
      >
        <span>00 / {settings.location}</span>
        <div className="inline-flex items-center gap-2 text-white">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 rounded-full ${
              settings.availabilityActive
                ? "availability-dot bg-white"
                : "bg-[#F5F0E6]/40"
            }`}
          />
          <span>{settings.availabilityText}</span>
        </div>
      </div>

      {/* Giant single-line continuous infinite horizontal marquee (BEHIND cutout — z-10) */}
      <div
        ref={marqueeWrapRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 right-0 top-[52%] z-10 -translate-y-1/2 select-none overflow-hidden"
      >
        <div className="hero-marquee-track">
          {/* Two identical halves so translate3d(-50%) loops seamlessly */}
          <div className="flex shrink-0 items-center">
            {Array.from({ length: 4 }).map((_, idx) => (
              <span
                key={`a-${idx}`}
                className="font-display whitespace-nowrap pr-12 font-bold uppercase leading-none tracking-[0.02em] text-white"
                style={{ fontSize: "clamp(4.2rem, 15.5vw, 15rem)" }}
              >
                {heroName}
                <span className="ml-12 inline-block text-white/35">—</span>
              </span>
            ))}
          </div>
          <div className="flex shrink-0 items-center">
            {Array.from({ length: 4 }).map((_, idx) => (
              <span
                key={`b-${idx}`}
                className="font-display whitespace-nowrap pr-12 font-bold uppercase leading-none tracking-[0.02em] text-white"
                style={{ fontSize: "clamp(4.2rem, 15.5vw, 15rem)" }}
              >
                {heroName}
                <span className="ml-12 inline-block text-white/35">—</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom-centered portrait cutout (IN FRONT of marquee — z-20). Nothing rendered if empty/null. */}
      {showPortrait && (
        <div
          ref={portraitRef}
          className="pointer-events-none absolute bottom-0 left-1/2 z-20 flex h-[82vh] max-w-[92vw] -translate-x-1/2 items-end justify-center border-0 bg-transparent shadow-none will-change-transform md:h-[88vh]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={rawPortraitUrl}
            alt={settings.heroPortraitMedia?.alt ?? heroName}
            onError={() => setPortraitFailed(true)}
            className="pointer-events-none h-full w-auto max-w-[92vw] border-0 bg-transparent object-contain object-bottom shadow-none grayscale contrast-110"
          />
        </div>
      )}

      {/* Bottom metadata bar + minimal scroll down trigger */}
      <div
        ref={(el) => {
          metaRefs.current[1] = el;
        }}
        className="relative z-30 flex flex-col justify-between gap-5 border-t border-[rgba(255,255,255,0.12)] pt-5 md:flex-row md:items-end"
      >
        <p className="max-w-md editorial-index text-[10px] leading-[1.7] tracking-[0.13em] text-[#F5F0E6] sm:text-[11px]">
          {settings.heroSubtitle}
        </p>

        <a
          href="#explore-apps"
          onClick={(e) => {
            const target = document.getElementById("explore-apps");
            if (!target) return;
            e.preventDefault();
            target.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          data-cursor="link"
          aria-label="Scroll to App Automations section"
          className="group inline-flex flex-col items-center gap-1.5 self-start editorial-index text-[10px] tracking-[0.16em] text-white/80 transition-colors duration-150 hover:text-white md:self-auto"
        >
          <span>SCROLL</span>
          <span className="flex h-8 w-8 items-center justify-center border border-white/20 bg-white/[0.04] transition-colors duration-150 group-hover:border-white group-hover:bg-white group-hover:text-black">
            <ChevronDown
              className="scroll-bounce-cue h-4 w-4"
              aria-hidden="true"
            />
          </span>
        </a>

        <p className="editorial-index text-[10px] leading-[1.6] tracking-[0.13em] text-[#F5F0E6]/70 sm:text-[11px] md:text-right">
          {settings.roleLine}
        </p>
      </div>
      </div>
    </section>
  );
}
