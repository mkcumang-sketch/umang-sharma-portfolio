"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowUpRight, X } from "lucide-react";
import type { PortfolioProject } from "@/lib/portfolio-data";
import { SafeMediaImage } from "./SafeMediaImage";

function safeHref(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function WorkSection({ projects }: { projects: PortfolioProject[] }) {
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<PortfolioProject | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const drawerBackdropRef = useRef<HTMLDivElement>(null);

  // Drag-to-scroll momentum state (zero React re-renders)
  const dragStateRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    scrollLeft: 0,
  });

  const totalLabel = String(projects.length).padStart(2, "0");
  const featuredStrip = projects.filter((p) => p.featured);

  // Staggered entrance when expanding into full 3-column grid
  useEffect(() => {
    if (!showAll) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const cards = gridRef.current?.querySelectorAll("[data-grid-card]");
    if (!cards || cards.length === 0) return;
    const tween = gsap.fromTo(
      cards,
      { opacity: 0, y: 24 },
      {
        opacity: 1,
        y: 0,
        duration: 0.6,
        stagger: 0.055,
        ease: "power3.out",
      },
    );
    return () => {
      tween.kill();
    };
  }, [showAll]);

  // Smooth curtain slide + staggered inner content reveal for Case Study Drawer
  useEffect(() => {
    if (!selected) return;
    document.body.style.overflow = "hidden";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let ctx: gsap.Context | null = null;
    if (!reduced && drawerPanelRef.current) {
      ctx = gsap.context(() => {
        gsap.fromTo(
          drawerBackdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.25, ease: "power2.out" },
        );
        gsap.fromTo(
          drawerPanelRef.current,
          { xPercent: 100 },
          { xPercent: 0, duration: 0.45, ease: "power4.out" },
        );
        const sections =
          drawerPanelRef.current?.querySelectorAll("[data-drawer-item]");
        if (sections && sections.length > 0) {
          gsap.fromTo(
            sections,
            { opacity: 0, y: 16 },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              stagger: 0.055,
              delay: 0.14,
              ease: "power3.out",
            },
          );
        }
      });
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
      ctx?.revert();
    };
  }, [selected]);

  // Desktop drag-to-scroll handlers
  function onStripPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const el = stripRef.current;
    if (!el || e.pointerType === "touch") return;
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
    };
  }

  function onStripPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = stripRef.current;
    const state = dragStateRef.current;
    if (!el || !state.active) return;
    const x = e.pageX - el.offsetLeft;
    const walk = (x - state.startX) * 1.15;
    if (Math.abs(walk) > 6) {
      state.moved = true;
    }
    el.scrollLeft = state.scrollLeft - walk;
  }

  function onStripPointerUp() {
    dragStateRef.current.active = false;
    window.setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 50);
  }

  function openProject(project: PortfolioProject) {
    if (dragStateRef.current.moved) return;
    setSelected(project);
  }

  return (
    <section
      id="work"
      className="w-full border-b border-[rgba(255,255,255,0.12)] bg-transparent px-5 py-20 sm:px-8 lg:px-12 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px]">
        <div
          data-reveal
          className="mb-12 flex flex-col justify-between gap-4 border-b border-[rgba(255,255,255,0.12)] pb-6 sm:flex-row sm:items-end"
        >
          <div>
            <p className="editorial-index mb-3 text-[#8A8A8A]">
              ■ 02 / SELECTED WORK
            </p>
            <h2 className="font-display text-4xl font-bold uppercase text-[#F5F5F5] sm:text-6xl">
              PRODUCTION SYSTEMS
            </h2>
          </div>
          <p className="editorial-index text-[#8A8A8A]">
            {showAll ? `ALL ${totalLabel} BUILDS` : `DRAG STRIP · ${totalLabel} BUILDS`}
          </p>
        </div>

        {/* Horizontal drag strip vs expanded 3-column editorial grid */}
        {!showAll ? (
          <div
            ref={stripRef}
            onPointerDown={onStripPointerDown}
            onPointerMove={onStripPointerMove}
            onPointerUp={onStripPointerUp}
            onPointerLeave={onStripPointerUp}
            className="no-scrollbar -mx-5 flex cursor-grab gap-2.5 overflow-x-auto px-5 pb-4 active:cursor-grabbing sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0"
          >
            {featuredStrip.map((project) => (
              <button
                key={project.id}
                type="button"
                data-cursor="view"
                onClick={() => openProject(project)}
                className="group relative flex w-[280px] shrink-0 cursor-pointer flex-col justify-between border border-white/10 bg-[#07090F] text-left transition-all duration-300 ease-out hover:scale-[1.02] hover:border-[#E11D48] sm:w-[330px] lg:w-[360px]"
              >
                <div className="editorial-frame relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden border-b border-[rgba(255,255,255,0.12)]">
                  {project.coverMediaUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.coverMediaUrl}
                      alt={project.coverMediaAlt}
                      className="h-full w-full object-cover object-center grayscale contrast-110 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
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
                  <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between bg-gradient-to-t from-black/80 via-transparent to-black/45 p-5">
                    <div className="flex items-center justify-between editorial-index text-[10px] text-[#F5F5F5]/80">
                      <span>
                        {project.indexLabel} / {totalLabel}
                      </span>
                      <span>{project.status.replace("_", " ")}</span>
                    </div>
                    <div>
                      <span className="font-display block text-2xl font-bold uppercase text-[#F5F5F5] sm:text-3xl">
                        {project.title}
                      </span>
                      <span className="editorial-index mt-1 block text-[9px] text-[#F5F0E6]/70">
                        {project.slotCode}
                      </span>
                    </div>
                  </div>

                  {/* Image-wipe hover overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 flex translate-y-full items-center justify-center bg-[#FFFFFF]/95 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0"
                  >
                    <span className="inline-flex items-center gap-2 editorial-index text-[11px] font-medium text-[#050505]">
                      VIEW CASE STUDY
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="editorial-index mb-2 text-[10px] text-[#8A8A8A]">
                      {project.category}
                    </p>
                    <p className="text-sm leading-relaxed text-[#F5F5F5]/90">
                      {project.summary}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[rgba(255,255,255,0.12)] pt-3 editorial-index text-[10px] text-[#F5F5F5]">
                    <span>CASE STUDY</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div ref={gridRef} className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <button
                key={project.id}
                type="button"
                data-grid-card
                data-cursor="view"
                onClick={() => openProject(project)}
                className="group relative flex cursor-pointer flex-col justify-between border border-[rgba(255,255,255,0.12)] bg-[#0E0E0E] text-left transition-colors duration-300 hover:border-[#FFFFFF]"
              >
                <div className="editorial-frame relative flex aspect-[4/3] w-full flex-col justify-between overflow-hidden border-b border-[rgba(255,255,255,0.12)]">
                  {project.coverMediaUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.coverMediaUrl}
                      alt={project.coverMediaAlt}
                      className="h-full w-full object-cover object-center grayscale contrast-110 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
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
                  <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between bg-gradient-to-t from-black/80 via-transparent to-black/45 p-5">
                    <div className="flex items-center justify-between editorial-index text-[10px] text-[#F5F5F5]/80">
                      <span>
                        {project.indexLabel} / {totalLabel}
                      </span>
                      <span>{project.status.replace("_", " ")}</span>
                    </div>
                    <span className="font-display text-2xl font-bold uppercase text-[#F5F5F5]">
                      {project.title}
                    </span>
                  </div>

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 flex translate-y-full items-center justify-center bg-[#FFFFFF]/95 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0"
                  >
                    <span className="inline-flex items-center gap-2 editorial-index text-[11px] font-medium text-[#050505]">
                      VIEW CASE STUDY
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="editorial-index mb-2 text-[10px] text-[#8A8A8A]">
                      {project.category}
                    </p>
                    <p className="text-sm leading-relaxed text-[#F5F5F5]/90">
                      {project.summary}
                    </p>
                    {project.note && (
                      <p className="mt-2 editorial-index text-[9px] text-[#8A8A8A]">
                        * {project.note}
                      </p>
                    )}
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[rgba(255,255,255,0.12)] pt-3 editorial-index text-[10px] text-[#F5F5F5]">
                    <span>INSPECT BUILD</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="mt-12 flex justify-center">
          <button
            type="button"
            data-cursor="link"
            onClick={() => setShowAll((prev) => !prev)}
            className="btn-wipe btn-wipe-dark cursor-pointer px-8 py-4 editorial-index text-[11px]"
          >
            {showAll ? "COLLAPSE TO STRIP" : `SEE ALL WORKS (${projects.length})`}
          </button>
        </div>
      </div>

      {/* Slide-over Case Study Drawer */}
      {selected && (
        <div
          ref={drawerBackdropRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-study-title"
          className="fixed inset-0 z-[80] flex justify-end bg-black/80"
          onClick={() => setSelected(null)}
        >
          <div
            ref={drawerPanelRef}
            className="relative flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-[rgba(255,255,255,0.2)] bg-[#050505] p-6 will-change-transform sm:p-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              data-drawer-item
              className="mb-8 flex items-start justify-between gap-4 border-b border-[rgba(255,255,255,0.12)] pb-6"
            >
              <div>
                <p className="editorial-index mb-2 text-[10px] text-[#8A8A8A]">
                  {selected.indexLabel} / {totalLabel} · {selected.category} ·{" "}
                  {selected.status.replace("_", " ")}
                </p>
                <h3
                  id="case-study-title"
                  className="font-display text-4xl font-bold uppercase text-[#F5F5F5] sm:text-5xl"
                >
                  {selected.title}
                </h3>
              </div>
              <button
                type="button"
                data-cursor="link"
                onClick={() => setSelected(null)}
                aria-label="Close case study drawer"
                className="btn-wipe btn-wipe-dark flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selected.note && (
              <div
                data-drawer-item
                className="mb-6 border border-[rgba(255,255,255,0.2)] bg-[#0E0E0E] p-4 editorial-index text-[10px] text-[#F5F5F5]"
              >
                NOTE: {selected.note}
              </div>
            )}

            {/* Cover & ordered Gallery Media inside Case Study Drawer */}
            {(selected.coverMediaUrl || selected.galleryMedia.length > 0) && (
              <div data-drawer-item className="mb-8 space-y-3">
                {selected.coverMediaUrl && (
                  <div className="aspect-[16/10] w-full overflow-hidden border border-[rgba(255,255,255,0.14)] bg-[#0E0E0E]">
                    <SafeMediaImage
                      src={selected.coverMediaUrl}
                      alt={selected.coverMediaAlt}
                      className="h-full w-full object-cover object-center grayscale contrast-110"
                      fallbackLabel={selected.slotCode}
                      fallbackTitle={selected.title}
                    />
                  </div>
                )}
                {selected.galleryMedia.length > 0 && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {selected.galleryMedia.map((img, i) => (
                      <div
                        key={`${img.url}-${i}`}
                        className="aspect-[16/10] w-full overflow-hidden border border-[rgba(255,255,255,0.12)] bg-[#0E0E0E]"
                      >
                        <SafeMediaImage
                          src={img.url}
                          alt={img.alt}
                          className="h-full w-full object-cover object-center grayscale contrast-110 transition-all duration-300 hover:grayscale-0"
                          fallbackLabel={`GALLERY / ${String(i + 1).padStart(2, "0")}`}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="divide-y divide-[rgba(255,255,255,0.12)]">
              {[
                { label: "PROBLEM", body: selected.problem },
                { label: "SOLUTION", body: selected.solution },
                { label: "ARCHITECTURE", body: selected.architecture },
                { label: "CONTRIBUTION", body: selected.contribution },
              ].map((block, idx) => (
                <div key={block.label} data-drawer-item className="py-6 first:pt-0">
                  <h4 className="editorial-index mb-2 text-[10px] text-[#8A8A8A]">
                    ■ {String(idx + 1).padStart(2, "0")} / {block.label}
                  </h4>
                  <p
                    className={`whitespace-pre-line leading-relaxed text-[#F5F5F5] ${
                      block.label === "SOLUTION" && block.body.includes("\n")
                        ? "font-mono-label text-xs sm:text-[13px] tracking-[0.01em]"
                        : "text-sm sm:text-base"
                    }`}
                  >
                    {block.body}
                  </p>
                </div>
              ))}

              <div data-drawer-item className="py-6">
                <h4 className="editorial-index mb-3 text-[10px] text-[#8A8A8A]">
                  ■ 05 / STACK
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selected.stackTags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-[rgba(255,255,255,0.2)] bg-[#0E0E0E] px-3 py-1 editorial-index text-[10px] text-[#F5F5F5]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div
              data-drawer-item
              className="mt-8 flex flex-wrap gap-3 border-t border-[rgba(255,255,255,0.12)] pt-6"
            >
              <Link
                href={`/work/${encodeURIComponent(selected.slug)}`}
                data-cursor="link"
                onClick={() => setSelected(null)}
                className="btn-wipe btn-wipe-dark inline-flex items-center gap-2 px-5 py-3 editorial-index text-[11px]"
              >
                FULL PAGE
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              {safeHref(selected.liveUrl) && (
                <a
                  href={safeHref(selected.liveUrl)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="link"
                  className="btn-wipe btn-wipe-white inline-flex items-center gap-2 px-5 py-3 editorial-index text-[11px] font-medium"
                >
                  LIVE SITE
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {selected.additionalUrls.map((extra) => {
                const url = safeHref(extra.url);
                if (!url) return null;
                return (
                  <a
                    key={extra.url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="link"
                    className="btn-wipe btn-wipe-dark inline-flex items-center gap-2 px-5 py-3 editorial-index text-[11px]"
                  >
                    {extra.label}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                );
              })}
              {safeHref(selected.repoUrl) && (
                <a
                  href={safeHref(selected.repoUrl)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="link"
                  className="btn-wipe btn-wipe-dark inline-flex items-center gap-2 px-5 py-3 editorial-index text-[11px]"
                >
                  REPOSITORY
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {!safeHref(selected.liveUrl) && !safeHref(selected.repoUrl) && (
                <span className="editorial-index text-[10px] text-[#8A8A8A]">
                  PRIVATE / INTERNAL DEPLOYMENT
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
