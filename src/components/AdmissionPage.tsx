import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  Mail,
  MessageCircle,
  Printer,
  Search,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import {
  ADMISSION_STEPS,
  AdmissionRecord,
  ProgramId,
  PROGRAMS,
  SavedRegistration,
  SITE_INFO,
} from '../data/siteData';

interface AdmissionPageProps {
  registrations: SavedRegistration[];
  admissions: AdmissionRecord[];
  sheetsConnected: boolean;
  sheetUrl?: string;
  onOpenSheetsModal: () => void;
  onOpenRegister: () => void;
  onSubmitAdmission: (record: AdmissionRecord) => Promise<{
    syncedToSheet: boolean;
    sheetError?: string;
  }>;
}

function generateNextRoll(existing: AdmissionRecord[]): string {
  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const rec of existing) {
    const match = rec.rollNo.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxSeq) maxSeq = n;
    }
  }
  const next = String(maxSeq + 1).padStart(3, '0');
  return `SSP-${year}-${next}`;
}

export function AdmissionPage({
  registrations,
  admissions,
  sheetsConnected,
  sheetUrl,
  onOpenSheetsModal,
  onOpenRegister,
  onSubmitAdmission,
}: AdmissionPageProps) {
  const [step, setStep] = useState<'verify' | 'course' | 'form' | 'done'>('verify');
  const [regInput, setRegInput] = useState('');
  const [verifiedReg, setVerifiedReg] = useState<SavedRegistration | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Student info (populated from verified reg or manual entry if not found locally)
  const [studentName, setStudentName] = useState('');
  const [phone, setPhone] = useState('');
  const [programId, setProgramId] = useState<ProgramId>('hsc');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);

  // Exact 4 requested Admission fields
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [completedRecord, setCompletedRecord] = useState<AdmissionRecord | null>(
    null
  );
  const [syncInfo, setSyncInfo] = useState<{
    syncedToSheet: boolean;
    sheetError?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const activeProgram = PROGRAMS.find((p) => p.id === programId)!;

  const selectExistingRegistration = (reg: SavedRegistration) => {
    setRegInput(reg.refId);
    setVerifiedReg(reg);
    setManualMode(false);
    setStudentName(reg.studentName);
    setPhone(reg.phone);
    setProgramId(reg.programId);
    setSelectedSubjects(reg.subjects);
    setVerifyError(null);
    setStep('course');
  };

  const handleVerify = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = regInput.trim().toUpperCase();
    if (!cleaned) {
      setVerifyError('অনুগ্রহ করে আপনার রেজিস্ট্রেশন নম্বর (যেমন: SSP-123456) লিখুন।');
      return;
    }

    const found = registrations.find(
      (r) => r.refId.trim().toUpperCase() === cleaned
    );

    if (found) {
      selectExistingRegistration(found);
      return;
    }

    // Check if they already completed admission with this Reg No
    const alreadyAdmitted = admissions.find(
      (a) => a.regNo.trim().toUpperCase() === cleaned
    );
    if (alreadyAdmitted) {
      setCompletedRecord(alreadyAdmitted);
      setSyncInfo({ syncedToSheet: sheetsConnected });
      setStep('done');
      return;
    }

    setVerifyError(
      'এই রেজিস্ট্রেশন নম্বরটি খুঁজে পাওয়া যায়নি। আগে রেজিস্ট্রেশন না করে থাকলে "Register Now" এ ক্লিক করুন, অথবা অন্য ডিভাইসে রেজিস্ট্রেশন করে থাকলে নিচের বাটন থেকে এগিয়ে যান।'
    );
  };

  const handleProceedManual = () => {
    const cleaned = regInput.trim().toUpperCase();
    if (!cleaned) {
      setVerifyError('আগে আপনার রেজিস্ট্রেশন নম্বর লিখুন।');
      return;
    }
    setVerifiedReg(null);
    setManualMode(true);
    setVerifyError(null);
    setStep('course');
  };

  const toggleSubject = (title: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(title) ? prev.filter((item) => item !== title) : [...prev, title]
    );
  };

  const handleCourseContinue = () => {
    if (selectedSubjects.length === 0) {
      setFormError('অনুগ্রহ করে অন্তত একটি বিষয় (Course/Subject) নির্বাচন করুন।');
      return;
    }
    setFormError(null);
    setStep('form');
  };

  const handleAdmissionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (manualMode && !studentName.trim()) {
      setFormError('অনুগ্রহ করে শিক্ষার্থীর নাম লিখুন।');
      return;
    }
    if (manualMode && phone.trim().length < 7) {
      setFormError('অনুগ্রহ করে সঠিক মোবাইল/হোয়াটসঅ্যাপ নম্বর লিখুন।');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('অনুগ্রহ করে একটি সঠিক Email ঠিকানা লিখুন।');
      return;
    }
    if (!dateOfBirth) {
      setFormError('অনুগ্রহ করে জন্ম তারিখ (Date of Birth) নির্বাচন করুন।');
      return;
    }
    if (!address.trim()) {
      setFormError('অনুগ্রহ করে সম্পূর্ণ ঠিকানা (Address) লিখুন।');
      return;
    }

    setFormError(null);
    setSubmitting(true);

    const rollNo = generateNextRoll(admissions);
    const record: AdmissionRecord = {
      rollNo,
      regNo: (verifiedReg?.refId || regInput).trim().toUpperCase(),
      studentName: (verifiedReg?.studentName || studentName).trim(),
      phone: (verifiedReg?.phone || phone).trim(),
      programId,
      programTitle: activeProgram.title,
      subjects: selectedSubjects,
      email: email.trim(),
      dateOfBirth,
      address: address.trim(),
      admittedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };

    try {
      const result = await onSubmitAdmission(record);
      setCompletedRecord(record);
      setSyncInfo(result);
      setStep('done');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  const buildSummary = (rec: AdmissionRecord) =>
    [
      `Admission Confirmation — Science Study Point.bd`,
      `Admission Roll: ${rec.rollNo}`,
      `Registration No: ${rec.regNo}`,
      `Student Name: ${rec.studentName}`,
      `Phone / WhatsApp: ${rec.phone}`,
      `Program: ${rec.programTitle}`,
      `Subjects: ${rec.subjects.join(', ')}`,
      `Email: ${rec.email}`,
      `Date of Birth: ${rec.dateOfBirth}`,
      `Address: ${rec.address}`,
      `Admitted At: ${rec.admittedAt}`,
    ].join('\n');

  const handleCopy = async (rec: AdmissionRecord) => {
    try {
      await navigator.clipboard.writeText(buildSummary(rec));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const resetFlow = () => {
    setStep('verify');
    setRegInput('');
    setVerifiedReg(null);
    setManualMode(false);
    setStudentName('');
    setPhone('');
    setEmail('');
    setDateOfBirth('');
    setAddress('');
    setSelectedSubjects([]);
    setVerifyError(null);
    setFormError(null);
    setCompletedRecord(null);
    setSyncInfo(null);
  };

  return (
    <div className="pb-16">
      {/* Header Banner */}
      <section className="border-b border-[#E2E6EC] bg-white physics-grid">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-wide text-[#A66E12]">
                Student Admission Portal · {SITE_INFO.shortName}
              </p>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B1220]">
                Admission &amp; Roll Confirmation
              </h1>
              <p className="mt-3 font-bn text-base leading-relaxed text-[#475569]">
                আগে রেজিস্ট্রেশন করা শিক্ষার্থীরা তাদের <strong>রেজিস্ট্রেশন নম্বর</strong> দিয়ে কোর্স নির্বাচন করে ভর্তি ফর্ম পূরণ করুন এবং তাৎক্ষণিক আপনার <strong>ভর্তি রোল</strong> সংগ্রহ করুন।
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenSheetsModal}
              className="inline-flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB] transition-colors self-start md:self-auto shrink-0"
            >
              <FileSpreadsheet className="h-4 w-4 text-[#137333]" />
              {sheetsConnected ? 'Google Sheets Connected' : 'Connect Google Sheets'}
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 pt-12 sm:px-6 lg:px-8">
        {/* Step Progress */}
        {step !== 'done' && (
          <div className="mb-8 grid grid-cols-3 gap-2 sm:gap-4 border-b border-[#E2E6EC] pb-5">
            {(
              [
                { id: 'verify', num: '01', label: 'Reg No Verify' },
                { id: 'course', num: '02', label: 'Select Course' },
                { id: 'form', num: '03', label: 'Admission Form' },
              ] as const
            ).map((s) => {
              const order = { verify: 0, course: 1, form: 2, done: 3 };
              const active = step === s.id;
              const passed = order[step] > order[s.id];
              return (
                <div key={s.id} className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono-num text-xs font-semibold ${
                      active
                        ? 'bg-[#0B1220] text-white'
                        : passed
                        ? 'bg-[#D99A26] text-[#0B1220]'
                        : 'bg-[#E2E6EC] text-[#64748B]'
                    }`}
                  >
                    {passed ? <Check className="h-3.5 w-3.5" /> : s.num}
                  </span>
                  <span
                    className={`text-xs sm:text-sm font-medium truncate ${
                      active || passed ? 'text-[#0B1220]' : 'text-[#64748B]'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* STEP 1: Verify Registration Number */}
        {step === 'verify' && (
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#0B1220]">
                Enter Your Registration Number
              </h2>
              <p className="mt-1 font-bn text-sm text-[#475569]">
                রেজিস্ট্রেশনের সময় পাওয়া নম্বরটি (যেমন: <span className="font-mono-num text-[#0B1220]">SSP-123456</span>) নিচে লিখুন।
              </p>
            </div>

            <form onSubmit={handleVerify} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="text"
                  value={regInput}
                  onChange={(e) => {
                    setRegInput(e.target.value);
                    setVerifyError(null);
                  }}
                  placeholder="e.g. SSP-123456"
                  className="w-full rounded-md border border-[#CBD5E1] bg-white pl-10 pr-4 py-2.5 font-mono-num text-base uppercase text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] transition-colors whitespace-nowrap"
              >
                Verify &amp; Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {verifyError && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-3">
                <p className="font-bn text-sm text-amber-950">{verifyError}</p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenRegister}
                    className="rounded-md bg-[#0B1220] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E293B]"
                  >
                    Register First
                  </button>
                  {regInput.trim().length >= 3 && (
                    <button
                      type="button"
                      onClick={handleProceedManual}
                      className="rounded-md border border-[#0B1220]/30 bg-white px-4 py-2 text-xs font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
                    >
                      Continue with {regInput.trim().toUpperCase()}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Quick lookup chips from saved / synced registrations */}
            {registrations.length > 0 && (
              <div className="border-t border-[#E2E6EC] pt-5 space-y-3">
                <p className="text-xs font-medium text-[#64748B]">
                  Recent Registrations {sheetsConnected ? '(Device + Google Sheet)' : '(Saved on this device)'}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {registrations.slice(0, 6).map((reg) => (
                    <button
                      key={reg.refId}
                      type="button"
                      onClick={() => selectExistingRegistration(reg)}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] px-3.5 py-2.5 text-left hover:border-[#D99A26] hover:bg-[#FDF6E7]/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#0B1220]">
                          {reg.studentName}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          <span className="font-mono-num">{reg.refId}</span> · {reg.programTitle.replace(' Program', '')}
                        </p>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-[#E2E6EC] pt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <p className="font-bn text-[#475569]">
                এখনো রেজিস্ট্রেশন করেননি?
              </p>
              <button
                type="button"
                onClick={onOpenRegister}
                className="font-medium text-[#A66E12] hover:text-[#0B1220] transition-colors inline-flex items-center gap-1"
              >
                Complete Registration First
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Course Selection */}
        {step === 'course' && (
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E6EC] pb-4">
              <div>
                <p className="text-xs font-medium text-[#A66E12]">
                  Verified Reg No:{' '}
                  <span className="font-mono-num font-semibold">
                    {verifiedReg?.refId || regInput.trim().toUpperCase()}
                  </span>
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#0B1220]">
                  Select Course for Admission
                </h2>
                {verifiedReg && (
                  <p className="mt-1 text-sm text-[#475569]">
                    Student: <strong className="text-[#0B1220]">{verifiedReg.studentName}</strong> · {verifiedReg.phone}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setStep('verify')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0B1220]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change Reg No
              </button>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-[#0B1220]">
                Choose Program
              </p>
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#F1F5F9] p-1">
                {PROGRAMS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setProgramId(p.id);
                      setSelectedSubjects([]);
                      setFormError(null);
                    }}
                    className={`rounded-md px-2 py-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap truncate ${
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
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {activeProgram.courses.map((course) => {
                  const checked = selectedSubjects.includes(course.title);
                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => {
                        toggleSubject(course.title);
                        setFormError(null);
                      }}
                      className={`rounded-lg border p-4 text-left transition-colors ${
                        checked
                          ? 'border-[#0B1220] bg-[#0B1220] text-white'
                          : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#0B1220]'
                      }`}
                    >
                      <span className="block text-sm font-semibold">
                        {course.title}
                      </span>
                      <span
                        className={`block font-bn text-xs mt-1 ${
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

            {formError && (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                {formError}
              </p>
            )}

            <div className="flex justify-between items-center border-t border-[#E2E6EC] pt-5">
              <button
                type="button"
                onClick={() => setStep('verify')}
                className="rounded-md border border-[#E2E6EC] px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#F8F9FB]"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleCourseContinue}
                className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B]"
              >
                Proceed to Admission Form
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Admission Form (Email, Date of Birth, Address, Auto-filled Reg No) */}
        {step === 'form' && (
          <form
            onSubmit={handleAdmissionSubmit}
            className="rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8 space-y-6"
            noValidate
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E6EC] pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0B1220]">
                  Admission Form
                </h2>
                <p className="mt-1 text-sm text-[#475569]">
                  {activeProgram.title} · {selectedSubjects.join(', ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('course')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0B1220]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change Course
              </button>
            </div>

            {manualMode && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-lg bg-[#F8F9FB] border border-[#E2E6EC] p-4">
                <div>
                  <label
                    htmlFor="adm-name"
                    className="mb-1.5 block text-sm font-medium text-[#0B1220]"
                  >
                    Student Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="adm-name"
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Full name"
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
                  />
                </div>
                <div>
                  <label
                    htmlFor="adm-phone"
                    className="mb-1.5 block text-sm font-medium text-[#0B1220]"
                  >
                    Phone / WhatsApp <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="adm-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 font-mono-num text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {/* 1. Previous Registration Number (Auto-filled & read-only) */}
              <div>
                <label
                  htmlFor="adm-regno"
                  className="mb-1.5 block text-sm font-medium text-[#0B1220]"
                >
                  Previous Registration No{' '}
                  <span className="font-bn text-xs text-[#64748B]">
                    (পূর্বের রেজি নং)
                  </span>
                </label>
                <input
                  id="adm-regno"
                  type="text"
                  readOnly
                  value={(verifiedReg?.refId || regInput).trim().toUpperCase()}
                  className="w-full rounded-md border border-[#D99A26]/50 bg-[#FDF6E7] px-3.5 py-2.5 font-mono-num text-sm font-semibold text-[#0B1220] cursor-not-allowed focus:outline-none"
                />
                <p className="mt-1 text-xs text-[#64748B]">
                  Auto-filled from your verified registration.
                </p>
              </div>

              {/* 2. Date of Birth */}
              <div>
                <label
                  htmlFor="adm-dob"
                  className="mb-1.5 block text-sm font-medium text-[#0B1220]"
                >
                  Date of Birth{' '}
                  <span className="font-bn text-xs text-[#64748B]">
                    (জন্ম তারিখ)
                  </span>{' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="adm-dob"
                  type="date"
                  required
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 font-mono-num text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
                />
              </div>
            </div>

            {/* 3. Email */}
            <div>
              <label
                htmlFor="adm-email"
                className="mb-1.5 block text-sm font-medium text-[#0B1220]"
              >
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@example.com"
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
              />
            </div>

            {/* 4. Address */}
            <div>
              <label
                htmlFor="adm-address"
                className="mb-1.5 block text-sm font-medium text-[#0B1220]"
              >
                Full Address{' '}
                <span className="font-bn text-xs text-[#64748B]">(ঠিকানা)</span>{' '}
                <span className="text-red-600">*</span>
              </label>
              <textarea
                id="adm-address"
                rows={3}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Village / Road, Post Office, Upazila, District"
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30 resize-none"
              />
            </div>

            {formError && (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E6EC] pt-5">
              <button
                type="button"
                onClick={() => setStep('course')}
                className="rounded-md border border-[#E2E6EC] px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#F8F9FB]"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Admission & Get Roll'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 4: Confirmation & Admission Roll Slip */}
        {step === 'done' && completedRecord && (
          <div className="space-y-6">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 flex items-start gap-3 print:hidden">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[#0B1220]">
                  Admission Completed! Your Roll Number is Ready
                </h2>
                <p className="font-bn text-sm text-[#334155]">
                  আপনার ভর্তি সফলভাবে সম্পন্ন হয়েছে। নিচের <strong>ভর্তি রোল</strong> ও রসিদটি সংরক্ষণ করুন।
                </p>
                {syncInfo?.syncedToSheet ? (
                  <p className="text-xs font-medium text-emerald-800">
                    Saved directly to Google Sheets (Admission tab).{' '}
                    {sheetUrl && (
                      <a
                        href={sheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        View Sheet
                      </a>
                    )}
                  </p>
                ) : (
                  <p className="text-xs text-[#475569]">
                    Saved on this device.{' '}
                    {syncInfo?.sheetError
                      ? `Google Sheets note: ${syncInfo.sheetError}`
                      : 'Connect Google Sheets to sync this entry to the Admission tab.'}
                  </p>
                )}
              </div>
            </div>

            {/* Printable Admission Slip */}
            <div className="rounded-2xl border border-[#CBD5E1] bg-white overflow-hidden shadow-sm">
              <div className="bg-[#0B1220] px-6 py-5 text-white flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/ssp_logo.png"
                    alt="SSP Logo"
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-full object-cover ring-1 ring-[#D99A26]/50"
                  />
                  <div>
                    <p className="font-display text-lg font-semibold">
                      {SITE_INFO.brandName}
                    </p>
                    <p className="text-xs text-[#CBD5E1]">
                      Official Admission Confirmation Slip · {SITE_INFO.address}
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-[11px] uppercase tracking-wider text-[#D99A26]">
                    Admission Roll
                  </p>
                  <p className="font-mono-num text-2xl font-semibold text-white">
                    {completedRecord.rollNo}
                  </p>
                </div>
              </div>

              <div className="p-6 sm:p-8 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                <div>
                  <p className="text-xs text-[#64748B]">Registration No</p>
                  <p className="mt-0.5 font-mono-num font-semibold text-[#0B1220]">
                    {completedRecord.regNo}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Admission Date</p>
                  <p className="mt-0.5 font-medium text-[#0B1220]">
                    {completedRecord.admittedAt}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Student Name</p>
                  <p className="mt-0.5 font-semibold text-[#0B1220]">
                    {completedRecord.studentName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Phone / WhatsApp</p>
                  <p className="mt-0.5 font-mono-num text-[#0B1220]">
                    {completedRecord.phone}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Program</p>
                  <p className="mt-0.5 font-medium text-[#0B1220]">
                    {completedRecord.programTitle}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Subjects</p>
                  <p className="mt-0.5 font-medium text-[#0B1220]">
                    {completedRecord.subjects.join(', ')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Email</p>
                  <p className="mt-0.5 break-all text-[#0B1220]">
                    {completedRecord.email}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Date of Birth</p>
                  <p className="mt-0.5 font-mono-num text-[#0B1220]">
                    {completedRecord.dateOfBirth}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-[#64748B]">Address</p>
                  <p className="mt-0.5 text-[#0B1220]">
                    {completedRecord.address}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B]"
              >
                <Printer className="h-4 w-4" />
                Print Slip
              </button>
              <button
                type="button"
                onClick={() => handleCopy(completedRecord)}
                className="inline-flex items-center gap-2 rounded-md border border-[#E2E6EC] bg-white px-4 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <a
                href={`mailto:${SITE_INFO.email}?subject=${encodeURIComponent(
                  `Admission Roll ${completedRecord.rollNo} — ${completedRecord.studentName}`
                )}&body=${encodeURIComponent(buildSummary(completedRecord))}`}
                target="_top"
                className="inline-flex items-center gap-2 rounded-md border border-[#E2E6EC] bg-white px-4 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
              >
                <Mail className="h-4 w-4 text-[#A66E12]" />
                Email
              </a>
              <a
                href={SITE_INFO.messengerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-[#0084FF] px-4 py-2 text-sm font-medium text-white hover:bg-[#0073E0]"
              >
                Messenger
              </a>
              <a
                href={`https://wa.me/${SITE_INFO.whatsappIntl}?text=${encodeURIComponent(
                  buildSummary(completedRecord)
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-[#16A34A] px-4 py-2 text-sm font-medium text-white hover:bg-[#15803D]"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
              <button
                type="button"
                onClick={resetFlow}
                className="ml-auto text-xs font-medium text-[#475569] hover:text-[#0B1220]"
              >
                New Admission
              </button>
            </div>
          </div>
        )}

        {/* Saved Admissions List */}
        {admissions.length > 0 && step === 'verify' && (
          <div className="mt-10 space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#0B1220]">
              Completed Admissions ({admissions.length})
            </h3>
            <div className="divide-y divide-[#E2E6EC] rounded-xl border border-[#E2E6EC] bg-white">
              {admissions.slice(0, 6).map((adm) => (
                <button
                  key={adm.rollNo}
                  type="button"
                  onClick={() => {
                    setCompletedRecord(adm);
                    setSyncInfo({ syncedToSheet: sheetsConnected });
                    setStep('done');
                  }}
                  className="flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-[#F8F9FB] transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0B1220]">
                      {adm.studentName}{' '}
                      <span className="font-mono-num text-xs font-medium text-[#A66E12]">
                        · Roll: {adm.rollNo}
                      </span>
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Reg: <span className="font-mono-num">{adm.regNo}</span> · {adm.programTitle} · {adm.subjects.join(', ')}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#0B1220] shrink-0">
                    View Slip
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 3-Step Overview */}
        <div className="mt-14 border-t border-[#E2E6EC] pt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {ADMISSION_STEPS.map((s) => (
            <div key={s.number} className="space-y-1.5">
              <p className="font-mono-num text-xs font-semibold text-[#A66E12]">
                {s.number}.
              </p>
              <p className="text-sm font-semibold text-[#0B1220]">{s.title}</p>
              <p className="text-xs leading-relaxed text-[#475569]">
                {s.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
