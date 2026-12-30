import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import {
  AdmissionRecord,
  CourseItem,
  ProgramGroup,
  ProgramId,
  PROGRAMS,
  SITE_INFO,
} from '../data/siteData';
import { AdmissionSection } from './AdmissionPage';

type ProgramFilter = 'all' | ProgramId;

interface CoursesPageProps {
  initialFilter?: ProgramFilter;
  programs?: ProgramGroup[];
  onSelectCourse: (course: CourseItem) => void;
  onOpenRegister: (programId?: ProgramId, subject?: string) => void;
  onSubmitAdmission: (record: AdmissionRecord) => Promise<{
    savedToFirestore?: boolean;
    firestoreError?: string;
  }>;
}

export function CoursesPage({
  initialFilter = 'all',
  programs = PROGRAMS,
  onSelectCourse,
  onOpenRegister,
  onSubmitAdmission,
}: CoursesPageProps) {
  const [programFilter, setProgramFilter] =
    useState<ProgramFilter>(initialFilter);

  const filteredPrograms =
    programFilter === 'all'
      ? programs
      : programs.filter((p) => p.id === programFilter);

  return (
    <div className="pb-4">
      {/* Courses Header */}
      <section className="border-b border-[#E2E6EC] bg-white physics-grid">
        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <p className="text-xs font-medium tracking-wide text-[#A66E12]">
            Academic Curriculum · {SITE_INFO.shortName}
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B1220]">
            Courses &amp; Programs
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#475569]">
            Explore SSC, HSC, and Undergraduate science programs taught with concept clarity and structured problem solving. Verified students can complete admission directly below.
          </p>
        </div>
      </section>

      {/* Curriculum Grid */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220]">
              Select a Program or Subject
            </h2>
            <p className="mt-1 font-bn text-sm text-[#475569]">
              যেকোনো বিষয়ের সিলেবাস ও বিস্তারিত দেখতে ক্লিক করুন।
            </p>
          </div>

          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[#E2E6EC]/60 p-1 self-start sm:self-auto">
            {(
              [
                { id: 'all', label: 'All Programs' },
                { id: 'ssc', label: 'SSC' },
                { id: 'hsc', label: 'HSC' },
                { id: 'undergraduate', label: 'Undergraduate' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setProgramFilter(tab.id)}
                className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  programFilter === tab.id
                    ? 'bg-white text-[#0B1220] shadow-xs'
                    : 'text-[#475569] hover:text-[#0B1220]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-8 ${
            filteredPrograms.length === 1 ? 'max-w-2xl' : 'lg:grid-cols-3'
          }`}
        >
          {filteredPrograms.map((program, pIdx) => (
            <div
              key={program.id}
              className="rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-mono-num text-xs font-semibold text-[#A66E12]">
                    {String(pIdx + 1).padStart(2, '0')}.
                  </span>
                  <span className="text-xs text-[#64748B]">
                    {program.levelLabel}
                  </span>
                </div>

                <h3 className="mt-3 font-display text-2xl font-semibold text-[#0B1220]">
                  {program.title}
                </h3>
                <p className="mt-0.5 font-bn text-xs text-[#64748B]">
                  {program.bnTitle}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                  {program.description}
                </p>

                <ul className="mt-6 divide-y divide-[#E2E6EC] border-t border-b border-[#E2E6EC]">
                  {program.courses.map((course) => (
                    <li key={course.id}>
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="group flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:text-[#A66E12]"
                      >
                        <div>
                          <p className="text-[15px] font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors">
                            {course.title}
                          </p>
                          <p className="font-bn text-xs text-[#64748B]">
                            {course.bnTitle}
                          </p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#A66E12]" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onOpenRegister(program.id)}
                  className="text-sm font-semibold text-[#0B1220] hover:text-[#A66E12] inline-flex items-center gap-1.5 transition-colors"
                >
                  Register for {program.title}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Admission Section placed exclusively underneath Courses */}
      <AdmissionSection
        onOpenRegister={() => onOpenRegister('hsc')}
        onSubmitAdmission={onSubmitAdmission}
      />
    </div>
  );
}
