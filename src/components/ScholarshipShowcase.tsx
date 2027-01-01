import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  GraduationCap,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CourseScholarshipWinner, ScholarshipWinner } from '../data/siteData';

export type ScholarshipFilterTab = 'all' | 'course' | 'exam';

export interface UnifiedScholarshipRecord {
  uid: string;
  source: 'course' | 'exam';
  studentName: string;
  scholarshipType: string;
  year: string;
  certificateId?: string;
  institution?: string;
  photoBase64?: string;
  programLabel: string;
  secondaryLabel?: string;
  issuedAt?: string;
  note?: string;
  tierScore: number;
  createdAtMs: number;
}

export function getScholarshipTierScore(scholarshipType: string): number {
  const lower = (scholarshipType || '').toLowerCase();
  const pctMatch = lower.match(/(\d{1,3})\s*%/);
  const pctScore = pctMatch ? Math.min(100, Number(pctMatch[1])) : 0;

  let keywordScore = 40;
  if (
    lower.includes('talentpool') ||
    lower.includes('ট্যালেন্টপুল') ||
    lower.includes('full') ||
    lower.includes('gold')
  ) {
    keywordScore = 98;
  } else if (lower.includes('merit') || lower.includes('মেধা')) {
    keywordScore = 90;
  } else if (lower.includes('excellence') || lower.includes('special merit')) {
    keywordScore = 75;
  } else if (lower.includes('general') || lower.includes('সাধারণ')) {
    keywordScore = 58;
  } else if (lower.includes('stipend') || lower.includes('need')) {
    keywordScore = 48;
  } else if (lower.includes('encouragement') || lower.includes('উৎসাহ')) {
    keywordScore = 38;
  }

  return Math.max(pctScore, keywordScore);
}

export function sortCourseScholarshipsTopRecent(
  items: CourseScholarshipWinner[]
): CourseScholarshipWinner[] {
  return [...items].sort((a, b) => {
    const scoreDiff =
      getScholarshipTierScore(b.scholarshipType) -
      getScholarshipTierScore(a.scholarshipType);
    if (scoreDiff !== 0) return scoreDiff;
    return (b.createdAtMs || 0) - (a.createdAtMs || 0);
  });
}

export function toUnifiedFromCourse(
  item: CourseScholarshipWinner
): UnifiedScholarshipRecord {
  return {
    uid: `course-${item.id}`,
    source: 'course',
    studentName: item.studentName,
    scholarshipType: item.scholarshipType,
    year: item.year,
    certificateId: item.certificateId,
    institution: item.institution,
    photoBase64: item.photoBase64,
    programLabel: item.courseTitle,
    secondaryLabel: item.batchName,
    issuedAt: item.issuedAt,
    note: item.note,
    tierScore: getScholarshipTierScore(item.scholarshipType),
    createdAtMs: item.createdAtMs || 0,
  };
}

export function toUnifiedFromExam(
  item: ScholarshipWinner
): UnifiedScholarshipRecord {
  return {
    uid: `exam-${item.id}`,
    source: 'exam',
    studentName: item.studentName,
    scholarshipType: item.scholarshipType,
    year: item.year,
    certificateId: item.certificateId,
    institution: item.schoolName,
    photoBase64: item.photoBase64,
    programLabel: `Class ${item.studentClass}`,
    secondaryLabel: item.schoolCode || undefined,
    issuedAt: item.issuedAt,
    note: item.note,
    tierScore: getScholarshipTierScore(item.scholarshipType),
    createdAtMs: item.createdAtMs || 0,
  };
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'SS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getShortScholarshipLabel(scholarshipType: string): string {
  const trimmed = (scholarshipType || '').trim();
  const parenMatch = trimmed.match(/\(([^)]+)\)/);
  if (parenMatch && parenMatch[1]) {
    const cleanMain = trimmed.replace(/\s*\([^)]*\)\s*/, '').trim();
    return `${cleanMain} · ${parenMatch[1]}`;
  }
  return trimmed;
}

interface OctagonAvatarProps {
  name: string;
  photoBase64?: string;
  sizeClass: string;
  textClass?: string;
  failed: boolean;
  onError: () => void;
}

