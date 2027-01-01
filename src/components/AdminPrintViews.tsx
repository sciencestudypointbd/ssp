import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Printer, ShieldCheck, X } from 'lucide-react';
import { AdmissionRecord, SITE_INFO } from '../data/siteData';

function formatProgramLabel(rawTitle: string): string {
  const trimmed = (rawTitle || '').trim();
  if (!trimmed) return 'Academic Program';
  return /program$/i.test(trimmed) ? trimmed : `${trimmed} Program`;
}

/* ==================== PRINTABLE ADMISSION FORM (Single A4 Portrait Page) ==================== */

export function PrintableAdmissionForm({
  record,
  signatureUrl,
  onClose,
}: {
  record: AdmissionRecord;
  signatureUrl?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    document.body.classList.add('ssp-printing-portal');
    return () => {
      document.body.classList.remove('ssp-printing-portal');
    };
  }, []);

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B192C]/80 p-4 backdrop-blur-xs print-overlay print-portal print-admission-portal">
      <div className="mx-auto max-w-[780px] space-y-3 print-admission-wrap">
        {/* Toolbar (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-2.5 shadow-lg print-hidden">
          <p className="text-sm font-medium text-[#0B192C]">
            Official Admission Form Preview ·{' '}
            <span className="font-mono-num text-[#8E6D15]">{record.rollNo}</span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-md bg-[#0B192C] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#162842]"
            >
              <Printer className="h-4 w-4 text-[#C59B27]" />
              Print / Save as PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E6EC] text-[#475569] hover:bg-[#F1F5F9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Portrait Sheet (compact so it always fits cleanly on 1 page) */}
        <article className="print-sheet print-admission-sheet rounded-xl border border-[#CBD5E1] bg-white shadow-2xl overflow-hidden text-[#0F172A]">
          {/* Header Banner */}
          <div className="bg-[#0B192C] text-white px-6 py-4 print:px-6 print:py-4 flex items-center justify-between gap-5 border-b-[3px] border-[#C59B27]">
            <div className="flex items-center gap-3.5">
              <img
                src="/assets/ssp_logo.png"
                alt="Science Study Point logo"
                className="h-12 w-12 rounded-full object-cover ring-2 ring-[#C59B27]"
              />
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight leading-tight">
                  {SITE_INFO.brandName}
                </h1>
                <p className="text-[11px] text-[#CBD5E1] mt-0.5">
                  {SITE_INFO.tagline} • {SITE_INFO.address}
                </p>
                <p className="text-[10px] font-mono-num text-[#94A3B8]">
                  WhatsApp: {SITE_INFO.whatsappDisplay} • {SITE_INFO.email}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[9px] uppercase tracking-[0.2em] text-[#C59B27] font-semibold">
                Admission Form
              </p>
              <p className="mt-0.5 font-mono-num text-lg font-semibold text-white">
                {record.rollNo === 'PENDING' ? 'PENDING' : record.rollNo}
              </p>
              <span
                className={`mt-0.5 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[9px] font-semibold ${
                  record.status === 'Confirmed'
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                    : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                }`}
              >
                <ShieldCheck className="h-2.5 w-2.5" />
                {record.status || 'Pending'}
              </span>
            </div>
          </div>

          <div className="px-6 py-5 print:px-6 print:py-5 space-y-4 print:space-y-4">
            {/* Top Meta + Student Photo */}
            <div className="flex flex-col-reverse sm:flex-row print:flex-row sm:items-stretch print:items-stretch justify-between gap-4">
              <div className="flex-1 grid grid-cols-2 gap-3 rounded-lg border border-[#E2E6EC] bg-[#FAF8F3] px-4 py-3 text-xs">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#64748B]">
                    Admission Roll No
                  </p>
                  <p className="mt-0.5 font-mono-num text-sm font-semibold text-[#0B192C]">
                    {record.rollNo}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#64748B]">
                    Registration No
                  </p>
                  <p className="mt-0.5 font-mono-num text-sm font-semibold text-[#8E6D15]">
                    {record.regNo}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#64748B]">
                    Application Date
                  </p>
                  <p className="mt-0.5 font-mono-num font-medium text-[#0B192C]">
                    {record.admittedAt}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#64748B]">
                    Confirmation Date
                  </p>
                  <p className="mt-0.5 font-mono-num font-medium text-[#0B192C]">
                    {record.confirmedAt || '—'}
                  </p>
                </div>
              </div>

              <div className="w-[104px] h-[124px] shrink-0 overflow-hidden rounded-lg border-2 border-[#0B192C]/25 bg-[#F8F9FB] flex items-center justify-center">
                {record.photoBase64 ? (
                  <img
                    src={record.photoBase64}
                    alt={record.studentName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="text-center px-2">
                    <p className="text-[10px] font-medium text-[#64748B]">
                      Passport Photo
                    </p>
                    <p className="text-[9px] text-[#94A3B8] mt-0.5">
                      Not Uploaded
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Student Details Table */}
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#8E6D15] mb-2">
                Student &amp; Program Information
              </h2>
              <table className="w-full border-collapse border border-[#CBD5E1] text-xs">
                <tbody>
                  <tr className="border-b border-[#CBD5E1]">
                    <th className="w-40 bg-[#F8F9FB] px-3.5 py-2 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Student Name
                    </th>
                    <td className="px-3.5 py-2 font-semibold text-[#0B192C]">
                      {record.studentName}
                    </td>
                  </tr>
                  <tr className="border-b border-[#CBD5E1]">
                    <th className="bg-[#F8F9FB] px-3.5 py-2 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Phone / WhatsApp
                    </th>
                    <td className="px-3.5 py-2 font-mono-num text-[#0B192C]">
                      {record.phone}
                    </td>
                  </tr>
                  <tr className="border-b border-[#CBD5E1]">
                    <th className="bg-[#F8F9FB] px-3.5 py-2 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Email Address
                    </th>
                    <td className="px-3.5 py-2 break-all text-[#0B192C]">
                      {record.email}
                    </td>
                  </tr>
                  <tr className="border-b border-[#CBD5E1]">
                    <th className="bg-[#F8F9FB] px-3.5 py-2 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Date of Birth
                    </th>
                    <td className="px-3.5 py-2 font-mono-num text-[#0B192C]">
                      {record.dateOfBirth}
                    </td>
                  </tr>
                  <tr className="border-b border-[#CBD5E1]">
                    <th className="bg-[#F8F9FB] px-3.5 py-2 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Academic Program
                    </th>
                    <td className="px-3.5 py-2 font-semibold text-[#0B192C]">
                      {formatProgramLabel(record.programTitle)}
                    </td>
                  </tr>
                  {record.subjects && record.subjects.length > 0 && (
                    <tr className="border-b border-[#CBD5E1]">
                      <th className="bg-[#F8F9FB] px-3.5 py-2 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                        Enrolled Subjects
                      </th>
                      <td className="px-3.5 py-2 text-[#0B192C]">
                        {record.subjects.join(', ')}
                      </td>
                    </tr>
                  )}
                  {record.institution && (
                    <tr className="border-b border-[#CBD5E1]">
                      <th className="bg-[#F8F9FB] px-3.5 py-2 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                        Institution
                      </th>
                      <td className="px-3.5 py-2 text-[#0B192C]">
                        {record.institution}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <th className="bg-[#F8F9FB] px-3.5 py-2 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Full Address
                    </th>
                    <td className="px-3.5 py-2 text-[#0B192C]">
                      {record.address}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Declaration */}
            <div className="rounded-lg border border-[#C59B27]/35 bg-[#FAF8F3] px-4 py-3 text-[11px] leading-relaxed text-[#334155]">
              <p className="font-semibold text-[#0B192C] mb-0.5">Declaration:</p>
              <p className="font-bn">
                আমি এই মর্মে ঘোষণা করছি যে, উপরে প্রদত্ত সকল তথ্য সঠিক ও সত্য। আমি Science Study Point.bd-এর সকল একাডেমিক নিয়ম-কানুন ও নির্দেশনা মেনে চলতে সম্মত।
              </p>
            </div>

            {/* Signature Blocks: Student Signature & Authorized Signature */}
            <div className="grid grid-cols-2 gap-10 pt-5 print:pt-6 text-center text-xs items-end">
              <div>
                <div className="h-11" />
                <div className="mx-auto max-w-[190px] border-t border-[#0B192C]/60 pt-1.5">
                  <p className="font-semibold text-[#0B192C]">Student Signature</p>
                </div>
              </div>
              <div>
                <div className="h-11 flex items-end justify-center pb-1">
                  {signatureUrl && (
                    <img
                      src={signatureUrl}
                      alt="Authorized signature"
                      className="max-h-11 max-w-[155px] object-contain"
                    />
                  )}
                </div>
                <div className="mx-auto max-w-[210px] border-t border-[#0B192C]/60 pt-1.5">
                  <p className="font-semibold text-[#0B192C]">
                    Authorized Signature
                  </p>
                  <p className="text-[10px] text-[#64748B]">
                    {SITE_INFO.instructorName} • {SITE_INFO.instructorRole}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-[#E2E6EC] pt-2.5 flex items-center justify-between text-[10px] text-[#64748B]">
              <span>Verify at: sspbd.pages.dev</span>
              <span>{SITE_INFO.brandName} • Official Student Copy</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

/* ==================== UNIFIED ROYAL CERTIFICATE DESIGN (A4 Landscape 297mm × 210mm) ==================== */

export interface UnifiedScholarshipCertificateData {
  rollNo: string;
  studentName: string;
  classOrBatchLabel: string;
  institution?: string;
  scholarshipType: string;
  year: string;
  certificateId?: string;
  issueDate?: string;
  note?: string;
  sourceLabel?: string;
}

function formatFullCertificateDate(raw?: string): string {
  if (raw && raw.trim()) return raw.trim();
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function extractSealHeading(rawType: string, fallback = 'Verified'): string {
  const cleaned = (rawType || '').replace(/\(.*?\)/g, '').trim();
  if (!cleaned) return fallback;
  const words = cleaned.split(/\s+/).filter(Boolean);
  const first = words[0];
  if (!first) return fallback;
  return first.length > 14 ? `${first.slice(0, 12)}…` : first;
}

function buildDefaultCertificateId(
  prefix: 'SCH' | 'ACH',
  year: string,
  rawRoll: string
): string {
  const safeYear = (year || String(new Date().getFullYear())).replace(/\D/g, '').slice(0, 4) || String(new Date().getFullYear());
  const cleanRoll = (rawRoll || '00001').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '');
  const padded = /^\d+$/.test(cleanRoll) ? cleanRoll.padStart(5, '0') : cleanRoll;
  return `SSP-${prefix}-${safeYear}-${padded}`;
}

interface RoyalCertificateModalProps {
  mode: 'scholarship' | 'achievement';
  previewLabel: string;
  initialRoll: string;
  initialName: string;
  initialBatchOrClass: string;
  initialCertificateId: string;
  initialTypeOrGrade: string;
  issueDate: string;
  year: string;
  institution?: string;
  subjectsText?: string;
  note?: string;
  signatureUrl?: string;
  onClose: () => void;
}

function RoyalCertificateModal({
  mode,
  previewLabel,
  initialRoll,
  initialName,
  initialBatchOrClass,
  initialCertificateId,
  initialTypeOrGrade,
  issueDate,
  year,
  institution,
  subjectsText,
  note,
  signatureUrl,
  onClose,
}: RoyalCertificateModalProps) {
  const [rollNo, setRollNo] = useState(initialRoll);
  const [studentName, setStudentName] = useState(initialName);
  const [batchOrClass, setBatchOrClass] = useState(initialBatchOrClass);
  const [certificateId, setCertificateId] = useState(initialCertificateId);
  const [typeOrGrade, setTypeOrGrade] = useState(initialTypeOrGrade);
  const [showEditor, setShowEditor] = useState(false);

  useEffect(() => {
    document.body.classList.add('ssp-printing-portal');
    return () => {
      document.body.classList.remove('ssp-printing-portal');
    };
  }, []);

  const isScholarship = mode === 'scholarship';
  const sealTitle = extractSealHeading(typeOrGrade, isScholarship ? 'Scholar' : 'Verified');
  const displayYear = (year || String(new Date().getFullYear())).trim();

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B192C]/85 p-4 backdrop-blur-xs print-overlay print-portal print-certificate-portal">
      <div className="mx-auto max-w-[1122px] space-y-3 print-certificate-wrap">
        {/* Toolbar (hidden when printing) */}
        <div className="rounded-lg bg-white px-4 py-3 shadow-lg print-hidden space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-[#14284b]">
              <Award className="h-4.5 w-4.5 text-[#a67c37]" />
              <span>
                {previewLabel} · <span className="font-semibold">{studentName}</span>{' '}
                <span className="font-mono-num text-xs text-[#a67c37]">
                  (Roll: {rollNo})
                </span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEditor((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#d7b46a] bg-[#fbf7ee] px-3 py-2 text-xs font-semibold text-[#14284b] hover:bg-[#f5ecd7]"
              >
                {showEditor ? 'Hide Fields' : 'Edit Fields'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-md bg-[#14284b] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#1c3562]"
              >
                <Printer className="h-4 w-4 text-[#d7b46a]" />
                Print / Save A4 Landscape PDF
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close certificate"
                className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E6EC] text-[#475569] hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showEditor && (
            <div className="grid grid-cols-1 gap-2.5 border-t border-[#E2E6EC] pt-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Roll No
                </label>
                <input
                  type="text"
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 font-mono-num text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Student Name
                </label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Batch / Class
                </label>
                <input
                  type="text"
                  value={batchOrClass}
                  onChange={(e) => setBatchOrClass(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Certificate ID
                </label>
                <input
                  type="text"
                  value={certificateId}
                  onChange={(e) => setCertificateId(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 font-mono-num text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  {isScholarship ? 'Scholarship Type' : 'Grade / Result'}
                </label>
                <input
                  type="text"
                  value={typeOrGrade}
                  onChange={(e) => setTypeOrGrade(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* Certificate Sheet (exact HTML/CSS design: A4 Landscape 1.414 : 1) */}
        <article className="print-sheet print-certificate-sheet ssp-cert-shell font-cert-sans relative mx-auto w-full p-[26px] aspect-[1.414/1]">
          <div className="relative flex h-full w-full flex-col justify-between border-2 border-[#a67c37] px-8 pt-6 pb-5 sm:px-14 sm:pt-[34px] sm:pb-[30px] overflow-hidden">
            {/* Corner ornaments */}
            <div className="pointer-events-none absolute top-[10px] left-[10px] h-[44px] w-[44px] border-t-[3px] border-l-[3px] border-[#a67c37]" />
            <div className="pointer-events-none absolute top-[10px] right-[10px] h-[44px] w-[44px] border-t-[3px] border-r-[3px] border-[#a67c37]" />
            <div className="pointer-events-none absolute bottom-[10px] left-[10px] h-[44px] w-[44px] border-b-[3px] border-l-[3px] border-[#a67c37]" />
            <div className="pointer-events-none absolute bottom-[10px] right-[10px] h-[44px] w-[44px] border-b-[3px] border-r-[3px] border-[#a67c37]" />

            {/* Header */}
            <div className="relative z-10 text-center">
              <div className="ssp-cert-emblem mx-auto mb-[10px] flex h-[82px] w-[82px] flex-col items-center justify-center rounded-full border-[3px] border-[#a67c37] bg-[#14284b] text-[#d7b46a] font-cinzel">
                <div className="text-[26px] leading-none" aria-hidden="true">
                  ⚛
                </div>
                <div className="mt-[3px] text-[9px] font-bold tracking-[1.2px]">
                  SSP
                </div>
              </div>

              <div className="font-cinzel text-2xl sm:text-[32px] font-extrabold tracking-[2.5px] text-[#14284b] leading-tight">
                SCIENCE STUDY POINT
              </div>
              <div className="mt-1 text-[10px] sm:text-[12px] font-semibold uppercase tracking-[2.8px] text-[#4b5563]">
                {isScholarship
                  ? 'Academic Excellence & Scholarship Program'
                  : 'Academic Excellence & Achievement Program'}
              </div>

              <div className="mt-2.5 sm:mt-3">
                <h1 className="font-cinzel text-2xl sm:text-[44px] font-bold tracking-[2px] text-[#a67c37] leading-[1.15]">
                  {isScholarship
                    ? 'Certificate of Scholarship'
                    : 'Certificate of Achievement'}
                </h1>
              </div>

              <div className="mt-2.5 sm:mt-3 text-xs sm:text-[15px] text-[#4b5563]">
                This certificate is proudly awarded to
              </div>

              <div className="font-script mx-auto mt-1 mb-2 max-w-[720px] border-b-[1.5px] border-[#d7b46a] pb-1 text-4xl sm:text-[62px] text-[#14284b] leading-[1.1]">
                {studentName}
              </div>

              <div className="text-xs sm:text-[14px] font-medium text-[#374151] flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
                <span>
                  <strong className="font-bold text-[#1f2937]">Roll No:</strong>{' '}
                  <span className="font-mono-num">{rollNo}</span>
                </span>
                <span aria-hidden="true">•</span>
                <span>
                  <strong className="font-bold text-[#1f2937]">Batch / Class:</strong>{' '}
                  {batchOrClass}
                </span>
              </div>

              <div className="text-center">
                <div className="mt-3 inline-block rounded-full border border-[#a67c37] bg-[#d7b46a]/15 px-5 py-1.5 text-xs sm:text-[14px] font-semibold tracking-[0.5px] text-[#14284b]">
                  {isScholarship ? 'Scholarship Type: ' : 'Grade / Result: '}
                  <strong className="font-bold">{typeOrGrade}</strong>
                </div>
              </div>

              <p className="mx-auto mt-3.5 max-w-[780px] text-center text-xs sm:text-[16px] leading-[1.65] text-[#1f2937]">
                {isScholarship ? (
                  <>
                    In recognition of outstanding academic merit, exceptional performance in the
                    Scholarship Evaluation Examination
                    {institution ? (
                      <>
                        {' '}representing <strong>{institution}</strong>
                      </>
                    ) : null}
                    , and dedicated pursuit of scientific knowledge, the recipient is honored with
                    the <strong>Science Study Point {typeOrGrade}</strong>.
                  </>
                ) : (
                  <>
                    In recognition of outstanding academic merit, successful completion of the{' '}
                    <strong>{batchOrClass}</strong>
                    {subjectsText ? (
                      <>
                        {' '}covering <strong>{subjectsText}</strong>
                      </>
                    ) : null}
                    , and dedicated pursuit of scientific knowledge, the recipient is honored with
                    this <strong>Science Study Point Certificate of Achievement</strong>.
                  </>
                )}
                {note ? <span className="block mt-1 italic text-[13px] text-[#4b5563]">{note}</span> : null}
              </p>
            </div>

            {/* Footer */}
            <div className="relative z-10 mt-4 grid grid-cols-[1.15fr_0.7fr_1fr_1fr] items-end gap-4 sm:gap-6">
              <div className="border-l-[3px] border-[#a67c37] pl-3 text-[11px] sm:text-[13px] leading-[1.7] text-[#1f2937]">
                <div>
                  <strong>Date:</strong> {issueDate}
                </div>
                <div>
                  <strong>Certificate ID:</strong>{' '}
                  <span className="font-mono-num">{certificateId}</span>
                </div>
              </div>

              <div className="flex items-center justify-center">
                <div className="ssp-cert-seal flex h-[84px] w-[84px] sm:h-[96px] sm:w-[96px] flex-col items-center justify-center rounded-full p-2 text-center text-[#14284b]">
                  <strong className="text-[9px] sm:text-[10px] font-bold uppercase leading-[1.25] tracking-[0.6px]">
                    {sealTitle}
                  </strong>
                  <small className="mt-[3px] text-[8px] font-bold">
                    SSP • {displayYear}
                  </small>
                </div>
              </div>

              <div className="text-center">
                <div className="mb-1.5 flex h-[34px] items-end justify-center border-b-[1.5px] border-dotted border-[#4b5563] pb-0.5">
                  <span className="sr-only">Academic Coordinator Signature</span>
                </div>
                <div className="text-[11px] sm:text-[12.5px] font-semibold text-[#374151]">
                  Academic Coordinator
                </div>
              </div>

              <div className="text-center">
                <div className="mb-1.5 flex h-[34px] items-end justify-center border-b-[1.5px] border-dotted border-[#4b5563] pb-0.5">
                  {signatureUrl ? (
                    <img
                      src={signatureUrl}
                      alt="Authorized signature"
                      className="max-h-[32px] max-w-[150px] object-contain"
                    />
                  ) : (
                    <span className="font-script text-[24px] sm:text-[28px] leading-[1.05] text-[#14284b]">
                      {SITE_INFO.instructorName}
                    </span>
                  )}
                </div>
                <div className="text-[11px] sm:text-[12.5px] font-semibold text-[#374151]">
                  Director, Science Study Point
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

/* ==================== PRINTABLE CERTIFICATE (Admission / Course Completion) ==================== */

export function PrintableCertificate({
  record,
  signatureUrl,
  onClose,
}: {
  record: AdmissionRecord;
  signatureUrl?: string;
  onClose: () => void;
}) {
  const issueDate = formatFullCertificateDate(record.certificateIssuedAt);
  const programLabel = formatProgramLabel(record.programTitle);
  const yearMatch = issueDate.match(/\b(20\d{2})\b/);
  const year = yearMatch ? yearMatch[1] : String(new Date().getFullYear());
  const defaultCertId = buildDefaultCertificateId(
    'ACH',
    year,
    record.rollNo || record.regNo
  );

  return (
    <RoyalCertificateModal
      mode="achievement"
      previewLabel="A4 Landscape Certificate Preview"
      initialRoll={record.rollNo || record.regNo}
      initialName={record.studentName}
      initialBatchOrClass={programLabel}
      initialCertificateId={defaultCertId}
      initialTypeOrGrade={record.grade || 'Completed'}
      issueDate={issueDate}
      year={year}
      subjectsText={record.subjects?.length ? record.subjects.join(', ') : undefined}
      note={record.resultNote}
      signatureUrl={signatureUrl}
      onClose={onClose}
    />
  );
}

/* ==================== UNIFIED SCHOLARSHIP CERTIFICATE ==================== */

export function PrintableScholarshipCertificate({
  data,
  signatureUrl,
  onClose,
}: {
  data: UnifiedScholarshipCertificateData;
  signatureUrl?: string;
  onClose: () => void;
}) {
  const issueDate = formatFullCertificateDate(data.issueDate);
  const year = (data.year || String(new Date().getFullYear())).trim();
  const defaultCertId =
    data.certificateId?.trim() || buildDefaultCertificateId('SCH', year, data.rollNo);

  return (
    <RoyalCertificateModal
      mode="scholarship"
      previewLabel="Scholarship Certificate Preview"
      initialRoll={data.rollNo}
      initialName={data.studentName}
      initialBatchOrClass={data.classOrBatchLabel}
      initialCertificateId={defaultCertId}
      initialTypeOrGrade={data.scholarshipType}
      issueDate={issueDate}
      year={year}
      institution={data.institution}
      note={data.note}
      signatureUrl={signatureUrl}
      onClose={onClose}
    />
  );
}
