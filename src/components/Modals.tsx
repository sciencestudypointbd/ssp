import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  MessageCircle,
  Search,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ADMISSION_STEPS,
  ALL_COURSES,
  CourseItem,
  PageView,
  ProgramId,
  PROGRAMS,
  SavedRegistration,
  SITE_INFO,
  STUDY_RESOURCES,
  StudyResource,
} from '../data/siteData';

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
        <div className="overflow-y-auto px-6 py-6">{children}</div>
      </div>
    </div>
  );
}

/* ---------- 1. Course Detail Modal ---------- */
export function CourseDetailModal({
  course,
  onClose,
  onEnroll,
}: {
  course: CourseItem;
  onClose: () => void;
  onEnroll: (programId: ProgramId, subjectTitle: string) => void;
}) {
  return (
    <ModalShell
      title={course.title}
      subtitle={`${course.programTitle} · ${course.code}`}
      onClose={onClose}
    >
      <div className="space-y-6">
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
          <button
            type="button"
            onClick={() => onEnroll(course.programId, course.title)}
            className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E293B] transition-colors"
          >
            Register for {course.title}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ---------- 2. Admission Details Modal ---------- */
export function AdmissionModal({
  onClose,
  onOpenRegister,
}: {
  onClose: () => void;
  onOpenRegister: () => void;
}) {
  return (
    <ModalShell
      title="Admission Details"
      subtitle="ভর্তি সংক্রান্ত প্রয়োজনীয় তথ্য · Science Study Point.bd"
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-7">
        <div className="rounded-lg bg-[#FDF6E7] border border-[#D99A26]/30 p-4">
          <p className="font-bn text-sm leading-relaxed text-[#0B1220]">
            এসএসসি, এইচএসসি ও অনার্স (মেজর, নন-মেজর ও কম্পালসরি আইসিটি) পর্যায়ের নতুন ব্যাচে ভর্তি চলছে। বর্তমান ব্যাচের সময়সূচি ও ফি সম্পর্কে জানতে সরাসরি হোয়াটসঅ্যাপে যোগাযোগ করুন অথবা অনলাইনে রেজিস্ট্রেশন ফর্ম পূরণ করুন।
          </p>
        </div>

        {/* 3 Steps */}
        <div>
          <h3 className="text-sm font-semibold text-[#0B1220] mb-4">
            How to Enroll
          </h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {ADMISSION_STEPS.map((step) => (
              <div key={step.number} className="space-y-1.5">
                <p className="font-mono-num text-xs font-semibold text-[#A66E12]">
                  {step.number}.
                </p>
                <p className="text-sm font-semibold text-[#0B1220]">
                  {step.title}
                </p>
                <p className="text-xs leading-relaxed text-[#475569]">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Programs overview */}
        <div className="border-t border-[#E2E6EC] pt-6">
          <h3 className="text-sm font-semibold text-[#0B1220] mb-4">
            Available Programs &amp; Subjects
          </h3>
          <div className="divide-y divide-[#E2E6EC] border border-[#E2E6EC] rounded-lg">
            {PROGRAMS.map((program) => (
              <div
                key={program.id}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0B1220]">
                    {program.title}
                  </p>
                  <p className="text-xs text-[#64748B]">{program.levelLabel}</p>
                </div>
                <p className="text-sm text-[#334155]">
                  {program.courses.map((c) => c.title).join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Direct contact */}
        <div className="border-t border-[#E2E6EC] pt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1 text-sm text-[#334155]">
            <p className="font-medium text-[#0B1220]">
              Direct Inquiry ({SITE_INFO.address})
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569]">
              <a
                href={`https://wa.me/${SITE_INFO.whatsappIntl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono-num hover:text-[#0B1220]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#16A34A]" />
                {SITE_INFO.whatsappDisplay}
              </a>
              <a
                href={`mailto:${SITE_INFO.email}?subject=${encodeURIComponent('Admission Inquiry — Science Study Point.bd')}`}
                target="_top"
                className="inline-flex items-center gap-1.5 hover:text-[#0B1220]"
              >
                <Mail className="h-3.5 w-3.5 text-[#A66E12]" />
                {SITE_INFO.email}
              </a>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href={`https://wa.me/${SITE_INFO.whatsappIntl}?text=${encodeURIComponent(
                'Assalamu Alaikum! I would like to know admission details, batch timing, and fees for Science Study Point.bd.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-[#E2E6EC] px-4 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4 text-[#16A34A]" />
              Ask on WhatsApp
            </a>
            <button
              type="button"
              onClick={onOpenRegister}
              className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B] transition-colors whitespace-nowrap"
            >
              Register Now
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

/* ---------- 3. Register Now Modal ---------- */
export function RegisterModal({
  initialProgramId = 'hsc',
  initialSubject,
  registrations,
  sheetsConnected,
  onSaveRegistration,
  onProceedToAdmission,
  onOpenSheets,
  onClose,
}: {
  initialProgramId?: ProgramId;
  initialSubject?: string;
  registrations: SavedRegistration[];
  sheetsConnected: boolean;
  onSaveRegistration: (record: SavedRegistration) => Promise<{
    syncedToSheet: boolean;
    sheetError?: string;
  }>;
  onProceedToAdmission: () => void;
  onOpenSheets: () => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'form' | 'saved'>('form');
  const [submitting, setSubmitting] = useState(false);
  const [syncResult, setSyncResult] = useState<{
    syncedToSheet: boolean;
    sheetError?: string;
  } | null>(null);
  const savedList = registrations;
  const [studentName, setStudentName] = useState('');
  const [phone, setPhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [programId, setProgramId] = useState<ProgramId>(initialProgramId);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(() =>
    initialSubject ? [initialSubject] : []
  );
  const [goal, setGoal] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<SavedRegistration | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  const activeProgram = PROGRAMS.find((p) => p.id === programId)!;

  const handleProgramSwitch = (nextId: ProgramId) => {
    setProgramId(nextId);
    setSelectedSubjects([]);
  };

  const toggleSubject = (title: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(title) ? prev.filter((item) => item !== title) : [...prev, title]
    );
  };

  const buildMessage = (rec: SavedRegistration) =>
    [
      `Admission Registration — Science Study Point.bd`,
      `Ref ID: ${rec.refId}`,
      `Student Name: ${rec.studentName}`,
      `Phone/WhatsApp: ${rec.phone}`,
      `Institution: ${rec.institution || 'Not specified'}`,
      `Program: ${rec.programTitle}`,
      `Subjects: ${rec.subjects.join(', ')}`,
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
    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(cleanPhone) && cleanPhone.length < 7) {
      setError('Please enter a valid mobile or WhatsApp number (e.g. 01XXXXXXXXX).');
      return;
    }
    if (selectedSubjects.length === 0) {
      setError('Please select at least one subject to enroll in.');
      return;
    }

    setError(null);
    setSubmitting(true);
    const refId = `SSP-${Date.now().toString().slice(-6)}`;
    const record: SavedRegistration = {
      refId,
      studentName: studentName.trim(),
      phone: phone.trim(),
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
      const result = await onSaveRegistration(record);
      setSyncResult(result);
      setSubmittedRecord(record);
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
      subtitle="Science Study Point.bd · অনলাইন ভর্তি রেজিস্ট্রেশন"
      onClose={onClose}
    >
      {/* Switch tabs when saved entries exist */}
      {savedList.length > 0 && !submittedRecord && (
        <div className="mb-5 inline-flex rounded-lg bg-[#F1F5F9] p-1">
          <button
            type="button"
            onClick={() => setTab('form')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === 'form'
                ? 'bg-white text-[#0B1220] shadow-xs'
                : 'text-[#475569] hover:text-[#0B1220]'
            }`}
          >
            New Registration
          </button>
          <button
            type="button"
            onClick={() => setTab('saved')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === 'saved'
                ? 'bg-white text-[#0B1220] shadow-xs'
                : 'text-[#475569] hover:text-[#0B1220]'
            }`}
          >
            Saved Submissions ({savedList.length})
          </button>
        </div>
      )}

      {submittedRecord ? (
        <div className="space-y-6">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-5 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-[#0B1220]">
                Registration Saved Successfully
              </h3>
              <p className="text-sm text-[#334155]">
                Your Registration No:{' '}
                <span className="font-mono-num font-semibold text-[#0B1220]">
                  {submittedRecord.refId}
                </span>
                . Keep this number to complete the Admission Form and get your Roll Number.
              </p>
              {syncResult?.syncedToSheet ? (
                <p className="text-xs font-medium text-emerald-800">
                  Added to Google Sheets (Registration tab).
                </p>
              ) : (
                <p className="text-xs text-[#475569]">
                  {syncResult?.sheetError
                    ? `Google Sheets note: ${syncResult.sheetError}`
                    : 'Saved on this device. '}
                  {!sheetsConnected && (
                    <button
                      type="button"
                      onClick={onOpenSheets}
                      className="underline font-medium text-[#0B1220]"
                    >
                      Connect Google Sheets
                    </button>
                  )}
                </p>
              )}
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
              {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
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
              onClick={() => {
                onClose();
                onProceedToAdmission();
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1220] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1E293B]"
            >
              Go to Admission Page
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : tab === 'saved' ? (
        <div className="space-y-3">
          {savedList.map((rec) => (
            <div
              key={rec.refId}
              className="rounded-lg border border-[#E2E6EC] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold text-[#0B1220]">
                  {rec.studentName}{' '}
                  <span className="font-mono-num text-xs font-normal text-[#64748B]">
                    · {rec.refId}
                  </span>
                </p>
                <p className="text-xs text-[#475569]">
                  {rec.programTitle} · {rec.subjects.join(', ')}
                </p>
                <p className="text-xs text-[#64748B]">
                  Saved {rec.submittedAt} · {rec.phone}
                </p>
              </div>
              <a
                href={`https://wa.me/${SITE_INFO.whatsappIntl}?text=${encodeURIComponent(
                  buildMessage(rec)
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E2E6EC] px-3 py-1.5 text-xs font-medium text-[#0B1220] hover:bg-[#F8F9FB] whitespace-nowrap"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#16A34A]" />
                WhatsApp
              </a>
            </div>
          ))}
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
                placeholder="e.g. Tanvir Ahmed"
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
              placeholder="e.g. Kurigram Government College"
              className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-[#0B1220]">
              Program <span className="text-red-600">*</span>
            </p>
            <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#F1F5F9] p-1">
              {PROGRAMS.map((p) => (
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
                  {p.title.replace(' Program', '')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-[#0B1220]">
              Select Subject(s) <span className="text-red-600">*</span>
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {activeProgram.courses.map((course) => {
                const checked = selectedSubjects.includes(course.title);
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => toggleSubject(course.title)}
                    className={`rounded-md border px-3 py-2.5 text-left text-sm transition-colors ${
                      checked
                        ? 'border-[#0B1220] bg-[#0B1220] text-white'
                        : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#0B1220]'
                    }`}
                  >
                    <span className="block font-medium">{course.title}</span>
                    <span
                      className={`block font-bn text-xs mt-0.5 ${
                        checked ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                      }`}
                    >
                      {course.bnTitle}
                    </span>
                  </button>
                );
              })}
            </div>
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
              {submitting ? 'Saving...' : 'Submit Registration'}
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
  onClose,
  onSelectCourse,
  onSelectResource,
  onNavigate,
  onOpenAdmission,
}: {
  onClose: () => void;
  onSelectCourse: (course: CourseItem) => void;
  onSelectResource: (res: StudyResource) => void;
  onNavigate: (page: PageView, sectionId?: string) => void;
  onOpenAdmission: () => void;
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
      ALL_COURSES.filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.bnTitle.includes(q) ||
          c.programTitle.toLowerCase().includes(q) ||
          c.topics.some((t) => t.toLowerCase().includes(q))
      ).slice(0, 6),
    [q]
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
                  onOpenAdmission();
                }}
                className="rounded-md border border-[#E2E6EC] px-2.5 py-1.5 text-[#334155] hover:bg-[#F8F9FB]"
              >
                Admission Details
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('projects');
                }}
                className="rounded-md border border-[#E2E6EC] px-2.5 py-1.5 text-[#334155] hover:bg-[#F8F9FB]"
              >
                Project Page &amp; Formulas
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('about');
                }}
                className="rounded-md border border-[#E2E6EC] px-2.5 py-1.5 text-[#334155] hover:bg-[#F8F9FB]"
              >
                About Md. Nazmul Huda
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
