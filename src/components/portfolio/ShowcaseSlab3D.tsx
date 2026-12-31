"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { TiltSlab3D } from "./TiltSlab3D";

/**
 * Scroll-driven 3D perspective glass slab that tilts smoothly in 3D space as the
 * user scrolls past and reacts to pointer specular sheen on hover.
 */
export function ShowcaseSlab3D({
  eyebrow,
  title,
  description,
  href,
  ctaLabel,
  imageUrl,
  imageAlt,
}: {
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
  imageUrl?: string | null;
  imageAlt?: string;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const outer = outerRef.current;
      const inner = innerRef.current;
      if (!outer || !inner) return;

      const rect = outer.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = Math.min(
        1,
        Math.max(0, (vh - rect.top) / (vh + rect.height)),
      );
      const rotX = (0.5 - progress) * 14;
      const scale = 0.96 + Math.sin(progress * Math.PI) * 0.04;
      inner.style.transform = `perspective(1200px) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section
      ref={outerRef}
      className="border-b border-[var(--border)] bg-transparent px-4 py-16 sm:px-6 sm:py-20 md:px-10 lg:px-12 lg:py-28"
    >
      <div className="mx-auto max-w-360">
        <div ref={innerRef} className="will-change-transform">
          <TiltSlab3D
            maxTilt={4}
            className="grid grid-cols-1 overflow-hidden border border-[var(--border-medium)] bg-[var(--surface)]/95 lg:grid-cols-12"
          >
            <div className="flex min-w-0 flex-col justify-between p-5 sm:p-8 md:p-12 lg:col-span-7">
              <div>
                <p className="editorial-index mb-4 text-[var(--fg)]">
                  ■ {eyebrow}
                </p>
                <h2 className="font-display mb-5 text-[clamp(1.9rem,6vw,3.75rem)] font-bold uppercase text-[var(--fg)]">
                  {title}
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                  {description}
                </p>
              </div>
              <div className="mt-10">
                <Link
                  href={href}
                  data-cursor="link"
                  className="btn-wipe btn-wipe-white inline-flex items-center gap-2 px-6 py-3.5 editorial-index text-[11px] font-medium"
                >
                  {ctaLabel}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
            <div className="relative aspect-[16/10] w-full overflow-hidden border-t border-[var(--border)] bg-[var(--bg)] lg:col-span-5 lg:aspect-auto lg:border-l lg:border-t-0">
              {imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt={imageAlt ?? title}
                  className="h-full w-full object-cover object-center grayscale contrast-115 opacity-85"
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.06),transparent_60%)]"
              />
            </div>
          </TiltSlab3D>
        </div>
      </div>
    </section>
  );
}
