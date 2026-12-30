"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftX: number;
  alpha: number;
  phase: number;
}

/**
 * Global PS5-inspired dark obsidian ambient backdrop.
 * Pure CSS volumetric ribbons + lightweight HTML5 <canvas> micro-dust (~44 particles).
 * Automatically pauses when tab is hidden or `prefers-reduced-motion` is enabled.
 */
export function AmbientBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ribbonsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Subtle scroll-linked parallax on volumetric light ribbons (GPU translate3d only)
    let scrollRaf = 0;
    const onScroll = () => {
      if (reduced || !ribbonsRef.current) return;
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = 0;
        if (!ribbonsRef.current) return;
        const offset = Math.min(180, window.scrollY * 0.08);
        ribbonsRef.current.style.transform = `translate3d(0, ${-offset}px, 0)`;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const canvas = canvasRef.current;
    if (!canvas || reduced) {
      return () => {
        window.removeEventListener("scroll", onScroll);
        if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      };
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return () => {
        window.removeEventListener("scroll", onScroll);
        if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      };
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const PARTICLE_COUNT = 44;
    const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.4,
      speedY: 0.14 + Math.random() * 0.34,
      driftX: (Math.random() - 0.5) * 0.18,
      alpha: 0.14 + Math.random() * 0.36,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let running = !document.hidden;

    const tick = (time: number) => {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.y -= p.speedY;
        p.x += p.driftX + Math.sin(time * 0.0005 + p.phase) * 0.08;

        if (p.y < -6) {
          p.y = height + 6;
          p.x = Math.random() * width;
        }
        if (p.x < -6) p.x = width + 6;
        if (p.x > width + 6) p.x = -6;

        const twinkle = 0.75 + Math.sin(time * 0.0012 + p.phase) * 0.25;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 240, 230, ${(p.alpha * twinkle).toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        running = false;
        if (rafId) window.cancelAnimationFrame(rafId);
      } else {
        running = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    if (running) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[linear-gradient(180deg,#030306_0%,#070a14_48%,#030306_100%)]"
    >
      {/* Slow-drifting volumetric auroral light ribbons (PS5 dark aesthetic) */}
      <div ref={ribbonsRef} className="absolute inset-0 will-change-transform">
        <div className="ps5-ribbon ps5-ribbon-blue" />
        <div className="ps5-ribbon ps5-ribbon-cyan" />
        <div className="ps5-ribbon ps5-ribbon-white" />
      </div>

      {/* Subtle floating micro-dust particles */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-80" />

      {/* Architectural micro dot-grid overlay */}
      <div className="ps5-dot-grid absolute inset-0" />
    </div>
  );
}
