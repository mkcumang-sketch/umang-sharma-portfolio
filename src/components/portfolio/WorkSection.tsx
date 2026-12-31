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
      className="w-full border-b border-[var(--border)] bg-transparent px-4 py-16 sm:px-6 sm:py-20 md:px-10 lg:px-12 lg:py-32"
    >
      <div className="mx-auto max-w-360">
        <div
          data-reveal
          className="mb-12 flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end"
        >
          <div>
            <p className="editorial-index mb-3 text-[var(--muted)]">
              ■ 02 / SELECTED WORK
            </p>
            <h2 className="font-display text-4xl font-bold uppercase text-[var(--fg)] sm:text-6xl">
              PRODUCTION SYSTEMS
            </h2>
          </div>
          <p className="editorial-index text-[var(--muted)]">
            {showAll ? `ALL ${totalLabel} BUILDS` : `FEATURED · ${totalLabel} BUILDS`}
          </p>
        </div>

        {/* Responsive featured grid (zero horizontal sliding) vs expanded 3-column grid */}
        {!showAll ? (
          <div
            ref={stripRef}
            onPointerDown={onStripPointerDown}
            onPointerMove={onStripPointerMove}
            onPointerUp={onStripPointerUp}
            onPointerLeave={onStripPointerUp}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            {featuredStrip.map((project) => (
              <button
                key={project.id}
                type="button"
                data-cursor="view"
                onClick={() => openProject(project)}
                className="group relative flex w-full min-w-0 cursor-pointer flex-col justify-between border border-[var(--border)] bg-[var(--surface)] text-left transition-all duration-300 ease-out hover:border-[var(--fg)]"
              >
                <div className="editorial-frame relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden border-b border-[var(--border)]">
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
                    className="pointer-events-none absolute inset-0 z-20 flex translate-y-full items-center justify-center bg-[var(--cta-bg)]/95 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0"
                  >
                    <span className="inline-flex items-center gap-2 editorial-index text-[11px] font-medium text-[var(--cta-fg)]">
                      VIEW CASE STUDY
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="editorial-index mb-2 text-[10px] text-[var(--muted)]">
                      {project.category}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--fg-soft)]">
                      {project.summary}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-3 editorial-index text-[10px] text-[var(--fg)]">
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
                className="group relative flex cursor-pointer flex-col justify-between border border-[var(--border)] bg-[var(--surface)] text-left transition-colors duration-300 hover:border-[var(--fg)]"
              >
                <div className="editorial-frame relative flex aspect-[4/3] w-full flex-col justify-between overflow-hidden border-b border-[var(--border)]">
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
                    className="pointer-events-none absolute inset-0 z-20 flex translate-y-full items-center justify-center bg-[var(--cta-bg)]/95 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0"
                  >
                    <span className="inline-flex items-center gap-2 editorial-index text-[11px] font-medium text-[var(--cta-fg)]">
                      VIEW CASE STUDY
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="editorial-index mb-2 text-[10px] text-[var(--muted)]">
                      {project.category}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--fg-soft)]">
                      {project.summary}
                    </p>
                    {project.note && (
                      <p className="mt-2 editorial-index text-[9px] text-[var(--muted)]">
                        * {project.note}
                      </p>
                    )}
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-3 editorial-index text-[10px] text-[var(--fg)]">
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
            className="btn-wipe btn-wipe-dark min-h-[44px] w-full cursor-pointer px-8 py-4 editorial-index text-[11px] sm:w-auto"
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
          className="fixed inset-0 z-80 flex justify-end bg-[var(--overlay-scrim)]"
          onClick={() => setSelected(null)}
        >
          <div
            ref={drawerPanelRef}
            className="relative flex h-[100dvh] w-full max-w-2xl flex-col overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--bg)] p-4 text-[var(--fg)] will-change-transform sm:p-8 md:p-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              data-drawer-item
              className="mb-8 flex items-start justify-between gap-4 border-b border-[var(--border)] pb-6"
            >
              <div>
                <p className="editorial-index mb-2 text-[10px] text-[var(--muted)]">
                  {selected.indexLabel} / {totalLabel} · {selected.category} ·{" "}
                  {selected.status.replace("_", " ")}
                </p>
                <h3
                  id="case-study-title"
                  className="font-display text-4xl font-bold uppercase text-[var(--fg)] sm:text-5xl"
                >
                  {selected.title}
                </h3>
              </div>
              <button
                type="button"
                data-cursor="link"
                onClick={() => setSelected(null)}
                aria-label="Close case study drawer"
                className="btn-wipe btn-wipe-dark flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selected.note && (
              <div
                data-drawer-item
                className="mb-6 border border-[var(--border-medium)] bg-[var(--surface)] p-4 editorial-index text-[10px] text-[var(--fg-cream)]"
              >
                NOTE: {selected.note}
              </div>
            )}

            {/* Cover & ordered Gallery Media inside Case Study Drawer */}
            {(selected.coverMediaUrl || selected.galleryMedia.length > 0) && (
              <div data-drawer-item className="mb-8 space-y-3">
                {selected.coverMediaUrl && (
                  <div className="aspect-[16/10] w-full overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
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
                        className="aspect-[16/10] w-full overflow-hidden border border-[var(--border)] bg-[var(--surface)]"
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

            <div className="divide-y divide-[var(--border)]">
              {[
                { label: "PROBLEM", body: selected.problem },
                { label: "SOLUTION", body: selected.solution },
                { label: "ARCHITECTURE", body: selected.architecture },
                { label: "CONTRIBUTION", body: selected.contribution },
              ].map((block, idx) => (
                <div key={block.label} data-drawer-item className="py-6 first:pt-0">
                  <h4 className="editorial-index mb-2 text-[10px] text-[var(--muted)]">
                    ■ {String(idx + 1).padStart(2, "0")} / {block.label}
                  </h4>
                  <p
                    className={`whitespace-pre-line leading-relaxed text-[var(--fg-soft)] ${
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
                <h4 className="editorial-index mb-3 text-[10px] text-[var(--muted)]">
                  ■ 05 / STACK
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selected.stackTags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-[var(--border-medium)] bg-[var(--surface)] px-3 py-1 editorial-index text-[10px] text-[var(--fg-cream)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div
              data-drawer-item
              className="mt-8 flex flex-wrap gap-3 border-t border-[var(--border)] pt-6"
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
                <span className="editorial-index text-[10px] text-[var(--muted)]">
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
