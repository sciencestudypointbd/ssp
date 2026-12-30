import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ImagePlus,
  Loader2,
  Mail,
  MessageCircle,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useState } from 'react';
import {
  ADMISSION_STEPS,
  AdmissionRecord,
  ProgramId,
  PROGRAMS,
  SavedRegistration,
  SITE_INFO,
} from '../data/siteData';
import {
  compressImageToMax60KB,
  MAX_PHOTO_BYTES,
  verifyRegistrationFromFirestore,
} from '../lib/firebaseService';
import { verifyRegistrationFromSheet } from '../lib/googleSheets';

interface AdmissionSectionProps {
  onOpenRegister: () => void;
  onSubmitAdmission: (record: AdmissionRecord) => Promise<{
    syncedToSheet: boolean;
    sheetError?: string;
    savedToFirestore?: boolean;
    firestoreError?: string;
  }>;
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
  const [verifySource, setVerifySource] = useState<'sheet' | 'firestore' | null>(
    null
  );
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [existingAdmissionInfo, setExistingAdmissionInfo] = useState<{
    status: 'Pending' | 'Confirmed';
    rollNo: string;
  } | null>(null);

  // Course selection populated from verified record
  const [programId, setProgramId] = useState<ProgramId>('hsc');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);

  // Admission form fields (Email, Date of Birth, Address, Photo <= 60KB, Auto-filled Reg No)
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [photoInfo, setPhotoInfo] = useState<{
    sizeBytes: number;
    wasResized: boolean;
    originalBytes: number;
  } | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [completedRecord, setCompletedRecord] =
    useState<AdmissionRecord | null>(null);
  const [syncInfo, setSyncInfo] = useState<{
    syncedToSheet: boolean;
    sheetError?: string;
    savedToFirestore?: boolean;
    firestoreError?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const activeProgram = PROGRAMS.find((p) => p.id === programId)!;

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = regInput.trim().toUpperCase();
    if (!cleaned) {
      setVerifyError(
        'অনুগ্রহ করে আপনার রেজিস্ট্রেশন নম্বর (যেমন: SSP-REG-2026-0001) লিখুন।'
      );
      return;
    }

    setVerifyError(null);
    setExistingAdmissionInfo(null);
    setVerifying(true);

    try {
      // 1) Check Google Apps Script first (preserves existing Sheets verification flow)
      const sheetResult = await verifyRegistrationFromSheet(cleaned);
      if (sheetResult.found && sheetResult.registration) {
        if (sheetResult.alreadyAdmitted && sheetResult.existingRollNo) {
          setVerifiedReg(sheetResult.registration);
          setVerifySource('sheet');
          setExistingAdmissionInfo({
            status: 'Confirmed',
            rollNo: sheetResult.existingRollNo,
          });
          return;
        }

        // Also check if already submitted as Pending/Confirmed in Firestore
        const fsCheck = await verifyRegistrationFromFirestore(cleaned);
        if (fsCheck.existingAdmission) {
          setVerifiedReg(sheetResult.registration);
          setVerifySource('sheet');
          setExistingAdmissionInfo(fsCheck.existingAdmission);
          return;
        }

        setVerifiedReg(sheetResult.registration);
        setVerifySource('sheet');
        setProgramId(sheetResult.registration.programId);
        setSelectedSubjects(sheetResult.registration.subjects);
        setFormError(null);
        setStep('course');
        return;
      }

      // 2) Fallback: exact single-document lookup in Firestore (supports instant SSP-REG-YYYY-XXXX verification)
      const fsResult = await verifyRegistrationFromFirestore(cleaned);
      if (fsResult.found && fsResult.registration) {
        if (fsResult.existingAdmission) {
          setVerifiedReg(fsResult.registration);
          setVerifySource('firestore');
          setExistingAdmissionInfo(fsResult.existingAdmission);
          return;
        }

        setVerifiedReg(fsResult.registration);
        setVerifySource('firestore');
        setProgramId(fsResult.registration.programId);
        setSelectedSubjects(fsResult.registration.subjects);
        setFormError(null);
        setStep('course');
        return;
      }

      setVerifiedReg(null);
      setVerifyError(
        sheetResult.error ||
          'এই রেজিস্ট্রেশন নম্বরটি Google Sheets বা ডাটাবেজে পাওয়া যায়নি। আগে রেজিস্ট্রেশন সম্পন্ন করুন।'
      );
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

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setPhotoBusy(true);
    try {
      const result = await compressImageToMax60KB(file);
      setPhotoBase64(result.dataUrl);
      setPhotoInfo({
        sizeBytes: result.sizeBytes,
        wasResized: result.wasResized,
        originalBytes: result.originalBytes,
      });
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'ছবি প্রক্রিয়াকরণে সমস্যা হয়েছে। অনুগ্রহ করে ৬০ কেবির কম ছবি দিন।'
      );
    } finally {
      setPhotoBusy(false);
    }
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
      rollNo: 'PENDING',
      regNo: verifiedReg.refId.trim().toUpperCase(),
      studentName: verifiedReg.studentName,
      phone: verifiedReg.phone,
      institution: verifiedReg.institution || '',
      programId,
      programTitle: activeProgram.title,
      subjects: selectedSubjects,
      email: email.trim(),
      dateOfBirth,
      address: address.trim(),
      photoBase64: photoBase64 || '',
      status: 'Pending',
      admittedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };

    try {
      const result = await onSubmitAdmission(record);
      if (result.firestoreError && !result.savedToFirestore) {
        setFormError(result.firestoreError);
        return;
      }
      setCompletedRecord(record);
      setSyncInfo(result);
      setStep('done');
    } finally {
      setSubmitting(false);
    }
  };

  const buildSummary = (rec: AdmissionRecord) =>
    [
      `Admission Application — Science Study Point.bd`,
      `Status: ${rec.status || 'Pending Approval'}`,
      `Registration No: ${rec.regNo}`,
      `Student Name: ${rec.studentName}`,
      `Phone / WhatsApp: ${rec.phone}`,
      `Program: ${rec.programTitle}`,
      `Subjects: ${rec.subjects.join(', ')}`,
      `Email: ${rec.email}`,
      `Date of Birth: ${rec.dateOfBirth}`,
      `Address: ${rec.address}`,
      `Submitted At: ${rec.admittedAt}`,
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
    setVerifySource(null);
    setExistingAdmissionInfo(null);
    setEmail('');
    setDateOfBirth('');
    setAddress('');
    setPhotoBase64('');
    setPhotoInfo(null);
    setPhotoError(null);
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
            Admission &amp; Approval
          </h2>
          <p className="mt-3 font-bn text-[15px] leading-relaxed text-[#475569]">
            যাচাইকৃত <strong>রেজিস্ট্রেশন নম্বর</strong> দিলে ভর্তি ফর্ম খুলবে। আবেদন জমা দেওয়ার পর স্ট্যাটাস <strong>Pending</strong> থাকবে; Admin অনুমোদন করলে অটোমেটিক <strong>Roll No</strong> তৈরি হয়ে ইমেইলে পাঠানো হবে।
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

        {/* STEP 1: Verify Registration Number */}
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
                  <span className="font-mono-num text-[#0B1220]">
                    SSP-REG-2026-0001
                  </span>
                  ) লিখে যাচাই করুন। তথ্য মিললেই ভর্তি ফর্ম চালু হবে।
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
                    setExistingAdmissionInfo(null);
                  }}
                  placeholder="e.g. SSP-REG-2026-0001"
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
                    Verify Reg No
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {existingAdmissionInfo && verifiedReg && (
              <div
                className={`rounded-lg border p-4 space-y-1.5 ${
                  existingAdmissionInfo.status === 'Confirmed'
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-amber-200 bg-amber-50/80'
                }`}
              >
                <p className="text-sm font-semibold text-[#0B1220] flex items-center gap-2">
                  {existingAdmissionInfo.status === 'Confirmed' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <Clock className="h-4 w-4 text-amber-700" />
                  )}
                  {existingAdmissionInfo.status === 'Confirmed' ? (
                    <>
                      Admission Confirmed — Roll:{' '}
                      <span className="font-mono-num">
                        {existingAdmissionInfo.rollNo}
                      </span>
                    </>
                  ) : (
                    'Admission Application Pending Approval'
                  )}
                </p>
                <p className="font-bn text-sm text-[#334155]">
                  {existingAdmissionInfo.status === 'Confirmed'
                    ? `${verifiedReg.studentName} (${verifiedReg.refId})-এর ভর্তি ইতিমধ্যেই অনুমোদিত হয়েছে।`
                    : `${verifiedReg.studentName} (${verifiedReg.refId})-এর ভর্তি আবেদন জমা আছে এবং Admin অনুমোদনের অপেক্ষায় (Pending) রয়েছে। অনুমোদন হলে আপনার ইমেইলে Roll No পাঠানো হবে।`}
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

        {/* STEP 2: Course Selection */}
        {step === 'course' && verifiedReg && (
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E6EC] pb-4">
              <div>
                <p className="text-xs font-medium text-emerald-800">
                  Verified ({verifySource === 'firestore' ? 'Database' : 'Google Sheets'}) · Reg No:{' '}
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

        {/* STEP 3: Admission Form (with <= 60KB Photo Upload) */}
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
                  Verified &amp; auto-filled.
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
              <p className="mt-1 font-bn text-xs text-[#64748B]">
                ভর্তি অনুমোদিত হলে এই ইমেইলেই আপনার কনফার্মেশন ও Roll No পাঠানো হবে।
              </p>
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

            {/* Student Photo Upload (<= 60 KB auto-resized Base64) */}
            <div className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <label
                    htmlFor="adm-photo"
                    className="block text-sm font-medium text-[#0B1220]"
                  >
                    Student Photo{' '}
                    <span className="font-bn text-xs text-[#64748B]">
                      (পাসপোর্ট সাইজ ছবি · সর্বোচ্চ ৬০ কেবি)
                    </span>
                  </label>
                  <p className="font-bn text-xs text-[#64748B] mt-0.5">
                    ছবি ৬০ কেবির বেশি হলে অটোমেটিক রিসাইজ/কমপ্রেস করে Base64 হিসেবে সেভ করা হবে।
                  </p>
                </div>
                <span className="font-mono-num text-[11px] font-medium text-[#A66E12]">
                  Max {Math.round(MAX_PHOTO_BYTES / 1024)} KB
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md border border-[#CBD5E1] bg-white flex items-center justify-center">
                  {photoBase64 ? (
                    <img
                      src={photoBase64}
                      alt="Uploaded student preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="h-6 w-6 text-[#94A3B8]" />
                  )}
                </div>

                <div className="flex-1 min-w-[200px] space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor="adm-photo"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#0B1220] hover:bg-[#F1F5F9] transition-colors"
                    >
                      {photoBusy ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <ImagePlus className="h-3.5 w-3.5 text-[#A66E12]" />
                          {photoBase64 ? 'Change Photo' : 'Upload Photo'}
                        </>
                      )}
                    </label>
                    <input
                      id="adm-photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="sr-only"
                    />
                    {photoBase64 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoBase64('');
                          setPhotoInfo(null);
                          setPhotoError(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-md px-2.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>

                  {photoInfo && (
                    <p
                      className={`font-bn text-xs ${
                        photoInfo.wasResized
                          ? 'text-amber-800'
                          : 'text-emerald-800'
                      }`}
                    >
                      {photoInfo.wasResized
                        ? `সতর্কবার্তা: মূল ছবিটি বড় (${(
                            photoInfo.originalBytes / 1024
                          ).toFixed(1)} KB) ছিল, তাই অটো-রিসাইজ করে ${(
                            photoInfo.sizeBytes / 1024
                          ).toFixed(1)} KB করা হয়েছে।`
                        : `ছবি সফলভাবে যুক্ত হয়েছে (${(
                            photoInfo.sizeBytes / 1024
                          ).toFixed(1)} KB)।`}
                    </p>
                  )}

                  {photoError && (
                    <p className="font-bn text-xs font-medium text-red-700">
                      {photoError}
                    </p>
                  )}
                </div>
              </div>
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
                disabled={submitting || photoBusy}
                className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Admission Application'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 4: Pending Approval Confirmation & Application Slip */}
        {step === 'done' && completedRecord && (
          <div className="space-y-6">
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-5 flex items-start gap-3 print-hidden">
              <Clock className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[#0B1220]">
                  Admission Application Submitted (Pending Approval)
                </h3>
                <p className="font-bn text-sm text-[#334155]">
                  আপনার ভর্তির আবেদন সফলভাবে জমা হয়েছে এবং বর্তমানে{' '}
                  <strong>Pending</strong> অবস্থায় আছে। Admin অনুমোদন করলেই অটোমেটিক{' '}
                  <strong>Roll No</strong> তৈরি হয়ে আপনার ইমেইল ({completedRecord.email})-এ পাঠানো হবে।
                </p>
                {syncInfo?.savedToFirestore && (
                  <p className="text-xs font-medium text-emerald-800">
                    Saved in Firebase Firestore (Status: Pending).
                  </p>
                )}
              </div>
            </div>

            <div className="print-sheet rounded-2xl border border-[#CBD5E1] bg-white overflow-hidden shadow-sm">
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
                      Admission Application Slip · {SITE_INFO.address}
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-[11px] tracking-wider text-[#D99A26]">
                    Application Status
                  </p>
                  <p className="font-mono-num text-xl font-semibold text-amber-300">
                    PENDING APPROVAL
                  </p>
                </div>
              </div>

              <div className="p-6 sm:p-8 flex flex-col-reverse sm:flex-row gap-6 justify-between">
                <div className="flex-1 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                  <div>
                    <p className="text-xs text-[#64748B]">Registration No</p>
                    <p className="mt-0.5 font-mono-num font-semibold text-[#0B1220]">
                      {completedRecord.regNo}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64748B]">Submitted Date</p>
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

                {completedRecord.photoBase64 && (
                  <div className="h-28 w-24 shrink-0 overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#F8F9FB]">
                    <img
                      src={completedRecord.photoBase64}
                      alt={completedRecord.studentName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 print-hidden">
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
                  `Admission Pending ${completedRecord.regNo} — ${completedRecord.studentName}`
                )}&body=${encodeURIComponent(buildSummary(completedRecord))}`}
                target="_top"
                className="inline-flex items-center gap-2 rounded-md border border-[#E2E6EC] bg-white px-4 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
              >
                <Mail className="h-4 w-4 text-[#A66E12]" />
                Email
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
