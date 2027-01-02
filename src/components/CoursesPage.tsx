import { ArrowRight, ArrowUpRight, CheckCircle2, Clock, Lock, Pin } from 'lucide-react';
import { useState } from 'react';
import {
  CourseItem,
  PaymentRequest,
  ProgramGroup,
  ProgramId,
  PROGRAMS,
  SITE_INFO,
  TuitionWaiverRequest,
  UserEntitlement,
} from '../data/siteData';
import { getDiscountedPrice } from '../lib/platformService';

type ProgramFilter = 'all' | ProgramId;

interface CoursesPageProps {
  initialFilter?: ProgramFilter;
  programs?: ProgramGroup[];
  entitlements?: UserEntitlement[];
  payments?: PaymentRequest[];
  tuitionWaiver?: TuitionWaiverRequest | null;
  onSelectCourse: (course: CourseItem) => void;
  onBuyCourse?: (course: CourseItem) => void;
  onOpenRegister: (programId?: ProgramId, subject?: string) => void;
  onOpenPortal?: () => void;
}

export function CoursesPage({
  initialFilter = 'all',
  programs = PROGRAMS,
  entitlements = [],
  payments = [],
  tuitionWaiver = null,
  onSelectCourse,
  onBuyCourse,
  onOpenRegister,
  onOpenPortal,
}: CoursesPageProps) {
  const [programFilter, setProgramFilter] =
    useState<ProgramFilter>(initialFilter);

  const unlockedCourseIds = new Set(
    entitlements.filter((e) => e.targetType === 'course').map((e) => e.targetId)
  );
  const pendingCourseIds = new Set(
    payments
      .filter((p) => p.targetType === 'course' && p.status === 'pending')
      .map((p) => p.targetId)
  );

  const hasBelowSsc = programs.some((p) => p.id === 'below_ssc' && p.courses.length > 0);
  const filterTabs: Array<{ id: ProgramFilter; label: string }> = [
    { id: 'all', label: 'All Programs' },
    ...(hasBelowSsc ? [{ id: 'below_ssc' as ProgramFilter, label: 'Class 6–8' }] : []),
    { id: 'ssc', label: 'SSC' },
    { id: 'hsc', label: 'HSC' },
    { id: 'undergraduate', label: 'Undergraduate' },
  ];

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
            Courses &amp; Batches
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#475569]">
            Explore Class 6–8, SSC, HSC, and Undergraduate science programs and paid batches with recorded classes and batch notices.
          </p>
        </div>
      </section>

      {/* Curriculum Grid */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220]">
              Select a Program, Subject or Batch
            </h2>
            <p className="mt-1 font-bn text-sm text-[#475569]">
              পেইড ব্যাচ কিনে User Panel থেকে রেকর্ড ক্লাস ও ব্যাচ নোটিশ দেখতে পারবেন।
            </p>
          </div>

          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[#E2E6EC]/60 p-1 self-start sm:self-auto">
            {filterTabs.map((tab) => (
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
            filteredPrograms.length === 1
              ? 'max-w-2xl'
              : filteredPrograms.length >= 4
              ? 'md:grid-cols-2'
              : 'lg:grid-cols-3'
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
                  {program.courses.map((course) => {
                    const isUnlocked = unlockedCourseIds.has(course.id);
                    const isPending = pendingCourseIds.has(course.id);
                    const priceInfo = getDiscountedPrice(
                      course.price || 0,
                      tuitionWaiver,
                      course.programId
                    );
                    return (
                      <li key={course.id} className="py-3.5 space-y-2">
                        <button
                          type="button"
                          onClick={() => onSelectCourse(course)}
                          className="group flex w-full items-start justify-between gap-3 text-left transition-colors hover:text-[#A66E12]"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {course.pinned && (
                                <Pin className="h-3 w-3 shrink-0 fill-[#C59B27] text-[#A66E12]" />
                              )}
                              <p className="text-[15px] font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors">
                                {course.title}
                              </p>
                            </div>
                            <p className="font-bn text-xs text-[#64748B]">
                              {course.bnTitle}
                              {course.academicClass && course.programId === 'below_ssc'
                                ? ` · ${course.academicClass}`
                                : ''}
                              {course.batchName ? ` · ${course.batchName}` : ''}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              {course.isPaid ? (
                                isUnlocked ? (
                                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                    <CheckCircle2 className="h-2.5 w-2.5" />
                                    Enrolled
                                  </span>
                                ) : isPending ? (
                                  <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                    <Clock className="h-2.5 w-2.5" />
                                    Pending
                                  </span>
                                ) : priceInfo.applied ? (
                                  <>
                                    <span className="inline-flex items-center gap-1 rounded bg-[#0B192C] px-1.5 py-0.5 text-[10px] font-bold text-[#C59B27] font-mono-num">
                                      <Lock className="h-2.5 w-2.5" />
                                      <span className="line-through text-slate-400">৳{priceInfo.originalPrice}</span>
                                      <span className="text-emerald-300">৳{priceInfo.finalPrice}</span>
                                    </span>
                                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                                      {priceInfo.discountPercent}% Waiver
                                    </span>
                                  </>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded bg-[#0B192C] px-1.5 py-0.5 text-[10px] font-bold text-[#C59B27] font-mono-num">
                                    <Lock className="h-2.5 w-2.5" />
                                    ৳{course.price || 0}
                                  </span>
                                )
                              ) : (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                  Free
                                </span>
                              )}
                            </div>
                          </div>
                          <ArrowUpRight className="h-4 w-4 shrink-0 mt-1 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#A66E12]" />
                        </button>

                        {course.isPaid && !isUnlocked && !isPending && onBuyCourse && (
                          <button
                            type="button"
                            onClick={() => onBuyCourse(course)}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#C59B27] px-3 py-1 text-[11px] font-bold text-[#0B192C] hover:bg-[#b58d21] transition-colors"
                          >
                            {priceInfo.applied
                              ? `Buy ${course.batchName || 'Batch'} (৳${priceInfo.finalPrice})`
                              : `Buy ${course.batchName || 'Batch'} (৳${course.price || 0})`}
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="mt-6 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => (onOpenPortal ? onOpenPortal() : onOpenRegister(program.id))}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F1F5F9] px-5 py-2 text-sm font-bold text-[#0B1220] hover:border-[#C59B27] hover:bg-[#FEF8E7] hover:text-[#8A5A0A] transition-colors"
                >
                  Sign in _Buy this
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
