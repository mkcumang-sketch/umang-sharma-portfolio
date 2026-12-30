"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

export function StatementFlip() {
  const sectionRef = useRef<HTMLElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      // Dramatic dark -> pure white horizontal wipe reveal
      gsap.fromTo(
        surfaceRef.current,
        { clipPath: "inset(0% 50% 0% 50%)" },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 88%",
            end: "top 30%",
            scrub: 0.4,
          },
        },
      );

      gsap.fromTo(
        copyRef.current,
        { opacity: 0, y: 28 },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          ease: "power4.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 55%",
            once: true,
          },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden border-b border-[rgba(0,0,0,0.12)] bg-[#050505]"
    >
      <div
        ref={surfaceRef}
        className="flex min-h-[82svh] items-center justify-center bg-[#FFFFFF] px-5 py-24 text-[#050505] will-change-transform sm:px-8 lg:px-12"
      >
        <div
          ref={copyRef}
          className="mx-auto flex max-w-5xl flex-col items-center text-center"
        >
          <p className="editorial-index mb-8 text-[#555555]">
            ■ 04 / BUILT TO LAST
          </p>
          <h2
            className="font-display mb-10 font-bold uppercase text-[#050505]"
            style={{
              fontSize: "clamp(2.8rem, 7.2vw, 6.2rem)",
              lineHeight: 0.88,
              letterSpacing: "-0.04em",
            }}
          >
            SIMPLE INTERFACES.
            <br />
            EXPLICIT ARCHITECTURE.
            <br />
            REAL OPERATIONS.
          </h2>
          <p className="mb-12 max-w-xl text-sm leading-relaxed text-[#050505]/70 sm:text-base">
            If your workflow, storefront, or internal platform needs reliable
            engineering without bloat or guesswork, let&apos;s scope the system cleanly.
          </p>
          <Link
            href="/contact"
            data-cursor="link"
            className="btn-wipe btn-wipe-black inline-flex items-center gap-2 px-8 py-4 editorial-index text-[11px] font-medium"
          >
            START A PROJECT
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
