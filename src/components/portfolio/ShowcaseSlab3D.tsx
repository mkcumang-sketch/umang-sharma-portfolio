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
      className="border-b border-[rgba(255,255,255,0.12)] bg-transparent px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
    >
      <div className="mx-auto max-w-[1440px]">
        <div ref={innerRef} className="will-change-transform">
          <TiltSlab3D
            maxTilt={4}
            className="grid grid-cols-1 overflow-hidden border border-[rgba(255,255,255,0.16)] bg-[#080B14]/75 backdrop-blur-md lg:grid-cols-12"
          >
            <div className="flex flex-col justify-between p-8 sm:p-12 lg:col-span-7">
              <div>
                <p className="editorial-index mb-4 text-[#E11D48]">
                  ■ {eyebrow}
                </p>
                <h2 className="font-display mb-5 text-4xl font-bold uppercase text-[#F5F5F5] sm:text-6xl">
                  {title}
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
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
            <div className="relative aspect-[16/10] w-full overflow-hidden border-t border-[rgba(255,255,255,0.12)] bg-[#030306] lg:col-span-5 lg:aspect-auto lg:border-l lg:border-t-0">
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
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(225, 29, 72,0.18),transparent_60%)]"
              />
            </div>
          </TiltSlab3D>
        </div>
      </div>
    </section>
  );
}
