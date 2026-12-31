import type { PortfolioExperience } from "@/lib/portfolio-data";

export function ExperienceTimeline({
  experiences,
}: {
  experiences: PortfolioExperience[];
}) {
  const primaryRoles = experiences.filter((exp) => exp.verified);
  const collaborations = experiences.filter((exp) => !exp.verified);

  return (
    <div className="bg-[var(--bg)]">
      {/* Highlighted Primary Roles (TRUV Tech & Arabian Aroma) */}
      <section className="border-b border-[var(--border)] px-4 py-12 sm:px-6 sm:py-14 md:px-10 lg:px-12 lg:py-20">
        <div className="mx-auto max-w-360">
          <p className="editorial-index mb-6 text-[var(--muted)]">
            ■ PRIMARY ROLES
          </p>
          <div className="grid grid-cols-1 gap-px border border-[var(--border)] bg-[var(--border)] lg:grid-cols-2">
            {primaryRoles.map((exp) => (
              <article
                key={exp.id}
                className="flex flex-col justify-between gap-6 bg-[var(--bg)] p-7 sm:p-10"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 font-mono-label text-[11px]">
                    <span className="text-[var(--fg)]">
                      {exp.indexLabel} / {exp.periodLabel}
                    </span>
                    <span className="rounded-xs border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-2.5 py-0.5 font-medium text-[var(--cta-fg)]">
                      PRIMARY
                    </span>
                  </div>
                  <h2 className="font-display text-3xl font-bold tracking-[-0.04em] text-[var(--fg)] sm:text-4xl">
                    {exp.organisation}
                  </h2>
                  <p className="font-mono-label text-[11px] uppercase tracking-[0.06em] text-[var(--fg-cream)]">
                    {exp.role}
                  </p>
                  <p className="text-[15px] leading-[1.65] text-[var(--fg-soft)]">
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
        <section className="border-b border-[var(--border)] px-4 py-12 sm:px-6 sm:py-14 md:px-10 lg:px-12 lg:py-20">
          <div className="mx-auto max-w-360">
            <p className="editorial-index mb-6 text-[var(--muted)]">
              ■ HISTORICAL COLLABORATIONS
            </p>
            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {collaborations.map((exp) => (
                <article
                  key={exp.id}
                  className="grid grid-cols-1 gap-3 py-6 md:grid-cols-12 md:items-baseline md:gap-6"
                >
                  <div className="font-mono-label text-[11px] text-[var(--muted)] md:col-span-3">
                    {exp.indexLabel} / {exp.periodLabel}
                  </div>
                  <div className="md:col-span-4">
                    <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--fg)]">
                      {exp.organisation}
                    </h3>
                    <p className="font-mono-label mt-0.5 text-[11px] uppercase text-[var(--muted)]">
                      {exp.role}
                    </p>
                  </div>
                  <p className="text-sm leading-[1.6] text-[var(--muted)] md:col-span-5">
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
