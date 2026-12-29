import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  MessageCircle,
  Printer,
  Search,
  ShieldCheck,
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
import { verifyRegistrationFromSheet } from '../lib/googleSheets';

interface AdmissionSectionProps {
  onOpenRegister: () => void;
  onSubmitAdmission: (record: AdmissionRecord) => Promise<{
    syncedToSheet: boolean;
    sheetError?: string;
  }>;
}

function generateAdmissionRoll(): string {
  const year = new Date().getFullYear();
  const suffix = String(Math.floor(100 + Math.random() * 900));
  const tail = Date.now().toString().slice(-2);
  return `SSP-${year}-${suffix}${tail}`;
}

export function AdmissionSection({
  onOpenRegister,
  onSubmitAdmission,
}: AdmissionSectionProps) {
  const [step, setStep] = useState<'verify' | 'course' | 'form' | 'done'>(
    'verify'
  );
  const [regInput, setRegInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifiedReg, setVerifiedReg] = useState<SavedRegistration | null>(
    null
  );
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [alreadyAdmittedRoll, setAlreadyAdmittedRoll] = useState<string | null>(
    null
  );

  // Course selection populated from verified Google Sheets record
  const [programId, setProgramId] = useState<ProgramId>('hsc');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);

  // Admission form fields (Email, Date of Birth, Address, Auto-filled Reg No)
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [completedRecord, setCompletedRecord] =
    useState<AdmissionRecord | null>(null);
  const [syncInfo, setSyncInfo] = useState<{
    syncedToSheet: boolean;
    sheetError?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const activeProgram = PROGRAMS.find((p) => p.id === programId)!;

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = regInput.trim().toUpperCase();
    if (!cleaned) {
      setVerifyError(
        'অনুগ্রহ করে আপনার রেজিস্ট্রেশন নম্বর (যেমন: SSP-123456) লিখুন।'
      );
      return;
    }

    setVerifyError(null);
    setAlreadyAdmittedRoll(null);
    setVerifying(true);

    try {
      const result = await verifyRegistrationFromSheet(cleaned);
      if (!result.found || !result.registration) {
        setVerifiedReg(null);
        setVerifyError(
          result.error ||
            'এই রেজিস্ট্রেশন নম্বরটি Google Sheets-এ পাওয়া যায়নি। আগে রেজিস্ট্রেশন সম্পন্ন করুন।'
        );
        return;
      }

      if (result.alreadyAdmitted && result.existingRollNo) {
        setVerifiedReg(result.registration);
        setAlreadyAdmittedRoll(result.existingRollNo);
        return;
      }

      // Verified successfully from Google Apps Script — unlock Course & Admission form
      setVerifiedReg(result.registration);
      setProgramId(result.registration.programId);
      setSelectedSubjects(result.registration.subjects);
      setFormError(null);
      setStep('course');
    } finally {
      setVerifying(false);
    }
  };

  const toggleSubject = (title: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(title)
        ? prev.filter((item) => item !== title)
        : [...prev, title]
    );
  };

  const handleCourseContinue = () => {
    if (!verifiedReg) {
      setStep('verify');
      return;
    }
    if (selectedSubjects.length === 0) {
      setFormError(
        'অনুগ্রহ করে অন্তত একটি বিষয় (Course/Subject) নির্বাচন করুন।'
      );
      return;
    }
    setFormError(null);
    setStep('form');
  };

  const handleAdmissionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!verifiedReg) {
      setStep('verify');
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

    const record: AdmissionRecord = {
      rollNo: generateAdmissionRoll(),
      regNo: verifiedReg.refId.trim().toUpperCase(),
      studentName: verifiedReg.studentName,
      phone: verifiedReg.phone,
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
    setAlreadyAdmittedRoll(null);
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
    <section
      id="admission-section"
      className="border-t border-[#E2E6EC] bg-[#FFFFFF]/70 scroll-mt-20"
    >
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#A66E12]">
            Verified Admission Portal · {SITE_INFO.shortName}
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0B1220]">
            Admission &amp; Roll Confirmation
          </h2>
          <p className="mt-3 font-bn text-[15px] leading-relaxed text-[#475569]">
            ভর্তি ফর্ম শুধুমাত্র Google Apps Script-এ যাচাইকৃত <strong>রেজিস্ট্রেশন নম্বর</strong> পাওয়া গেলেই খুলবে। এখনো রেজিস্ট্রেশন না করে থাকলে প্রথমে রেজিস্ট্রেশন সম্পন্ন করুন।
          </p>
        </div>

        {/* Step Progress */}
        {step !== 'done' && (
          <div className="mb-8 grid grid-cols-3 gap-2 sm:gap-4 border-b border-[#E2E6EC] pb-5">
            {(
              [
                { id: 'verify', num: '01', label: 'Verify Reg No' },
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

        {/* STEP 1: Verify Registration Number ONLY via Google Apps Script */}
        {step === 'verify' && (
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-[#A66E12]" />
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#0B1220]">
                  Verify Your Registration Number
                </h3>
                <p className="mt-1 font-bn text-sm text-[#475569]">
                  আপনার রেজিস্ট্রেশন নম্বর (যেমন:{' '}
                  <span className="font-mono-num text-[#0B1220]">SSP-123456</span>)
                  লিখে যাচাই করুন। Google Sheets থেকে তথ্য মিললেই ভর্তি ফর্ম চালু হবে।
                </p>
              </div>
            </div>

            <form
              onSubmit={handleVerify}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="text"
                  value={regInput}
                  disabled={verifying}
                  onChange={(e) => {
                    setRegInput(e.target.value);
                    setVerifyError(null);
                    setAlreadyAdmittedRoll(null);
                  }}
                  placeholder="e.g. SSP-123456"
                  className="w-full rounded-md border border-[#CBD5E1] bg-white pl-10 pr-4 py-2.5 font-mono-num text-base uppercase text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30 disabled:opacity-60"
                />
              </div>
              <button
                type="submit"
                disabled={verifying}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {verifying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    Verify from Sheet
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {alreadyAdmittedRoll && verifiedReg && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 space-y-1.5">
                <p className="text-sm font-semibold text-[#0B1220]">
                  Already Admitted — Roll:{' '}
                  <span className="font-mono-num">{alreadyAdmittedRoll}</span>
                </p>
                <p className="font-bn text-sm text-[#334155]">
                  {verifiedReg.studentName} ({verifiedReg.refId})-এর ভর্তি ইতিমধ্যেই সম্পন্ন হয়েছে।
                </p>
              </div>
            )}

            {verifyError && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-800 shrink-0 mt-0.5" />
                <div className="space-y-3">
                  <p className="font-bn text-sm text-amber-950 leading-relaxed">
                    {verifyError}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenRegister}
                    className="rounded-md bg-[#0B1220] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E293B]"
                  >
                    Register First
                  </button>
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

        {/* STEP 2: Course Selection (ONLY after Apps Script verification) */}
        {step === 'course' && verifiedReg && (
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E6EC] pb-4">
              <div>
                <p className="text-xs font-medium text-emerald-800">
                  Verified from Google Sheets · Reg No:{' '}
                  <span className="font-mono-num font-semibold">
                    {verifiedReg.refId}
                  </span>
                </p>
                <h3 className="mt-1 font-display text-2xl font-semibold text-[#0B1220]">
                  Select Course for Admission
                </h3>
                <p className="mt-1 text-sm text-[#475569]">
                  Student:{' '}
                  <strong className="text-[#0B1220]">
                    {verifiedReg.studentName}
                  </strong>
                  {verifiedReg.phone ? ` · ${verifiedReg.phone}` : ''}
                </p>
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

        {/* STEP 3: Admission Form */}
        {step === 'form' && verifiedReg && (
          <form
            onSubmit={handleAdmissionSubmit}
            className="rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8 space-y-6"
            noValidate
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E6EC] pb-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#0B1220]">
                  Admission Form
                </h3>
                <p className="mt-1 text-sm text-[#475569]">
                  {verifiedReg.studentName} · {activeProgram.title} ·{' '}
                  {selectedSubjects.join(', ')}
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

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {/* Previous Registration Number (Auto-filled & read-only) */}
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
                  value={verifiedReg.refId.trim().toUpperCase()}
                  className="w-full rounded-md border border-[#D99A26]/50 bg-[#FDF6E7] px-3.5 py-2.5 font-mono-num text-sm font-semibold text-[#0B1220] cursor-not-allowed focus:outline-none"
                />
                <p className="mt-1 text-xs text-[#64748B]">
                  Verified &amp; auto-filled from Google Sheets.
                </p>
              </div>

              {/* Date of Birth */}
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

            {/* Email */}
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

            {/* Address */}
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

        {/* STEP 4: Confirmation & Printable Admission Slip */}
        {step === 'done' && completedRecord && (
          <div className="space-y-6">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 flex items-start gap-3 print:hidden">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[#0B1220]">
                  Admission Completed! Your Roll Number is Ready
                </h3>
                <p className="font-bn text-sm text-[#334155]">
                  আপনার ভর্তি সফলভাবে সম্পন্ন হয়েছে। নিচের{' '}
                  <strong>ভর্তি রোল</strong> ও রসিদটি প্রিন্ট বা সংরক্ষণ করুন।
                </p>
                {syncInfo?.syncedToSheet ? (
                  <p className="text-xs font-medium text-emerald-800">
                    Sent to Google Sheets (Admission).
                  </p>
                ) : (
                  <p className="text-xs text-[#475569]">
                    {syncInfo?.sheetError
                      ? `Note: ${syncInfo.sheetError}`
                      : 'Please save your admission slip.'}
                  </p>
                )}
              </div>
            </div>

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
                  <p className="text-[11px] tracking-wider text-[#D99A26]">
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
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-700" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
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
                Verify Another Reg No
              </button>
            </div>
          </div>
        )}

        {/* 3-Step Overview */}
        <div className="mt-12 border-t border-[#E2E6EC] pt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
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
      </div>
    </section>
  );
}
