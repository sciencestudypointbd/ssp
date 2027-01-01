import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Award, Printer, ShieldCheck, X } from 'lucide-react';
import { AdmissionRecord, SITE_INFO } from '../data/siteData';

function formatProgramLabel(rawTitle: string): string {
  const trimmed = (rawTitle || '').trim();
  if (!trimmed) return 'Academic Program';
  return /program$/i.test(trimmed) ? trimmed : `${trimmed} Program`;
}

function CornerOrnament({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute h-12 w-12 sm:h-14 sm:w-14 print:h-14 print:w-14 ${className}`}
    >
      <path d="M2 2H46V7H7V46H2V2Z" fill="#0B192C" />
      <path d="M11 11H38V14H14V38H11V11Z" fill="#C59B27" />
      <circle cx="20" cy="20" r="2.5" fill="#C59B27" />
    </svg>
  );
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

/* ==================== PRINTABLE CERTIFICATE (A4 Landscape 297mm × 210mm) ==================== */

export function PrintableCertificate({
  record,
  signatureUrl,
  onClose,
}: {
  record: AdmissionRecord;
  signatureUrl?: string;
  onClose: () => void;
}) {
  const issueDate =
    record.certificateIssuedAt ||
    new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  const programLabel = formatProgramLabel(record.programTitle);

  useEffect(() => {
    document.body.classList.add('ssp-printing-portal');
    return () => {
      document.body.classList.remove('ssp-printing-portal');
    };
  }, []);

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B192C]/85 p-4 backdrop-blur-xs print-overlay print-portal print-certificate-portal">
      <div className="mx-auto max-w-[1120px] space-y-4 print-certificate-wrap">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 shadow-lg print-hidden">
          <div className="flex items-center gap-2 text-sm font-medium text-[#0B192C]">
            <Award className="h-4.5 w-4.5 text-[#C59B27]" />
            <span>
              A4 Landscape Certificate Preview ·{' '}
              <span className="font-semibold">{record.studentName}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-md bg-[#0B192C] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#162842]"
            >
              <Printer className="h-4 w-4 text-[#C59B27]" />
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

        {/* Royal A4 Landscape Certificate Sheet (297mm × 210mm) */}
        <article className="print-sheet print-certificate-sheet relative mx-auto rounded-lg bg-[#FDFBF7] p-4 sm:p-6 shadow-2xl border border-[#C59B27]/40 overflow-hidden aspect-[297/210]">
          {/* Outer Navy Frame */}
          <div className="relative h-full w-full border-[6px] border-[#0B192C] p-2.5 sm:p-3 bg-[#FDFBF7]">
            {/* Inner Gold Double Frame */}
            <div className="relative flex h-full w-full flex-col justify-between border-[2px] border-[#C59B27] px-6 py-5 sm:px-12 sm:py-7 print:px-14 print:py-8 overflow-hidden">
              {/* Hairline Accent Inset */}
              <div className="pointer-events-none absolute inset-1.5 border border-[#C59B27]/45" />

              {/* Four Royal Corner Ornaments */}
              <CornerOrnament className="left-0 top-0" />
              <CornerOrnament className="right-0 top-0 rotate-90" />
              <CornerOrnament className="right-0 bottom-0 rotate-180" />
              <CornerOrnament className="left-0 bottom-0 -rotate-90" />

              {/* Centered Subtle SSP Logo Watermark (opacity: 0.04) */}
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                aria-hidden="true"
              >
                <img
                  src="/assets/ssp_logo.png"
                  alt=""
                  className="h-[62%] w-auto object-contain opacity-[0.04] select-none"
                />
              </div>

              {/* TOP: Institution Branding */}
              <div className="relative z-10 flex flex-col items-center text-center gap-1.5">
                <img
                  src="/assets/ssp_logo.png"
                  alt="Science Study Point logo"
                  className="h-14 w-14 sm:h-16 sm:w-16 rounded-full object-cover ring-2 ring-[#C59B27] shadow-sm"
                />
                <div>
                  <p className="font-display text-xl sm:text-2xl print:text-[26px] font-semibold tracking-tight text-[#0B192C] leading-tight">
                    {SITE_INFO.brandName}
                  </p>
                  <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#8E6D15] font-semibold mt-0.5">
                    {SITE_INFO.tagline} • {SITE_INFO.address}
                  </p>
                </div>
              </div>

              {/* CENTER: Title, Recipient, Statement, Metadata */}
              <div className="relative z-10 text-center space-y-3 sm:space-y-3.5 print:space-y-4">
                <div className="space-y-1">
                  <div className="mx-auto flex max-w-md items-center justify-center gap-3">
                    <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#C59B27]" />
                    <span className="h-1.5 w-1.5 rotate-45 bg-[#C59B27]" />
                    <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#C59B27]" />
                  </div>
                  <h1 className="font-display text-2xl sm:text-4xl print:text-[42px] font-bold tracking-[0.06em] uppercase text-[#0B192C] leading-tight">
                    Certificate of Achievement
                  </h1>
                  <p className="text-[11px] sm:text-xs uppercase tracking-[0.24em] text-[#64748B] font-medium">
                    This certificate is proudly presented to
                  </p>
                </div>

                {/* Student Name + Thin Golden Divider */}
                <div className="mx-auto max-w-2xl">
                  <p className="font-display text-3xl sm:text-[44px] print:text-[48px] font-bold text-[#0B192C] leading-none tracking-tight">
                    {record.studentName}
                  </p>
                  <div className="mx-auto mt-2.5 h-[2px] w-72 sm:w-96 bg-gradient-to-r from-transparent via-[#C59B27] to-transparent" />
                </div>

                {/* Exact Body Statement */}
                <p className="mx-auto max-w-3xl text-xs sm:text-[15px] print:text-[15.5px] leading-relaxed text-[#334155]">
                  for successfully completing the{' '}
                  <strong className="font-semibold text-[#0B192C]">
                    {programLabel}
                  </strong>
                  {record.subjects && record.subjects.length > 0 && (
                    <>
                      {' '}covering{' '}
                      <strong className="font-semibold text-[#0B192C]">
                        {record.subjects.join(', ')}
                      </strong>
                    </>
                  )}{' '}
                  at{' '}
                  <strong className="font-semibold text-[#0B192C]">
                    {SITE_INFO.brandName}
                  </strong>
                  .
                </p>

                {/* 3-Column Info Card */}
                <div className="mx-auto max-w-2xl grid grid-cols-3 rounded-md border border-[#C59B27]/55 bg-white/95 shadow-xs overflow-hidden">
                  <div className="px-3 py-2.5 sm:py-3">
                    <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-[#64748B] font-semibold">
                      Roll No
                    </p>
                    <p className="mt-1 font-mono-num text-xs sm:text-sm font-bold text-[#0B192C]">
                      {record.rollNo}
                    </p>
                  </div>
                  <div className="border-x border-[#C59B27]/35 bg-[#FAF4E3]/55 px-3 py-2.5 sm:py-3">
                    <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-[#8E6D15] font-semibold">
                      Grade / Result
                    </p>
                    <p className="mt-1 font-display text-sm sm:text-lg font-bold text-[#0B192C] leading-tight">
                      {record.grade || 'Completed'}
                    </p>
                  </div>
                  <div className="px-3 py-2.5 sm:py-3">
                    <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-[#64748B] font-semibold">
                      Registration No
                    </p>
                    <p className="mt-1 font-mono-num text-xs sm:text-sm font-bold text-[#0B192C]">
                      {record.regNo}
                    </p>
                  </div>
                </div>

                {/* Admin Remark (Italic) */}
                {record.resultNote && (
                  <p className="font-bn text-xs sm:text-sm italic text-[#475569] max-w-2xl mx-auto">
                    “{record.resultNote}”
                  </p>
                )}
              </div>

              {/* BOTTOM: Date & Verification | Golden Seal | Instructor Signature */}
              <div className="relative z-10 grid grid-cols-3 items-end gap-4 pt-2">
                {/* Left: Issue Date & Verify URL */}
                <div className="text-left space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#64748B] font-semibold">
                    Date of Issue
                  </p>
                  <p className="font-mono-num text-xs sm:text-sm font-bold text-[#0B192C]">
                    {issueDate}
                  </p>
                  <p className="text-[10px] text-[#8E6D15] font-medium pt-0.5">
                    Verify at: <span className="font-mono-num">sspbd.pages.dev</span>
                  </p>
                </div>

                {/* Center: Golden Verified Seal */}
                <div className="flex flex-col items-center justify-center">
                  <div className="flex h-16 w-16 sm:h-[74px] sm:w-[74px] items-center justify-center rounded-full border-2 border-[#C59B27] bg-gradient-to-br from-[#FFF9E6] via-[#FAF0CE] to-[#E8C96F]/55 p-1 shadow-md">
                    <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-dashed border-[#0B192C]/45 text-center">
                      <Award className="h-5 w-5 text-[#0B192C]" />
                      <span className="text-[7px] font-bold uppercase tracking-[0.18em] text-[#0B192C] leading-tight mt-0.5">
                        Verified
                        <br />
                        Seal
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Instructor Signature */}
                <div className="flex justify-end">
                  <div className="w-48 sm:w-56 text-center">
                    <div className="h-11 sm:h-12 flex items-end justify-center pb-1">
                      {signatureUrl && (
                        <img
                          src={signatureUrl}
                          alt="Instructor signature"
                          className="max-h-11 sm:max-h-12 max-w-[160px] object-contain"
                        />
                      )}
                    </div>
                    <div className="border-t-[1.5px] border-[#0B192C] pt-1.5">
                      <p className="font-display text-xs sm:text-sm font-bold text-[#0B192C] leading-tight">
                        {SITE_INFO.instructorName}
                      </p>
                      <p className="text-[10px] text-[#64748B] font-medium">
                        {SITE_INFO.instructorRole}
                      </p>
                    </div>
                  </div>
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

/* ==================== UNIFIED SCHOLARSHIP CERTIFICATE (A4 Landscape 297mm × 210mm) ==================== */

export interface UnifiedScholarshipCertificateData {
  rollNo: string;
  studentName: string;
  classOrBatchLabel: string;
  institution?: string;
  scholarshipType: string;
  year: string;
  issueDate?: string;
  note?: string;
  sourceLabel?: string;
}

export function PrintableScholarshipCertificate({
  data,
  signatureUrl,
  onClose,
}: {
  data: UnifiedScholarshipCertificateData;
  signatureUrl?: string;
  onClose: () => void;
}) {
  const issueDate =
    data.issueDate ||
    new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  useEffect(() => {
    document.body.classList.add('ssp-printing-portal');
    return () => {
      document.body.classList.remove('ssp-printing-portal');
    };
  }, []);

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B192C]/85 p-4 backdrop-blur-xs print-overlay print-portal print-certificate-portal">
      <div className="mx-auto max-w-[1120px] space-y-4 print-certificate-wrap">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 shadow-lg print-hidden">
          <div className="flex items-center gap-2 text-sm font-medium text-[#0B192C]">
            <Award className="h-4.5 w-4.5 text-[#C59B27]" />
            <span>
              Scholarship Certificate Preview ·{' '}
              <span className="font-semibold">{data.studentName}</span>{' '}
              <span className="font-mono-num text-xs text-[#8E6D15]">
                (Roll: {data.rollNo})
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-md bg-[#0B192C] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#162842]"
            >
              <Printer className="h-4 w-4 text-[#C59B27]" />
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

        {/* Royal A4 Landscape Scholarship Certificate Sheet (297mm × 210mm) */}
        <article className="print-sheet print-certificate-sheet relative mx-auto rounded-lg bg-[#FDFBF7] p-4 sm:p-6 shadow-2xl border border-[#C59B27]/40 overflow-hidden aspect-[297/210]">
          {/* Outer Navy Frame */}
          <div className="relative h-full w-full border-[6px] border-[#0B192C] p-2.5 sm:p-3 bg-[#FDFBF7]">
            {/* Inner Gold Double Frame */}
            <div className="relative flex h-full w-full flex-col justify-between border-[2px] border-[#C59B27] px-6 py-5 sm:px-12 sm:py-7 print:px-14 print:py-8 overflow-hidden">
              {/* Hairline Accent Inset */}
              <div className="pointer-events-none absolute inset-1.5 border border-[#C59B27]/45" />

              {/* Four Royal Corner Ornaments */}
              <CornerOrnament className="left-0 top-0" />
              <CornerOrnament className="right-0 top-0 rotate-90" />
              <CornerOrnament className="right-0 bottom-0 rotate-180" />
              <CornerOrnament className="left-0 bottom-0 -rotate-90" />

              {/* Centered Subtle SSP Logo Watermark */}
              <img
                src="/assets/ssp_logo.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-64 w-64 sm:h-72 sm:w-72 rounded-full object-cover opacity-[0.045] select-none"
              />

              {/* TOP: Academy Identity */}
              <div className="relative z-10 flex flex-col items-center text-center">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/ssp_logo.png"
                    alt="Science Study Point logo"
                    className="h-11 w-11 sm:h-12 sm:w-12 rounded-full object-cover ring-2 ring-[#C59B27]"
                  />
                  <div className="text-left">
                    <p className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0B192C] leading-tight">
                      {SITE_INFO.brandName}
                    </p>
                    <p className="text-[10px] sm:text-[11px] font-medium tracking-[0.12em] uppercase text-[#8E6D15]">
                      {SITE_INFO.tagline} • {SITE_INFO.address}
                    </p>
                  </div>
                </div>

                <div className="mt-3 sm:mt-4 inline-flex items-center gap-3">
                  <span className="h-px w-10 sm:w-14 bg-[#C59B27]" />
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.26em] text-[#8E6D15]">
                    {data.sourceLabel || 'Scholarship Award'}
                  </span>
                  <span className="h-px w-10 sm:w-14 bg-[#C59B27]" />
                </div>

                <h1 className="mt-1 font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0B192C]">
                  Certificate of Scholarship
                </h1>
              </div>

              {/* CENTER: Recipient & Scholarship Type */}
              <div className="relative z-10 my-auto py-3 text-center space-y-2.5 sm:space-y-3">
                <p className="text-xs sm:text-sm italic text-[#475569] font-serif">
                  This prestigious honor is proudly awarded to
                </p>

                <div className="mx-auto max-w-2xl border-b-2 border-[#C59B27] pb-1.5">
                  <p className="font-display text-2xl sm:text-[38px] font-bold text-[#0B192C] tracking-tight leading-tight">
                    {data.studentName}
                  </p>
                </div>

                <div className="pt-1">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#C59B27] bg-[#0B192C] px-5 py-1.5 text-xs sm:text-sm font-bold tracking-wide text-[#F3D98B]">
                    <Award className="h-4 w-4 text-[#C59B27]" />
                    {data.scholarshipType}
                  </span>
                </div>

                <p className="mx-auto max-w-2xl text-xs sm:text-sm leading-relaxed text-[#334155]">
                  in recognition of outstanding academic merit and distinguished performance in{' '}
                  <strong className="text-[#0B192C]">{data.classOrBatchLabel}</strong>
                  {data.institution ? (
                    <>
                      {' '}
                      of <strong className="text-[#0B192C]">{data.institution}</strong>
                    </>
                  ) : null}{' '}
                  (<span className="font-mono-num font-semibold text-[#0B192C]">Session/Year: {data.year}</span>).
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-[11px]">
                  <span className="rounded border border-[#C59B27]/50 bg-[#FAF6E8] px-3 py-1 font-mono-num font-bold text-[#0B192C]">
                    Roll No: {data.rollNo}
                  </span>
                  <span className="rounded border border-[#C59B27]/50 bg-[#FAF6E8] px-3 py-1 font-semibold text-[#0B192C]">
                    {data.classOrBatchLabel}
                  </span>
                  {data.note && (
                    <span className="rounded border border-[#CBD5E1] bg-white px-3 py-1 font-medium text-[#334155]">
                      {data.note}
                    </span>
                  )}
                </div>
              </div>

              {/* BOTTOM: Date & Verification | Golden Seal | Instructor Signature */}
              <div className="relative z-10 grid grid-cols-3 items-end gap-4 pt-2">
                <div className="text-left space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#64748B] font-semibold">
                    Date of Issue
                  </p>
                  <p className="font-mono-num text-xs sm:text-sm font-bold text-[#0B192C]">
                    {issueDate}
                  </p>
                  <p className="text-[10px] text-[#8E6D15] font-medium pt-0.5">
                    Verify at: <span className="font-mono-num">sspbd.pages.dev</span>
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center">
                  <div className="flex h-16 w-16 sm:h-[74px] sm:w-[74px] items-center justify-center rounded-full border-2 border-[#C59B27] bg-gradient-to-br from-[#FFF9E6] via-[#FAF0CE] to-[#E8C96F]/55 p-1 shadow-md">
                    <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-dashed border-[#0B192C]/45 text-center">
                      <Award className="h-5 w-5 text-[#0B192C]" />
                      <span className="text-[7px] font-bold uppercase tracking-[0.18em] text-[#0B192C] leading-tight mt-0.5">
                        Verified
                        <br />
                        Seal
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <div className="w-48 sm:w-56 text-center">
                    <div className="h-11 sm:h-12 flex items-end justify-center pb-1">
                      {signatureUrl && (
                        <img
                          src={signatureUrl}
                          alt="Instructor signature"
                          className="max-h-11 sm:max-h-12 max-w-[160px] object-contain"
                        />
                      )}
                    </div>
                    <div className="border-t-[1.5px] border-[#0B192C] pt-1.5">
                      <p className="font-display text-xs sm:text-sm font-bold text-[#0B192C] leading-tight">
                        {SITE_INFO.instructorName}
                      </p>
                      <p className="text-[10px] text-[#64748B] font-medium">
                        {SITE_INFO.instructorRole}
                      </p>
                    </div>
                  </div>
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
