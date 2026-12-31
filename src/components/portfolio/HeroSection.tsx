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
      className="sticky top-0 z-10 min-h-[100dvh] w-full overflow-hidden border-b border-[var(--border)] bg-[var(--bg)]"
    >
      {/* Semantic page H1 */}
      <h1 className="sr-only">{heroName}</h1>

      <div
        ref={recedeRef}
        className="relative flex min-h-[100dvh] w-full flex-col justify-between px-4 py-5 will-change-transform sm:px-6 sm:py-6 md:px-10 lg:px-12"
      >

      {/* Architectural hairline crosshair grid (no decorative gradients or glows) */}
      <svg
        ref={ringRef}
        aria-hidden="true"
        viewBox="0 0 600 600"
        fill="none"
        className="pointer-events-none absolute left-1/2 top-1/2 z-5 h-[54vw] max-h-[600px] w-[54vw] max-w-[600px] -translate-x-1/2 -translate-y-1/2 opacity-20 will-change-transform"
      >
        <circle cx="300" cy="300" r="245" stroke="var(--ring-stroke)" strokeWidth="0.75" strokeDasharray="6 12" />
        <line x1="300" y1="0" x2="300" y2="600" stroke="var(--ring-axis)" strokeWidth="0.75" />
        <line x1="0" y1="300" x2="600" y2="300" stroke="var(--ring-axis)" strokeWidth="0.75" />
      </svg>

      {/* Top minimal metadata strip */}
      <div
        ref={(el) => {
          metaRefs.current[0] = el;
        }}
        className="relative z-30 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4 editorial-index text-[var(--muted)]"
      >
        <span>00 / {settings.location}</span>
        <div className="inline-flex items-center gap-2 text-[var(--fg)]">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 rounded-[1px] ${
              settings.availabilityActive
                ? "availability-dot bg-[var(--fg)]"
                : "bg-[var(--fg-subtle)]"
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
          <div className="flex shrink-0 items-center">
            {Array.from({ length: 4 }).map((_, idx) => (
              <span
                key={`a-${idx}`}
                className="font-display whitespace-nowrap pr-8 font-bold uppercase leading-[0.95] tracking-[-0.045em] text-[var(--fg-cream)] sm:pr-12"
                style={{ fontSize: "clamp(2.8rem, 13.5vw, 13.5rem)" }}
              >
                {heroName}
                <span className="ml-8 inline-block text-[var(--border-strong)] sm:ml-12">/</span>
              </span>
            ))}
          </div>
          <div className="flex shrink-0 items-center">
            {Array.from({ length: 4 }).map((_, idx) => (
              <span
                key={`b-${idx}`}
                className="font-display whitespace-nowrap pr-8 font-bold uppercase leading-[0.95] tracking-[-0.045em] text-[var(--fg-cream)] sm:pr-12"
                style={{ fontSize: "clamp(2.8rem, 13.5vw, 13.5rem)" }}
              >
                {heroName}
                <span className="ml-8 inline-block text-[var(--border-strong)] sm:ml-12">/</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom-centered portrait cutout (IN FRONT of marquee — z-20). Nothing rendered if empty/null. */}
      {showPortrait && (
        <div
          ref={portraitRef}
          className="pointer-events-none absolute bottom-0 left-1/2 z-20 flex h-[66dvh] max-w-[94vw] -translate-x-1/2 items-end justify-center border-0 bg-transparent shadow-none will-change-transform sm:h-[76dvh] md:h-[86dvh]"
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
        className="relative z-30 flex flex-col justify-between gap-5 border-t border-[var(--border)] pt-5 md:flex-row md:items-end"
      >
        <p className="max-w-md editorial-index text-[11px] text-[var(--fg-cream)]">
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
          className="group inline-flex min-h-[44px] items-center gap-3 self-start rounded-xs border border-[var(--border)] bg-[var(--tint-base)] px-4 py-2 editorial-index text-[11px] text-[var(--fg)] transition-colors duration-150 hover:border-[var(--cta-bg)] hover:bg-[var(--cta-bg)] hover:text-[var(--cta-fg)] md:self-auto"
        >
          <span>SCROLL</span>
          <ChevronDown
            className="scroll-bounce-cue h-4 w-4"
            aria-hidden="true"
          />
        </a>

        <p className="editorial-index text-[11px] text-[var(--muted)] md:text-right">
          {settings.roleLine}
        </p>
      </div>
      </div>
    </section>
  );
}
