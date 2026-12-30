import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { StackDeck, StackLayer } from "@/components/StackDeck";
import { AboutSection } from "@/components/portfolio/AboutSection";
import { PageShell } from "@/components/portfolio/PageShell";
import { TiltSlab3D } from "@/components/portfolio/TiltSlab3D";
import { getPortfolioData } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "About — Umang Sharma",
  description:
    "Background, Vibe Coding + Systems Thinking philosophy, principles, and core stack of Umang Sharma.",
};

export const instant = false;

const PRINCIPLES = [
  {
    code: "01",
    title: "SYSTEMS FIRST",
    body: "Every project starts with explicit boundaries, failure modes, and data flow before a single component or workflow is wired.",
  },
  {
    code: "02",
    title: "VIBE CODING + RIGOR",
    body: "AI coding agents accelerate iteration — architecture reviews, strict validation, and security testing keep output production-grade.",
  },
  {
    code: "03",
    title: "SECURITY BY DEFAULT",
    body: "Least-privilege database roles, cryptographic webhook verification, strict CSP, and fail-closed guards built in from day one.",
  },
  {
    code: "04",
    title: "DIRECT OWNERSHIP",
    body: "Clear communication and end-to-end accountability from discovery and schema design through deployment and monitoring.",
  },
] as const;

export default async function AboutPage() {
  const hdrs = await headers();
  void hdrs.get("x-nonce");
  const data = await getPortfolioData();
  const stackMatrix = Array.from(
    new Set(data.projects.flatMap((p) => p.stackTags)),
  ).sort();

  return (
    <PageShell settings={data.settings}>
      <StackDeck>
      <StackLayer first zClass="z-10" bgClass="bg-transparent" centerContent>
        <div className="px-5 pt-16 pb-16 sm:px-8 lg:px-12 lg:pt-24">
          <div className="mx-auto max-w-[1440px]">
            <p className="editorial-index mb-3 text-[#E11D48]">
              ■ {data.settings.location}
            </p>
            <h1 className="font-display text-5xl font-bold uppercase text-[#F5F5F5] sm:text-7xl lg:text-8xl">
              ABOUT UMANG
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-[1.65] tracking-[0.01em] text-[#A1A1AA] md:text-base">
              {data.settings.roleLine}.
            </p>
          </div>
        </div>
      </StackLayer>

      <StackLayer zClass="z-20" bgClass="bg-[#050508]">
        <AboutSection settings={data.settings} />
      </StackLayer>

      {/* Principles Grid with 3D Hover Tilt Cards */}
      <StackLayer zClass="z-30" bgClass="bg-[#07070c]" centerContent>
      <section className="px-5 py-20 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1440px]">
          <p className="editorial-index mb-3 text-[#8A8A8A]">
            ■ OPERATING PRINCIPLES
          </p>
          <h2 className="font-display mb-10 text-4xl font-bold uppercase text-[#F5F5F5] sm:text-5xl">
            HOW I THINK &amp; SHIP
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRINCIPLES.map((p) => (
              <TiltSlab3D
                key={p.code}
                maxTilt={6}
                className="border border-[rgba(255,255,255,0.14)] bg-[#080B14]/80 p-7 backdrop-blur-sm"
              >
                <p className="editorial-index mb-4 text-[10px] text-[#E11D48]">
                  {p.code}
                </p>
                <h3 className="font-display mb-3 text-2xl font-bold uppercase text-[#F5F5F5]">
                  {p.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#A1A1AA]">
                  {p.body}
                </p>
              </TiltSlab3D>
            ))}
          </div>
        </div>
      </section>
      </StackLayer>

      {/* Tech Stack Matrix derived from actual project records */}
      <StackLayer zClass="z-40" bgClass="bg-[#05060c]" centerContent>
      <section className="border-b border-[rgba(255,255,255,0.12)] bg-transparent px-5 py-20 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1440px]">
          <p className="editorial-index mb-3 text-[#8A8A8A]">
            ■ STACK MATRIX
          </p>
          <h2 className="font-display mb-8 text-4xl font-bold uppercase text-[#F5F5F5] sm:text-5xl">
            TOOLS IN PRODUCTION
          </h2>
          <div className="flex flex-wrap gap-2">
            {stackMatrix.map((tech) => (
              <span
                key={tech}
                className="border border-[rgba(255,255,255,0.16)] bg-[#0A0E18]/80 px-4 py-2 editorial-index text-[10px] text-[#F5F5F5] transition-colors hover:border-[#E11D48]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-[rgba(255,255,255,0.12)] bg-transparent px-5 py-16 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-6">
          <p className="font-display text-3xl font-bold uppercase text-[#F5F5F5] sm:text-4xl">
            EXPLORE PRODUCTION BUILDS
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/work"
              data-cursor="link"
              className="btn-wipe btn-wipe-dark inline-flex items-center gap-2 px-6 py-3 editorial-index text-[11px]"
            >
              VIEW WORK
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/contact"
              data-cursor="link"
              className="btn-wipe btn-wipe-white inline-flex items-center gap-2 px-6 py-3 editorial-index text-[11px] font-medium"
            >
              START A PROJECT
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
      </StackLayer>
      </StackDeck>
    </PageShell>
  );
}
