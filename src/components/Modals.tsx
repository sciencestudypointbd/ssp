import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  MessageCircle,
  Pin,
  Search,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { OfficialNoticeDocument } from './OfficialNoticeDocument';
import { PdfViewerBlock } from './PdfViewerBlock';
import { cleanBdPhone, isValidBdPhone } from '../lib/firebaseService';
import {
  ALL_COURSES,
  CourseItem,
  NoticeItem,
  PageView,
  ProgramId,
  PROGRAMS,
  REGISTRATION_PROGRAMS,
  SavedRegistration,
  SITE_INFO,
  STUDY_RESOURCES,
  StudyResource,
  TuitionWaiverRequest,
} from '../data/siteData';
import { getDiscountedPrice } from '../lib/platformService';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}

function ModalShell({
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-2xl',
  children,
}: ModalShellProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-xl bg-white shadow-2xl border border-[#E2E6EC] overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E6EC] px-6 py-5 shrink-0">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0B1220] leading-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-sm text-[#475569]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto ssp-thin-scroll px-6 py-6">{children}</div>
      </div>
    </div>
  );
}

/* ---------- 1. Course Detail Modal ---------- */
export function CourseDetailModal({
  course,
  isUnlocked = false,
  isPending = false,
  tuitionWaiver = null,
  onBuy,
  onOpenPortal,
  onClose,
  onEnroll,
}: {
  course: CourseItem;
  isUnlocked?: boolean;
  isPending?: boolean;
  tuitionWaiver?: TuitionWaiverRequest | null;
  onBuy?: (course: CourseItem) => void;
  onOpenPortal?: () => void;
  onClose: () => void;
  onEnroll: (programId: ProgramId, subjectTitle: string) => void;
}) {
  const priceInfo = getDiscountedPrice(course.price || 0, tuitionWaiver, course.programId);
  return (
    <ModalShell
      title={course.title}
      subtitle={`${course.programTitle}${course.subject ? ` › ${course.subject}` : ''}${course.batchName ? ` › ${course.batchName}` : ''} · ${course.code}`}
      onClose={onClose}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          {course.batchName && (
            <span className="rounded bg-[#F1F5F9] border border-[#CBD5E1] px-2.5 py-0.5 text-xs font-semibold text-[#0B192C]">
              {course.batchName}
            </span>
          )}
          {course.isPaid ? (
            priceInfo.applied ? (
              <>
                <span className="rounded bg-[#0B192C] px-2.5 py-0.5 text-xs font-bold text-[#C59B27] font-mono-num">
                  Paid Batch · <span className="line-through text-slate-400 mr-1">৳{priceInfo.originalPrice}</span>
                  <span className="text-emerald-300">৳{priceInfo.finalPrice}</span>
                </span>
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  {priceInfo.discountPercent}% Waiver
                </span>
              </>
            ) : (
              <span className="rounded bg-[#0B192C] px-2.5 py-0.5 text-xs font-bold text-[#C59B27] font-mono-num">
                Paid Batch · ৳{course.price || 0}
              </span>
            )
          ) : (
            <span className="rounded bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
              Free Curriculum
            </span>
          )}
          {isUnlocked && (
            <span className="rounded bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
              ✓ Enrolled / Unlocked
            </span>
          )}
          {!isUnlocked && isPending && (
            <span className="rounded bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
              Payment Pending (যাচাই চলছে)
            </span>
          )}
        </div>

        <div className="space-y-2">
          <p className="font-bn text-base font-medium text-[#A66E12]">
            {course.bnTitle}
          </p>
          <p className="text-[15px] leading-relaxed text-[#0F172A]">
            {course.summary}
          </p>
          <p className="font-bn text-sm leading-relaxed text-[#475569]">
            {course.bnSummary}
          </p>
        </div>

        {course.topics && course.topics.length > 0 && (
          <div className="border-t border-[#E2E6EC] pt-5">
            <h3 className="text-sm font-semibold text-[#0B1220] mb-3">
              Key Syllabus Topics
            </h3>
            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {course.topics.map((topic, idx) => (
                <li
                  key={topic}
                  className="flex items-start gap-2.5 text-sm text-[#334155]"
                >
                  <span className="font-mono-num text-xs text-[#A66E12] mt-0.5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-[#E2E6EC] pt-5 text-sm">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Teaching Focus</p>
            <p className="mt-1 text-[#0F172A]">{course.focus}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#64748B]">Medium</p>
            <p className="mt-1 text-[#0F172A]">{course.medium}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E2E6EC] pt-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#E2E6EC] px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#F8F9FB] transition-colors"
          >
            Close
          </button>

          {course.isPaid ? (
            isUnlocked ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPortal?.();
                }}
                className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
              >
                Open Recorded Classes in User Panel
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : isPending ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPortal?.();
                }}
                className="inline-flex items-center gap-2 rounded-md bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700 transition-colors"
              >
                View Pending Payment
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBuy?.(course);
                }}
                className="inline-flex items-center gap-2 rounded-md bg-[#C59B27] px-5 py-2 text-sm font-bold text-[#0B192C] hover:bg-[#b58d21] transition-colors"
              >
                Buy Batch (৳{priceInfo.applied ? priceInfo.finalPrice : course.price || 0})
                <ArrowRight className="h-4 w-4" />
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onOpenPortal) {
                  onOpenPortal();
                } else {
                  onEnroll(course.programId, course.title);
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F1F5F9] px-5 py-2 text-sm font-bold text-[#0B1220] hover:border-[#C59B27] hover:bg-[#FEF8E7] hover:text-[#8A5A0A] transition-colors"
            >
              Sign in _Buy this
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

/* ---------- 2. Notice Detail Modal (Official Letterhead, Single Heading & Signature) ---------- */
export function NoticeDetailModal({
  notice,
  officialSignatureUrl,
  onClose,
}: {
  notice: NoticeItem;
  officialSignatureUrl?: string;
  onClose: () => void;
}) {
  const hasPdf = Boolean(notice.pdfData || notice.pdfUrl);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  const heading = notice.bnTitle?.trim() || notice.title;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full ${
          hasPdf ? 'max-w-4xl' : 'max-w-2xl'
        } max-h-[90vh] flex flex-col rounded-xl bg-white shadow-2xl border border-[#E2E6EC] overflow-hidden`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220] transition-colors"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <div className="overflow-y-auto ssp-thin-scroll px-6 py-6 sm:px-8 sm:py-7">
          <OfficialNoticeDocument
            heading={heading}
            date={notice.date}
            body={notice.contentBn}
            pinned={notice.pinned}
            officialSignatureUrl={officialSignatureUrl}
            attachment={
              hasPdf ? (
                <PdfViewerBlock
                  pdfUrl={notice.pdfUrl}
                  pdfData={notice.pdfData}
                  pdfName={notice.pdfName || `${notice.title}.pdf`}
                  title={notice.title}
                />
              ) : undefined
            }
          />
        </div>

        <div className="border-t border-[#E2E6EC] bg-[#F8F9FB]/70 px-6 py-3 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#0B1220] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- 3. Register Now Modal (Firestore duplicate check + sequential auto-ID) ---------- */
export function RegisterModal({
  initialProgramId = 'hsc',
  initialSubject,
  onSaveRegistration,
  onClose,
}: {
  initialProgramId?: ProgramId;
  initialSubject?: string;
  onSaveRegistration: (record: SavedRegistration) => Promise<{
    duplicate?: boolean;
    existingRegNo?: string;
    regNo?: string;
    firestoreError?: string;
  }>;
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [syncResult, setSyncResult] = useState<{
    duplicate?: boolean;
    existingRegNo?: string;
    firestoreError?: string;
  } | null>(null);
  const [duplicateRegNo, setDuplicateRegNo] = useState<string | null>(null);
  const [studentName, setStudentName] = useState('');
  const [phone, setPhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [programId, setProgramId] = useState<ProgramId>(initialProgramId);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(() =>
    initialSubject ? [initialSubject] : []
  );
  const [goal, setGoal] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] =
    useState<SavedRegistration | null>(null);
  const [copied, setCopied] = useState(false);

  const activeProgram =
    REGISTRATION_PROGRAMS.find((p) => p.id === programId) ||
    REGISTRATION_PROGRAMS[0];

  const handleProgramSwitch = (nextId: ProgramId) => {
    setProgramId(nextId);
    setSelectedSubjects([]);
  };

  const toggleSubject = (title: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(title)
        ? prev.filter((item) => item !== title)
        : [...prev, title]
    );
  };

  const buildMessage = (rec: SavedRegistration) =>
    [
      `Registration — Science Study Point.bd`,
      `Reg No: ${rec.refId}`,
      `Student Name: ${rec.studentName}`,
      `Phone/WhatsApp: ${rec.phone}`,
      `Institution: ${rec.institution || 'Not specified'}`,
      `Program: ${rec.programTitle}`,
      rec.subjects.length > 0 ? `Subjects: ${rec.subjects.join(', ')}` : '',
      rec.goal ? `Note: ${rec.goal}` : '',
    ]
      .filter(Boolean)
      .join('\n');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    const cleanedPhone = cleanBdPhone(phone);
    if (!isValidBdPhone(phone)) {
      setError(
        'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678 অথবা +8801712345678)।'
      );
      return;
    }

    setError(null);
    setDuplicateRegNo(null);
    setSubmitting(true);

    const draftRecord: SavedRegistration = {
      refId: '',
      studentName: studentName.trim(),
      phone: cleanedPhone,
      institution: institution.trim(),
      programId,
      programTitle: activeProgram.title,
      subjects: selectedSubjects,
      goal: goal.trim(),
      submittedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };

    try {
      const result = await onSaveRegistration(draftRecord);
      if (result.duplicate && result.existingRegNo) {
        setDuplicateRegNo(result.existingRegNo);
        return;
      }
      if (result.firestoreError && !result.regNo) {
        setError(result.firestoreError);
        return;
      }
      const finalRecord: SavedRegistration = {
        ...draftRecord,
        refId: result.regNo || `REG-20${Math.floor(10000 + Math.random() * 90000)}`,
      };
      setSyncResult(result);
      setSubmittedRecord(finalRecord);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async (rec: SavedRegistration) => {
    try {
      await navigator.clipboard.writeText(buildMessage(rec));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard fallback ignored
    }
  };

  return (
    <ModalShell
      title="Student Registration"
      subtitle="Science Study Point.bd · অনলাইন রেজিস্ট্রেশন"
      onClose={onClose}
    >
      {duplicateRegNo ? (
        <div className="space-y-6">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 space-y-2">
            <h3 className="text-base font-semibold text-[#0B1220]">
              Already Registered for {activeProgram.title}
            </h3>
            <p className="font-bn text-sm text-[#334155] leading-relaxed">
              এই মোবাইল নম্বর দিয়ে <strong>{activeProgram.title}</strong>-এ ইতিমধ্যেই রেজিস্ট্রেশন করা আছে।
            </p>
            <div className="mt-3 rounded-md border border-[#D99A26]/40 bg-white px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#64748B]">
                  Your Existing Registration No
                </p>
                <p className="font-mono-num text-xl font-semibold text-[#0B1220]">
                  {duplicateRegNo}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(duplicateRegNo);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] px-3 py-1.5 text-xs font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#E2E6EC] pt-4">
            <button
              type="button"
              onClick={() => setDuplicateRegNo(null)}
              className="rounded-md border border-[#E2E6EC] px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#F8F9FB]"
            >
              Try Another Number
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md bg-[#0B1220] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B]"
            >
              Close
            </button>
          </div>
        </div>
      ) : submittedRecord ? (
        <div className="space-y-6">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-5 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-[#0B1220]">
                Registration Submitted Successfully
              </h3>
              <p className="text-sm text-[#334155]">
                Your Registration No:{' '}
                <span className="font-mono-num font-semibold text-[#0B1220]">
                  {submittedRecord.refId}
                </span>
                . Save this number safely—you will need it to verify inside the Courses page.
              </p>
              <p className="text-xs font-medium text-emerald-800">
                Saved securely.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#64748B]">Student</span>
              <span className="font-medium text-[#0B1220] text-right">
                {submittedRecord.studentName}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#64748B]">Phone / WhatsApp</span>
              <span className="font-mono-num text-[#0B1220]">
                {submittedRecord.phone}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#64748B]">Program</span>
              <span className="text-[#0B1220]">
                {submittedRecord.programTitle}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#64748B]">Subjects</span>
              <span className="text-right text-[#0B1220]">
                {submittedRecord.subjects.join(', ')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => handleCopy(submittedRecord)}
              className="inline-flex items-center gap-2 rounded-md border border-[#E2E6EC] px-3.5 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB] transition-colors"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-700" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied ? 'Copied' : 'Copy Summary'}
            </button>
            <a
              href={`mailto:${SITE_INFO.email}?subject=${encodeURIComponent(
                `Registration ${submittedRecord.refId} — ${submittedRecord.studentName}`
              )}&body=${encodeURIComponent(buildMessage(submittedRecord))}`}
              target="_top"
              className="inline-flex items-center gap-2 rounded-md border border-[#E2E6EC] px-3.5 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB] transition-colors"
            >
              <Mail className="h-4 w-4 text-[#A66E12]" />
              Send via Email
            </a>
            <a
              href={SITE_INFO.messengerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-[#0084FF] px-4 py-2 text-sm font-medium text-white hover:bg-[#0073E0] transition-colors"
            >
              Messenger
            </a>
            <a
              href={`https://wa.me/${SITE_INFO.whatsappIntl}?text=${encodeURIComponent(
                buildMessage(submittedRecord)
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-[#16A34A] px-4 py-2 text-sm font-medium text-white hover:bg-[#15803D] transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
          </div>

          <div className="border-t border-[#E2E6EC] pt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSubmittedRecord(null);
                setSyncResult(null);
                setStudentName('');
                setPhone('');
                setInstitution('');
                setGoal('');
                setSelectedSubjects([]);
              }}
              className="text-xs font-medium text-[#475569] hover:text-[#0B1220]"
            >
              Submit another registration
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md bg-[#0B1220] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#1E293B]"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-name"
                className="mb-1.5 block text-sm font-medium text-[#0B1220]"
              >
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-name"
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g. Nazmul Rana"
                className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
              />
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="mb-1.5 block text-sm font-medium text-[#0B1220]"
              >
                Phone / WhatsApp <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2 font-mono-num text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-institution"
              className="mb-1.5 block text-sm font-medium text-[#0B1220]"
            >
              School / College / University
            </label>
            <input
              id="reg-institution"
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="e.g. ABC Government College"
              className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-[#0B1220]">
              Program <span className="text-red-600">*</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg bg-[#F1F5F9] p-1">
              {REGISTRATION_PROGRAMS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleProgramSwitch(p.id)}
                  className={`rounded-md px-2 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap truncate ${
                    programId === p.id
                      ? 'bg-white text-[#0B1220] shadow-xs'
                      : 'text-[#475569] hover:text-[#0B1220]'
                  }`}
                >
                  {p.shortLabel}
                </button>
              ))}
            </div>
            <p className="mt-1.5 font-bn text-[11px] text-[#64748B]">
              শুধু প্রোগ্রাম সিলেক্ট করলেই হবে — আলাদাভাবে বিষয় নির্বাচন করতে হবে না।
            </p>
          </div>

          <div>
            <label
              htmlFor="reg-goal"
              className="mb-1.5 block text-sm font-medium text-[#0B1220]"
            >
              Learning Note / Preferred Batch Time (Optional)
            </label>
            <textarea
              id="reg-goal"
              rows={2}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Need help with Physics 1st paper numericals, evening batch preferred."
              className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30 resize-none"
            />
          </div>

          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E2E6EC] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#E2E6EC] px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#F8F9FB] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Submitting...' : 'Submit Registration'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

/* ---------- 4. Study Resource Formula Modal ---------- */
export function ResourceModal({
  resource,
  onClose,
}: {
  resource: StudyResource;
  onClose: () => void;
}) {
  return (
    <ModalShell
      title={resource.title}
      subtitle={`${resource.category} · ${resource.level}`}
      onClose={onClose}
    >
      <div className="space-y-6">
        <div>
          <p className="font-bn text-sm font-medium text-[#A66E12]">
            {resource.bnTitle}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#475569]">
            {resource.summary}
          </p>
        </div>

        <div className="divide-y divide-[#E2E6EC] rounded-lg border border-[#E2E6EC]">
          {resource.formulas.map((f) => (
            <div
              key={f.name}
              className="p-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-semibold text-[#0B1220]">{f.name}</p>
                <p className="text-xs text-[#64748B]">{f.note}</p>
              </div>
              <p className="font-mono-num text-sm font-medium text-[#0B1220] bg-[#F8F9FB] px-3 py-1.5 rounded-md sm:text-right shrink-0">
                {f.equation}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-lg bg-[#FDF6E7] border border-[#D99A26]/30 p-4">
          <p className="text-xs font-semibold text-[#A66E12] mb-1">
            Study Tip (সহজ কৌশল)
          </p>
          <p className="font-bn text-sm leading-relaxed text-[#0B1220]">
            {resource.tipBn}
          </p>
        </div>
      </div>
    </ModalShell>
  );
}

/* ---------- 5. Global Search Modal ---------- */
export function SearchModal({
  courses = ALL_COURSES,
  onClose,
  onSelectCourse,
  onSelectResource,
  onNavigate,
}: {
  courses?: CourseItem[];
  onClose: () => void;
  onSelectCourse: (course: CourseItem) => void;
  onSelectResource: (res: StudyResource) => void;
  onNavigate: (page: PageView, sectionId?: string) => void;
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  const q = query.trim().toLowerCase();

  const matchedCourses = useMemo(
    () =>
      courses.filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.bnTitle.includes(q) ||
          c.programTitle.toLowerCase().includes(q) ||
          c.topics.some((t) => t.toLowerCase().includes(q))
      ).slice(0, 6),
    [courses, q]
  );

  const matchedResources = useMemo(
    () =>
      STUDY_RESOURCES.filter(
        (r) =>
          !q ||
          r.title.toLowerCase().includes(q) ||
          r.bnTitle.includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.summary.toLowerCase().includes(q)
      ).slice(0, 5),
    [q]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0B1220]/60 px-4 pt-20 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Search Science Study Point"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-[#E2E6EC] bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[#E2E6EC] px-4 py-3.5">
          <Search className="h-4.5 w-4.5 text-[#64748B] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses, chapters, formulas, ICT..."
            className="w-full bg-transparent text-sm text-[#0B1220] placeholder:text-[#94A3B8] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0B1220]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {!q && (
            <div className="px-2 pb-2 flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('courses');
                }}
                className="rounded-md border border-[#E2E6EC] px-2.5 py-1.5 text-[#334155] hover:bg-[#F8F9FB]"
              >
                Courses
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('projects');
                }}
                className="rounded-md border border-[#E2E6EC] px-2.5 py-1.5 text-[#334155] hover:bg-[#F8F9FB]"
              >
                Project Page
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('presentations');
                }}
                className="rounded-md border border-[#E2E6EC] px-2.5 py-1.5 text-[#334155] hover:bg-[#F8F9FB]"
              >
                Presentation
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('notes');
                }}
                className="rounded-md border border-[#E2E6EC] px-2.5 py-1.5 text-[#334155] hover:bg-[#F8F9FB]"
              >
                Notes &amp; Suggestion
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('about');
                }}
                className="rounded-md border border-[#E2E6EC] px-2.5 py-1.5 text-[#334155] hover:bg-[#F8F9FB]"
              >
                About
              </button>
            </div>
          )}

          {matchedCourses.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-xs font-medium text-[#64748B]">
                Courses &amp; Programs
              </p>
              <div className="space-y-1">
                {matchedCourses.map((course) => (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectCourse(course);
                    }}
                    className="w-full rounded-md px-3 py-2 text-left hover:bg-[#F8F9FB] transition-colors flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0B1220]">
                        {course.title}{' '}
                        <span className="font-bn text-xs text-[#64748B]">
                          · {course.bnTitle}
                        </span>
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {course.programTitle}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedResources.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-xs font-medium text-[#64748B]">
                Study Sheets &amp; Formulas
              </p>
              <div className="space-y-1">
                {matchedResources.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectResource(res);
                    }}
                    className="w-full rounded-md px-3 py-2 text-left hover:bg-[#F8F9FB] transition-colors flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0B1220]">
                        {res.title}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {res.category} · {res.level}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedCourses.length === 0 && matchedResources.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-[#64748B]">
              No matching courses or study guides found for "{query}".
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
