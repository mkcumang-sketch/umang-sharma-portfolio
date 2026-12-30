import type { PortfolioExperience } from "@/lib/portfolio-data";

export function ExperienceTimeline({
  experiences,
}: {
  experiences: PortfolioExperience[];
}) {
  const primaryRoles = experiences.filter((exp) => exp.verified);
  const collaborations = experiences.filter((exp) => !exp.verified);

  return (
    <div className="bg-[#050505]">
      {/* Highlighted Primary Roles (TRUV Tech & Arabian Aroma) */}
      <section className="border-b border-white/[0.12] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-[1440px]">
          <p className="editorial-index mb-6 text-[#F5F0E6]/65">
            ■ PRIMARY ROLES
          </p>
          <div className="grid grid-cols-1 gap-px border border-white/[0.12] bg-white/[0.12] lg:grid-cols-2">
            {primaryRoles.map((exp) => (
              <article
                key={exp.id}
                className="flex flex-col justify-between gap-6 bg-[#050505] p-7 sm:p-10"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 font-mono-label text-[11px]">
                    <span className="text-[#FFFFFF]">
                      {exp.indexLabel} / {exp.periodLabel}
                    </span>
                    <span className="rounded-[2px] border border-[#FFFFFF] bg-[#FFFFFF] px-2.5 py-0.5 font-medium text-[#050505]">
                      PRIMARY
                    </span>
                  </div>
                  <h2 className="font-display text-3xl font-bold tracking-[-0.04em] text-[#FFFFFF] sm:text-4xl">
                    {exp.organisation}
                  </h2>
                  <p className="font-mono-label text-[11px] uppercase tracking-[0.06em] text-[#F5F0E6]">
                    {exp.role}
                  </p>
                  <p className="text-[15px] leading-[1.65] text-[#F5F0E6]/80">
                    {exp.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Compact Historical Collaborations Timeline */}
      {collaborations.length > 0 && (
        <section className="border-b border-white/[0.12] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <div className="mx-auto max-w-[1440px]">
            <p className="editorial-index mb-6 text-[#F5F0E6]/65">
              ■ HISTORICAL COLLABORATIONS
            </p>
            <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
              {collaborations.map((exp) => (
                <article
                  key={exp.id}
                  className="grid grid-cols-1 gap-3 py-6 md:grid-cols-12 md:items-baseline md:gap-6"
                >
                  <div className="font-mono-label text-[11px] text-[#F5F0E6]/65 md:col-span-3">
                    {exp.indexLabel} / {exp.periodLabel}
                  </div>
                  <div className="md:col-span-4">
                    <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[#FFFFFF]">
                      {exp.organisation}
                    </h3>
                    <p className="font-mono-label mt-0.5 text-[11px] uppercase text-[#F5F0E6]/70">
                      {exp.role}
                    </p>
                  </div>
                  <p className="text-sm leading-[1.6] text-[#F5F0E6]/75 md:col-span-5">
                    {exp.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