function OctagonAvatar({
  name,
  photoBase64,
  sizeClass,
  textClass = 'text-base',
  failed,
  onError,
}: OctagonAvatarProps) {
  return (
    <div
      className={`ssp-octagon-photo shrink-0 p-[2.5px] bg-gradient-to-br from-[#F4D078] via-[#C59B27] to-[#8E6D15] ${sizeClass}`}
    >
      <div className="ssp-octagon-photo h-full w-full overflow-hidden bg-[#0B1220] flex items-center justify-center">
        {photoBase64 && !failed ? (
          <img
            src={photoBase64}
            alt={name}
            referrerPolicy="no-referrer"
            onError={onError}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <span
            className={`font-display font-semibold text-[#F4D078] tracking-wide ${textClass}`}
          >
            {getInitials(name)}
          </span>
        )}
      </div>
    </div>
  );
}

interface OctagonScholarshipCardProps {
  record: UnifiedScholarshipRecord;
  maxWidthClass?: string;
  avatarSizeClass?: string;
  photoFailed: boolean;
  onPhotoError: () => void;
  onClick: () => void;
}

function OctagonScholarshipCard({
  record,
  maxWidthClass = 'max-w-[272px]',
  avatarSizeClass = 'h-[78px] w-[78px]',
  photoFailed,
  onPhotoError,
  onClick,
}: OctagonScholarshipCardProps) {
  const footerLine =
    record.source === 'course'
      ? record.institution || record.programLabel
      : [record.programLabel, record.institution].filter(Boolean).join(' · ');

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative mx-auto w-full ${maxWidthClass} aspect-square focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26] focus-visible:ring-offset-2 rounded-full transition-transform duration-200 hover:-translate-y-0.5`}
    >
      {/* Crisp regular octagon SVG background & uniform 8-edge double border */}
      <svg
        viewBox="0 0 200 200"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_6px_18px_rgba(11,18,32,0.07)] transition-all duration-200 group-hover:drop-shadow-[0_10px_24px_rgba(197,155,39,0.22)]"
      >
        <polygon
          points="59.4,2.5 140.6,2.5 197.5,59.4 197.5,140.6 140.6,197.5 59.4,197.5 2.5,140.6 2.5,59.4"
          className="fill-white stroke-[#C59B27]/75 transition-colors duration-200 group-hover:fill-[#FAF8F3] group-hover:stroke-[#A66E12]"
          strokeWidth="2.5"
          strokeLinejoin="miter"
        />
        <polygon
          points="61.6,7.5 138.4,7.5 192.5,61.6 192.5,138.4 138.4,192.5 61.6,192.5 7.5,138.4 7.5,61.6"
          fill="none"
          className="stroke-[#0B1220]/15 transition-colors duration-200 group-hover:stroke-[#C59B27]/55"
          strokeWidth="1"
          strokeLinejoin="miter"
        />
      </svg>

      {/* Centered content safely inside the octagon */}
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6 py-5 text-center gap-1.5">
        <OctagonAvatar
          name={record.studentName}
          photoBase64={record.photoBase64}
          sizeClass={avatarSizeClass}
          textClass="text-lg"
          failed={photoFailed}
          onError={onPhotoError}
        />

        <p className="mt-1 text-[10px] font-medium tracking-wide text-[#64748B]">
          {record.source === 'course'
            ? 'Course Scholarship'
            : 'Scholarship Exam'}
        </p>

        <h3 className="font-display text-lg sm:text-[19px] font-semibold text-[#0B1220] leading-tight max-w-[196px] line-clamp-1 group-hover:text-[#A66E12] transition-colors">
          {record.studentName}
        </h3>

        <p className="text-[11px] font-semibold text-[#8E6D15] leading-snug max-w-[188px] line-clamp-2">
          {getShortScholarshipLabel(record.scholarshipType)}
        </p>

        <div className="my-0.5 w-14 border-t border-[#D99A26]/45" aria-hidden="true" />

        <p className="text-[11px] text-[#475569] max-w-[176px] truncate leading-tight">
          {footerLine}
        </p>

        <p className="tabular-nums text-[10.5px] font-semibold text-[#0B1220]">
          {record.year}
        </p>
      </div>
    </button>
  );
}

interface ScholarshipDetailModalProps {
  record: UnifiedScholarshipRecord;
  onClose: () => void;
}

export function ScholarshipDetailModal({
  record,
  onClose,
}: ScholarshipDetailModalProps) {
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    setPhotoFailed(false);
  }, [record.uid]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 px-4 py-6 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scholarship-modal-title"
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-[#D99A26]/35 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B1220] physics-grid-dark px-6 py-5 text-white flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <OctagonAvatar
              name={record.studentName}
              photoBase64={record.photoBase64}
              sizeClass="h-16 w-16"
              textClass="text-lg"
              failed={photoFailed}
              onError={() => setPhotoFailed(true)}
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-wide text-[#D99A26]">
                {record.source === 'course'
                  ? 'Course Exam Scholarship'
                  : 'Scholarship Evaluation Exam'}
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="tabular-nums">{record.year}</span>
              </p>
              <h3
                id="scholarship-modal-title"
                className="font-display text-2xl font-semibold text-white truncate"
              >
                {record.studentName}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scholarship details"
            className="rounded-md p-1.5 text-[#CBD5E1] hover:bg-white/10 hover:text-white transition-colors shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl border border-[#E2E6EC] bg-[#FAF8F3] px-4 py-3.5">
            <p className="text-[11px] font-medium text-[#64748B]">
              Awarded Distinction
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-[#0B1220]">
              {record.scholarshipType}
            </p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="space-y-0.5">
              <dt className="flex items-center gap-1.5 text-xs text-[#64748B]">
                <GraduationCap className="h-3.5 w-3.5 text-[#A66E12]" />
                {record.source === 'course' ? 'Course / Program' : 'Class'}
              </dt>
              <dd className="font-medium text-[#0B1220]">
                {record.programLabel}
                {record.secondaryLabel && record.source === 'course' ? (
                  <span className="text-[#64748B] font-normal">
                    {' '}
                    · {record.secondaryLabel}
                  </span>
                ) : null}
              </dd>
            </div>

            {record.certificateId && (
              <div className="space-y-0.5">
                <dt className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#A66E12]" />
                  Certificate ID
                </dt>
                <dd className="font-mono-num font-semibold text-[#8E6D15]">
                  {record.certificateId}
                </dd>
              </div>
            )}

            {record.institution && (
              <div className="space-y-0.5 sm:col-span-2">
                <dt className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Building2 className="h-3.5 w-3.5 text-[#A66E12]" />
                  Institution
                </dt>
                <dd className="font-medium text-[#0B1220]">
                  {record.institution}
                </dd>
              </div>
            )}

            {record.issuedAt && (
              <div className="space-y-0.5">
                <dt className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Calendar className="h-3.5 w-3.5 text-[#A66E12]" />
                  Issued On
                </dt>
                <dd className="tabular-nums font-medium text-[#0B1220]">
                  {record.issuedAt}
                </dd>
              </div>
            )}
          </dl>

          {record.note && (
            <div className="border-t border-[#E2E6EC] pt-4">
              <p className="text-xs text-[#64748B] mb-1">Achievement Note</p>
              <p className="text-sm leading-relaxed text-[#334155]">
                {record.note}
              </p>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md bg-[#0B1220] px-5 py-2 text-xs font-medium text-white hover:bg-[#1E293B] transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface HomeCourseScholarshipsSectionProps {
  courseScholarships: CourseScholarshipWinner[];
  loading?: boolean;
  embedded?: boolean;
  onSeeAll: () => void;
}

export function HomeCourseScholarshipsSection({
  courseScholarships,
  loading = false,
  embedded = false,
  onSeeAll,
}: HomeCourseScholarshipsSectionProps) {
  const [selectedRecord, setSelectedRecord] =
    useState<UnifiedScholarshipRecord | null>(null);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({});

  const featured = useMemo(
    () =>
      sortCourseScholarshipsTopRecent(courseScholarships)
        .slice(0, embedded ? 2 : 4)
        .map(toUnifiedFromCourse),
    [courseScholarships, embedded]
  );

  const card = (
    <>
      <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6EC] bg-[#FAF8F3] px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Award className="h-5 w-5 text-[#A66E12] shrink-0" />
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0B1220] leading-tight">
              Top Course Scholarship Recipients
            </h2>
          </div>

          <button
            type="button"
            onClick={onSeeAll}
            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bn font-semibold text-[#0B1220] hover:bg-[#0B1220] hover:text-white hover:border-[#0B1220] transition-colors"
          >
            সকল
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className={embedded ? 'px-5 py-6' : 'px-6 py-8'}>
          {loading ? (
            <div
              className={`grid grid-cols-1 gap-5 sm:grid-cols-2 ${
                embedded ? '' : 'lg:grid-cols-4'
              } place-items-center`}
            >
              {(embedded ? [0, 1] : [0, 1, 2, 3]).map((idx) => (
                <div
                  key={idx}
                  className="ssp-regular-octagon w-full max-w-[240px] aspect-square bg-[#F1F5F9] animate-pulse"
                />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="py-5 text-center space-y-1">
              <p className="font-bn text-sm font-medium text-[#334155]">
                কোর্স পরীক্ষার বৃত্তিপ্রাপ্ত শিক্ষার্থীদের তথ্য প্রকাশিত হলে এখানে প্রদর্শিত হবে।
              </p>
              <p className="text-xs text-[#64748B]">
                Verified course scholarship recipients are automatically showcased here once published.
              </p>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-5 sm:grid-cols-2 place-items-center ${
                embedded
                  ? featured.length === 1
                    ? 'sm:grid-cols-1'
                    : ''
                  : featured.length === 1
                  ? 'lg:grid-cols-1'
                  : featured.length === 2
                  ? 'lg:grid-cols-2 max-w-2xl mx-auto'
                  : featured.length === 3
                  ? 'lg:grid-cols-3 max-w-4xl mx-auto'
                  : 'lg:grid-cols-4'
              }`}
            >
              {featured.map((item) => (
                <OctagonScholarshipCard
                  key={item.uid}
                  record={item}
                  maxWidthClass={embedded ? 'max-w-[232px]' : 'max-w-[252px]'}
                  avatarSizeClass={embedded ? 'h-[62px] w-[62px]' : 'h-[70px] w-[70px]'}
                  photoFailed={Boolean(brokenPhotos[item.uid])}
                  onPhotoError={() =>
                    setBrokenPhotos((prev) => ({
                      ...prev,
                      [item.uid]: true,
                    }))
                  }
                  onClick={() => setSelectedRecord(item)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedRecord && (
        <ScholarshipDetailModal
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
        />
      )}
    </>
  );

  if (embedded) return card;

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-12 sm:px-6 lg:px-8">
      {card}
    </section>
  );
}

