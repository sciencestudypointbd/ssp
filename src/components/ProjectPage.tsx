import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { STUDY_RESOURCES, StudyResource } from '../data/siteData';
import { NumberConverter } from './NumberConverter';
import { ProjectileLab } from './ProjectileLab';

const CATEGORIES = ['All', 'Physics', 'ICT', 'Math & Chemistry'] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

interface ProjectPageProps {
  onSelectResource: (res: StudyResource) => void;
  onOpenRegister: () => void;
}

export function ProjectPage({
  onSelectResource,
  onOpenRegister,
}: ProjectPageProps) {
  const [filter, setFilter] = useState<CategoryFilter>('All');

  const visible =
    filter === 'All'
      ? STUDY_RESOURCES
      : STUDY_RESOURCES.filter((item) => item.category === filter);

  return (
    <div className="pb-16">
      {/* Header */}
      <section className="border-b border-[#E2E6EC] bg-white physics-grid">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <p className="text-xs font-medium tracking-wide text-[#A66E12]">
            Project Page · Study Tools &amp; Formula Archive
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B1220] text-balance">
            Practical Resources &amp; Formula Guides
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#475569]">
            Curated formula reference sheets, interactive learning tools, and quick study notes prepared for SSC, HSC, and Undergraduate learners.
          </p>
        </div>
      </section>

      {/* Formula sheets grid */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220]">
              Formula Quick-Reference Sheets
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Select any sheet to open key equations, variable notes, and Bengali study tips.
            </p>
          </div>
          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[#E2E6EC]/60 p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === cat
                    ? 'bg-white text-[#0B1220] shadow-xs'
                    : 'text-[#475569] hover:text-[#0B1220]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((res) => (
            <button
              key={res.id}
              type="button"
              onClick={() => onSelectResource(res)}
              className="group rounded-xl border border-[#E2E6EC] bg-white p-6 text-left transition-all hover:border-[#0B1220]/30 hover:-translate-y-0.5 flex flex-col justify-between gap-5"
            >
              <div>
                <p className="text-xs text-[#64748B]">
                  {res.category} <span aria-hidden="true">·</span> {res.level}
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold text-[#0B1220] leading-snug group-hover:text-[#A66E12] transition-colors">
                  {res.title}
                </h3>
                <p className="mt-1 font-bn text-xs text-[#A66E12]">
                  {res.bnTitle}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                  {res.summary}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-[#E2E6EC] pt-4 text-xs font-medium text-[#0B1220]">
                <span className="font-mono-num text-[#64748B]">
                  {res.formulas.length} equations
                </span>
                <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Open Sheet
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ICT Number System Converter */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 lg:px-8">
        <NumberConverter />
      </section>

      {/* Physics Projectile Sandbox */}
      <ProjectileLab />

      {/* Bottom prompt */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl bg-[#0B1220] p-8 sm:p-10 text-white flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold">
              Need guided chapter notes &amp; problem solving?
            </h2>
            <p className="mt-2 text-sm text-[#CBD5E1]">
              Join a structured SSC, HSC, or Undergraduate batch at Science Study Point.bd for live explanations and exam practice.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenRegister}
            className="whitespace-nowrap shrink-0 rounded-md bg-[#D99A26] px-5 py-2.5 text-sm font-semibold text-[#0B1220] hover:bg-[#E5AA38] transition-colors"
          >
            Register Now
          </button>
        </div>
      </section>
    </div>
  );
}
