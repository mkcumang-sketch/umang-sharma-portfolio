"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PortfolioProject } from "@/lib/portfolio-data";
import { ShowcaseSlab3D } from "./ShowcaseSlab3D";
import { TiltSlab3D } from "./TiltSlab3D";

type CategoryFilter =
  | "ALL"
  | "SYSTEMS"
  | "AUTOMATION"
  | "COMMERCE"
  | "WEB_APPS";

const FILTERS: Array<{ id: CategoryFilter; label: string }> = [
  { id: "ALL", label: "ALL" },
  { id: "SYSTEMS", label: "SYSTEMS" },
  { id: "AUTOMATION", label: "AUTOMATION" },
  { id: "COMMERCE", label: "E-COMMERCE" },
  { id: "WEB_APPS", label: "WEB APPS" },
];

function matchesCategory(project: PortfolioProject, filter: CategoryFilter): boolean {
  if (filter === "ALL") return true;
  const hay = `${project.category} ${project.summary} ${project.stackTags.join(" ")}`.toLowerCase();
  if (filter === "AUTOMATION") {
    return hay.includes("n8n") || hay.includes("automation") || hay.includes("webhook") || hay.includes("workflow");
  }
  if (filter === "COMMERCE") {
    return hay.includes("shopify") || hay.includes("commerce") || hay.includes("storefront") || hay.includes("liquid");
  }
  if (filter === "SYSTEMS") {
    return hay.includes("warehouse") || hay.includes("compliance") || hay.includes("security") || hay.includes("infrastructure") || hay.includes("crm");
  }
  return hay.includes("web") || hay.includes("react") || hay.includes("next.js") || hay.includes("platform") || hay.includes("real estate");
}

export function WorkGridClient({ projects }: { projects: PortfolioProject[] }) {
  const [filter, setFilter] = useState<CategoryFilter>("ALL");

  const filtered = projects.filter((p) => matchesCategory(p, filter));
  const totalLabel = String(projects.length).padStart(2, "0");
  const lead = filtered.at(0) ?? projects.at(0);

  return (
    <div className="bg-transparent">
      <section className="px-5 pt-16 pb-8 sm:px-8 lg:px-12 lg:pt-24">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col justify-between gap-6 border-b border-[rgba(255,255,255,0.12)] pb-8 lg:flex-row lg:items-end">
            <div>
              <p className="editorial-index mb-3 text-[#E11D48]">
                ■ WORK / ARCHIVE
              </p>
              <h1 className="font-display text-5xl font-bold uppercase text-[#F5F5F5] sm:text-7xl lg:text-8xl">
                SELECTED SYSTEMS
              </h1>
            </div>

            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filter projects by category"
            >
              {FILTERS.map((f) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    aria-pressed={active}
                    className={`cursor-pointer border px-4 py-2 editorial-index text-[10px] transition-all duration-200 ${
                      active
                        ? "border-[#FFFFFF] bg-[#FFFFFF] text-[#050505]"
                        : "border-[rgba(255,255,255,0.18)] bg-[#080B14]/70 text-[#8A8A8A] hover:border-[#E11D48] hover:text-[#F5F5F5]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {lead && (
        <ShowcaseSlab3D
          eyebrow={`FEATURED · ${lead.category}`}
          title={lead.title}
          description={lead.summary}
          href={`/work/${encodeURIComponent(lead.slug)}`}
          ctaLabel="OPEN FULL CASE STUDY"
          imageUrl={lead.coverMediaUrl}
          imageAlt={lead.coverMediaAlt}
        />
      )}

      <section className="px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-[1440px]">
          <p className="editorial-index mb-6 text-[#8A8A8A]">
            SHOWING {filtered.length} OF {projects.length} BUILDS
          </p>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((project) => (
              <TiltSlab3D
                key={project.id}
                maxTilt={5}
                className="flex flex-col border border-[rgba(255,255,255,0.14)] bg-[#080B14]/80 backdrop-blur-sm transition-colors duration-300 hover:border-[#FFFFFF]"
              >
                <Link
                  href={`/work/${encodeURIComponent(project.slug)}`}
                  data-cursor="view"
                  className="group flex flex-1 flex-col"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[rgba(255,255,255,0.12)] bg-[#030306]">
                    {project.coverMediaUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={project.coverMediaUrl}
                        alt={project.coverMediaAlt}
                        className="h-full w-full object-cover object-center grayscale contrast-110 transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    )}
                    {project.coverVideoUrl && (
                      <video
                        src={project.coverVideoUrl}
                        playsInline
                        muted
                        loop
                        autoPlay
                        preload="metadata"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 grayscale transition-opacity duration-300 group-hover:opacity-100"
                      />
                    )}
                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black/80 via-transparent to-black/40 p-4">
                      <div className="flex items-center justify-between editorial-index text-[10px] text-[#F5F5F5]/85">
                        <span>
                          {project.indexLabel} / {totalLabel}
                        </span>
                        <span className="border border-[rgba(255,255,255,0.28)] bg-black/50 px-2 py-0.5 text-[9px]">
                          {project.status.replace("_", " ")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="editorial-index mb-2 text-[10px] text-[#E11D48]">
                        {project.category}
                      </p>
                      <h2 className="font-display mb-3 text-2xl font-bold uppercase text-[#F5F5F5]">
                        {project.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-[#A1A1AA]">
                        {project.summary}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-[rgba(255,255,255,0.12)] pt-4 editorial-index text-[10px] text-[#F5F5F5]">
                      <span>OPEN CASE STUDY</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </Link>
              </TiltSlab3D>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