interface AboutScholarshipSectionProps {
  courseScholarships: CourseScholarshipWinner[];
  scholarshipWinners: ScholarshipWinner[];
  loading?: boolean;
  initialFilter?: ScholarshipFilterTab;
  initialExpanded?: boolean;
}

const ABOUT_INITIAL_COUNT = 3;

export function AboutScholarshipSection({
  courseScholarships,
  scholarshipWinners,
  loading = false,
  initialFilter = 'all',
  initialExpanded = false,
}: AboutScholarshipSectionProps) {
  const [filter, setFilter] = useState<ScholarshipFilterTab>(initialFilter);
  const [showAll, setShowAll] = useState(initialExpanded);
  const [selectedRecord, setSelectedRecord] =
    useState<UnifiedScholarshipRecord | null>(null);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  useEffect(() => {
    if (initialExpanded) setShowAll(true);
  }, [initialExpanded]);

  const allRecords = useMemo(() => {
    const combined = [
      ...courseScholarships.map(toUnifiedFromCourse),
      ...scholarshipWinners.map(toUnifiedFromExam),
    ];
    return combined.sort((a, b) => {
      if ((b.createdAtMs || 0) !== (a.createdAtMs || 0)) {
        return (b.createdAtMs || 0) - (a.createdAtMs || 0);
      }
      return b.tierScore - a.tierScore;
    });
  }, [courseScholarships, scholarshipWinners]);

  const filteredRecords = useMemo(() => {
    if (filter === 'course') {
      return sortCourseScholarshipsTopRecent(courseScholarships).map(
        toUnifiedFromCourse
      );
    }
    if (filter === 'exam') {
      return allRecords.filter((r) => r.source === 'exam');
    }
    return allRecords;
  }, [allRecords, courseScholarships, filter]);

  const visibleRecords = showAll
    ? filteredRecords
    : filteredRecords.slice(0, ABOUT_INITIAL_COUNT);
  const hasMore = filteredRecords.length > ABOUT_INITIAL_COUNT;
  const hasBothSources =
    courseScholarships.length > 0 && scholarshipWinners.length > 0;

  return (
    <section
      id="scholarships"
      className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 border-b border-[#E2E6EC] scroll-mt-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#A66E12]">
            Academic Distinctions
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#0B1220]">
            Recent Scholarship Recipients
          </h2>
          <p className="mt-2 font-bn text-sm text-[#475569]">
            সাম্প্রতিক কোর্স পরীক্ষা ও শিক্ষাবৃত্তি মূল্যায়নে কৃতিত্বপূর্ণ ফলাফল অর্জনকারী শিক্ষার্থীরা।
          </p>
        </div>

        {(hasBothSources || filter !== 'all') && (
          <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
            {(
              [
                { id: 'all', label: `All (${allRecords.length})` },
                { id: 'course', label: `Course Exam (${courseScholarships.length})` },
                { id: 'exam', label: `Scholarship Exam (${scholarshipWinners.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
                  setShowAll(false);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  filter === tab.id
                    ? 'bg-white text-[#0B1220] shadow-sm'
                    : 'text-[#475569] hover:text-[#0B1220]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 place-items-center">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="ssp-regular-octagon w-full max-w-[272px] aspect-square bg-[#E2E6EC]/60 animate-pulse"
            />
          ))}
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E6EC] bg-white px-6 py-10 text-center space-y-1.5">
          <Award className="mx-auto h-6 w-6 text-[#A66E12]" />
          <p className="font-bn text-sm font-medium text-[#334155]">
            এখনো এই ক্যাটাগরিতে কোনো বৃত্তিপ্রাপ্ত শিক্ষার্থীর তথ্য প্রকাশিত হয়নি।
          </p>
          <p className="text-xs text-[#64748B]">
            Published scholarship winners will appear here automatically.
          </p>
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-1 gap-8 sm:grid-cols-2 place-items-center ${
              visibleRecords.length === 1
                ? 'lg:grid-cols-1 max-w-sm mx-auto'
                : visibleRecords.length === 2
                ? 'lg:grid-cols-2 max-w-2xl mx-auto'
                : 'lg:grid-cols-3 max-w-5xl mx-auto'
            }`}
          >
            {visibleRecords.map((record) => (
              <OctagonScholarshipCard
                key={record.uid}
                record={record}
                maxWidthClass="max-w-[272px]"
                avatarSizeClass="h-[78px] w-[78px]"
                photoFailed={Boolean(brokenPhotos[record.uid])}
                onPhotoError={() =>
                  setBrokenPhotos((prev) => ({
                    ...prev,
                    [record.uid]: true,
                  }))
                }
                onClick={() => setSelectedRecord(record)}
              />
            ))}
          </div>

          {hasMore && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-6 py-2.5 text-sm font-medium text-[#0B1220] hover:bg-[#0B1220] hover:text-white hover:border-[#0B1220] transition-colors whitespace-nowrap"
              >
                {showAll
                  ? 'Show Less'
                  : `See All (${filteredRecords.length})`}
                <ArrowRight
                  className={`h-4 w-4 transition-transform ${
                    showAll ? '-rotate-90' : ''
                  }`}
                />
              </button>
            </div>
          )}
        </>
      )}

      {selectedRecord && (
        <ScholarshipDetailModal
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
        />
      )}
    </section>
  );
}
