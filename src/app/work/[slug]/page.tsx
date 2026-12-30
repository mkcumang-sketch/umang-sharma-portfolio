import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PageShell } from "@/components/portfolio/PageShell";
import { getPortfolioData, getSafeExternalUrl } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "Case Study — Umang Sharma",
};

export const instant = false;

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const hdrs = await headers();
  void hdrs.get("x-nonce");

  const { slug } = await params;
  const data = await getPortfolioData();
  const projectIndex = data.projects.findIndex((p) => p.slug === slug);

  if (projectIndex === -1) {
    notFound();
  }

  const project = data.projects.at(projectIndex)!;
  const nextProject = data.projects.at((projectIndex + 1) % data.projects.length);
  const liveUrl = getSafeExternalUrl(project.liveUrl);
  const repoUrl = getSafeExternalUrl(project.repoUrl);

  return (
    <PageShell settings={data.settings}>
      <article className="border-b border-[rgba(255,255,255,0.12)] bg-[#050505] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-[1200px]">
          <Link
            href="/work"
            data-cursor="link"
            className="mb-10 inline-flex items-center gap-2 editorial-index text-[10px] text-[#8A8A8A] transition-colors hover:text-[#F5F5F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            BACK TO ALL WORK
          </Link>

          <div className="mb-10 border-b border-[rgba(255,255,255,0.12)] pb-8">
            <p className="editorial-index mb-3 text-[10px] text-[#8A8A8A]">
              {project.indexLabel} / {String(data.projects.length).padStart(2, "0")} ·{" "}
              {project.category} · {project.status.replace("_", " ")}
            </p>
            <h1 className="font-display text-4xl font-bold uppercase text-[#F5F5F5] sm:text-6xl lg:text-7xl">
              {project.title}
            </h1>
            <p className="mt-5 max-w-3xl text-base leading-relaxed text-[#8A8A8A] sm:text-lg">
              {project.summary}
            </p>
          </div>

          {project.note && (
            <div className="mb-8 border border-[rgba(255,255,255,0.2)] bg-[#0E0E0E] p-4 editorial-index text-[10px] text-[#F5F5F5]">
              NOTE: {project.note}
            </div>
          )}

          {/* Cover Media */}
          {project.coverMediaUrl && (
            <div className="relative mb-12 aspect-[16/10] w-full overflow-hidden border border-[rgba(255,255,255,0.14)] bg-[#0A0A0A]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={project.coverMediaUrl}
                alt={project.coverMediaAlt}
                className="h-full w-full object-cover object-center grayscale contrast-110"
              />
            </div>
          )}

          {/* Case Study Sections */}
          <div className="divide-y divide-[rgba(255,255,255,0.12)] border-y border-[rgba(255,255,255,0.12)]">
            {[
              { label: "PROBLEM", body: project.problem },
              { label: "SOLUTION", body: project.solution },
              { label: "ARCHITECTURE", body: project.architecture },
              { label: "CONTRIBUTION", body: project.contribution },
            ].map((block, idx) => (
              <div
                key={block.label}
                className="grid grid-cols-1 gap-4 py-8 lg:grid-cols-12"
              >
                <div className="lg:col-span-3">
                  <h2 className="editorial-index text-[10px] text-[#8A8A8A]">
                    ■ {String(idx + 1).padStart(2, "0")} / {block.label}
                  </h2>
                </div>
                <div className="lg:col-span-9">
                  <p
                    className={`whitespace-pre-line leading-relaxed text-[#F5F5F5] ${
                      block.label === "SOLUTION" && block.body.includes("\n")
                        ? "font-mono-label text-xs sm:text-sm"
                        : "text-sm sm:text-base"
                    }`}
                  >
                    {block.body}
                  </p>
                </div>
              </div>
            ))}

            <div className="grid grid-cols-1 gap-4 py-8 lg:grid-cols-12">
              <div className="lg:col-span-3">
                <h2 className="editorial-index text-[10px] text-[#8A8A8A]">
                  ■ 05 / STACK
                </h2>
              </div>
              <div className="flex flex-wrap gap-2 lg:col-span-9">
                {project.stackTags.map((tag) => (
                  <span
                    key={tag}
                    className="border border-[rgba(255,255,255,0.2)] bg-[#0E0E0E] px-3 py-1.5 editorial-index text-[10px] text-[#F5F5F5]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Ordered Gallery */}
          {project.galleryMedia.length > 0 && (
            <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {project.galleryMedia.map((img, i) => (
                <div
                  key={`${img.url}-${i}`}
                  className="aspect-[16/10] w-full overflow-hidden border border-[rgba(255,255,255,0.12)] bg-[#0A0A0A]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.alt}
                    className="h-full w-full object-cover object-center grayscale contrast-110 transition-all duration-300 hover:grayscale-0"
                  />
                </div>
              ))}
            </div>
          )}

          {/* External Links */}
          <div className="mt-12 flex flex-wrap gap-3">
            {liveUrl && (
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="link"
                className="btn-wipe btn-wipe-white inline-flex items-center gap-2 px-6 py-3 editorial-index text-[11px] font-medium"
              >
                LIVE SITE
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            {project.additionalUrls.map((extra) => {
              const safeExtra = getSafeExternalUrl(extra.url);
              if (!safeExtra) return null;
              return (
                <a
                  key={extra.url}
                  href={safeExtra}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="link"
                  className="btn-wipe btn-wipe-dark inline-flex items-center gap-2 px-6 py-3 editorial-index text-[11px]"
                >
                  {extra.label}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              );
            })}
            {repoUrl && (
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="link"
                className="btn-wipe btn-wipe-dark inline-flex items-center gap-2 px-6 py-3 editorial-index text-[11px]"
              >
                REPOSITORY
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {nextProject && nextProject.slug !== project.slug && (
            <div className="mt-16 border-t border-[rgba(255,255,255,0.12)] pt-10">
              <p className="editorial-index mb-3 text-[10px] text-[#8A8A8A]">
                NEXT CASE STUDY
              </p>
              <Link
                href={`/work/${encodeURIComponent(nextProject.slug)}`}
                data-cursor="link"
                className="group inline-flex items-center gap-3 font-display text-3xl font-bold uppercase text-[#F5F5F5] hover:text-white sm:text-5xl"
              >
                {nextProject.title}
                <ArrowUpRight className="h-7 w-7 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
              </Link>
            </div>
          )}
        </div>
      </article>
    </PageShell>
  );
}
