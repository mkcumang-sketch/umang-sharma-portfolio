"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { PortfolioSettings } from "@/lib/portfolio-data";
import { SafeMediaImage } from "./SafeMediaImage";

gsap.registerPlugin(ScrollTrigger);

export function AboutSection({ settings }: { settings: PortfolioSettings }) {
  const sectionRef = useRef<HTMLElement>(null);
  const curtainHeaderRef = useRef<HTMLDivElement>(null);
  const manifestoRef = useRef<HTMLHeadingElement>(null);
  const frameRefs = useRef<Array<HTMLDivElement | null>>([]);
  const workflowRef = useRef<HTMLOListElement>(null);

  const manifestoWords = settings.aboutManifesto.split(/\s+/);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      return;
    }

    const ctx = gsap.context(() => {
      // Subtle curtain rise entrance on the opening header band
      if (curtainHeaderRef.current) {
        gsap.fromTo(
          curtainHeaderRef.current,
          { y: 28, opacity: 0.45 },
          {
            y: 0,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 95%",
              end: "top 40%",
              scrub: 0.5,
            },
          },
        );
      }

      // Progressive scroll-linked word opacity reveal on manifesto
      const words = manifestoRef.current?.querySelectorAll("[data-word]");
      if (words && words.length > 0) {
        gsap.fromTo(
          words,
          { opacity: 0.18 },
          {
            opacity: 1,
            stagger: 0.06,
            ease: "none",
            scrollTrigger: {
              trigger: manifestoRef.current,
              start: "top 82%",
              end: "bottom 42%",
              scrub: 0.6,
            },
          },
        );
      }

      // Alternating editorial clip-path frame reveals
      frameRefs.current.filter(Boolean).forEach((frame) => {
        gsap.fromTo(
          frame,
          { clipPath: "inset(100% 0% 0% 0%)", opacity: 0.7 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            opacity: 1,
            duration: 0.95,
            ease: "power4.out",
            scrollTrigger: {
              trigger: frame,
              start: "top 85%",
              once: true,
            },
          },
        );
      });

      // Staggered workflow pipeline reveals
      const stepItems = workflowRef.current?.querySelectorAll("[data-step]");
      if (stepItems && stepItems.length > 0) {
        gsap.fromTo(
          stepItems,
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.07,
            ease: "power3.out",
            scrollTrigger: {
              trigger: workflowRef.current,
              start: "top 88%",
              once: true,
            },
          },
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="min-h-[100dvh] w-full bg-transparent px-4 py-16 sm:px-6 sm:py-20 md:px-10 lg:px-12 lg:py-32"
    >
      <div className="mx-auto max-w-360">
        {/* Top manifesto split with progressive word opacity scrub */}
        <div
          ref={curtainHeaderRef}
          className="grid grid-cols-1 gap-8 border-b border-[var(--border)] pb-16 will-change-transform lg:grid-cols-12"
        >
          <div className="lg:col-span-3">
            <span className="editorial-index text-[var(--fg)]">
              ■ 01 / ABOUT
            </span>
          </div>
          <div className="lg:col-span-9">
            <h2
              ref={manifestoRef}
              className="display-heading font-bold uppercase text-[var(--fg-cream)]"
            >
              {manifestoWords.map((word, index) => (
                <span
                  key={`${word}-${index}`}
                  data-word
                  className="mr-[0.22em] inline-block will-change-transform"
                >
                  {word}
                </span>
              ))}
            </h2>
          </div>
        </div>

        {/* Alternating split 1 */}
        <div className="grid grid-cols-1 gap-10 border-b border-[var(--border)] py-16 lg:grid-cols-12 lg:items-center lg:py-24">
          <div className="border-l-2 border-[var(--fg)] pl-5 lg:col-span-6 lg:pl-8 lg:pr-12">
            <p className="editorial-index mb-4 text-[var(--fg)]">
              01.A / PRACTICE
            </p>
            <h3 className="font-display mb-5 text-3xl font-bold uppercase leading-[1.08] text-[var(--fg)] sm:text-4xl">
              {settings.aboutSplitOneTitle}
            </h3>
            <p className="max-w-xl text-[15px] leading-[1.6] text-[var(--muted)] md:text-base">
              {settings.aboutSplitOneBody}
            </p>
          </div>
          <div className="lg:col-span-6">
            <div
              ref={(el) => {
                frameRefs.current[0] = el;
              }}
              className="mx-auto aspect-[4/5] w-full max-w-[460px] overflow-hidden border border-[var(--border)] bg-[var(--surface)] will-change-transform"
            >
              <SafeMediaImage
                src={settings.aboutFrame1Media?.url}
                alt={settings.aboutFrame1Media?.alt ?? "Systems and operations"}
                className="h-full w-full object-cover object-center grayscale contrast-110 transition-all duration-500 hover:contrast-125"
                fallbackLabel="FRAME / 01"
                fallbackTitle="SYSTEMS & OPS"
                fallbackFooter={settings.location}
              />
            </div>
          </div>
        </div>

        {/* Alternating split 2 */}
        <div className="grid grid-cols-1 gap-10 border-b border-[var(--border)] py-16 lg:grid-cols-12 lg:items-center lg:py-24">
          <div className="order-2 lg:order-1 lg:col-span-6">
            <div
              ref={(el) => {
                frameRefs.current[1] = el;
              }}
              className="mx-auto aspect-[4/5] w-full max-w-[460px] overflow-hidden border border-[var(--border)] bg-[var(--surface)] will-change-transform"
            >
              <SafeMediaImage
                src={settings.aboutFrame2Media?.url}
                alt={settings.aboutFrame2Media?.alt ?? "Automation and security"}
                className="h-full w-full object-cover object-center grayscale contrast-110 transition-all duration-500 hover:contrast-125"
                fallbackLabel="FRAME / 02"
                fallbackTitle="AUTOMATION & SECURITY"
                fallbackFooter="OWASP ASVS / ZERO-TRUST"
              />
            </div>
          </div>
          <div className="order-1 border-l-2 border-[var(--fg)] pl-5 lg:order-2 lg:col-span-6 lg:pl-8">
            <p className="editorial-index mb-4 text-[var(--fg)]">
              01.B / PRINCIPLES
            </p>
            <h3 className="font-display mb-6 text-3xl font-bold uppercase leading-[1.08] text-[var(--fg)] sm:text-4xl">
              {settings.aboutSplitTwoTitle}
            </h3>
            <ul className="space-y-4">
              {settings.aboutSplitTwoBullets.map((bullet, i) => (
                <li
                  key={bullet}
                  className="flex items-start gap-3 text-[15px] leading-[1.65] text-[var(--fg-cream)] md:text-base"
                >
                  <span
                    aria-hidden="true"
                    className="mt-2 inline-block h-2 w-2 shrink-0 bg-[var(--fg)]"
                  />
                  <span>
                    <span className="editorial-index mr-2 text-[var(--fg)]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {bullet}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Workflow strip */}
        <div className="pt-12">
          <p className="editorial-index mb-5 text-[var(--fg)]">
            01.C / WORKFLOW PIPELINE
          </p>
            <ol
            ref={workflowRef}
            className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-[3px] border border-[var(--border)] bg-[var(--surface)] p-6"
          >
            {settings.workflowSteps.map((step, index) => (
              <li
                key={step}
                data-step
                className="flex items-center gap-3 editorial-index text-[11px] text-[var(--fg-cream)]"
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 bg-[var(--fg)]"
                />
                <span>{step}</span>
                {index < settings.workflowSteps.length - 1 && (
                  <span aria-hidden="true" className="ml-2 text-[var(--fg-subtle)]">
                    →
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
