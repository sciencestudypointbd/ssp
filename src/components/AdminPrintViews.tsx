import { Award, CheckCircle2, Printer, X } from 'lucide-react';
import { AdmissionRecord, SITE_INFO } from '../data/siteData';

/* ==================== PRINTABLE ADMISSION FORM (A4 PDF) ==================== */

export function PrintableAdmissionForm({
  record,
  signatureUrl,
  onClose,
}: {
  record: AdmissionRecord;
  signatureUrl?: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B1220]/75 p-4 backdrop-blur-xs print-overlay">
      <div className="mx-auto max-w-[820px] space-y-4">
        {/* Toolbar (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 shadow-lg print-hidden">
          <p className="text-sm font-medium text-[#0B1220]">
            Official Admission Form Preview ·{' '}
            <span className="font-mono-num text-[#A66E12]">{record.rollNo}</span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#1E293B]"
            >
              <Printer className="h-4 w-4" />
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

        {/* Printable A4 Sheet */}
        <article className="print-sheet rounded-xl border border-[#CBD5E1] bg-white shadow-2xl overflow-hidden text-[#0F172A]">
          {/* Header Banner */}
          <div className="bg-[#0B1220] text-white px-8 py-6 flex items-center justify-between gap-6 border-b-4 border-[#D99A26]">
            <div className="flex items-center gap-4">
              <img
                src="/assets/ssp_logo.png"
                alt="Science Study Point logo"
                className="h-14 w-14 rounded-full object-cover ring-2 ring-[#D99A26]"
              />
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight leading-tight">
                  {SITE_INFO.brandName}
                </h1>
                <p className="text-xs text-[#CBD5E1] mt-0.5">
                  {SITE_INFO.tagline} · {SITE_INFO.address}
                </p>
                <p className="text-[11px] font-mono-num text-[#94A3B8] mt-0.5">
                  WhatsApp: {SITE_INFO.whatsappDisplay} · {SITE_INFO.email}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#D99A26] font-semibold">
                Admission Form
              </p>
              <p className="mt-1 font-mono-num text-xl font-semibold text-white">
                {record.rollNo === 'PENDING' ? 'PENDING' : record.rollNo}
              </p>
              <span
                className={`mt-1 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold ${
                  record.status === 'Confirmed'
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                    : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {record.status || 'Pending'}
              </span>
            </div>
          </div>

          <div className="p-8 space-y-6">
            {/* Top Meta + Student Photo */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-start justify-between gap-6">
              <div className="flex-1 grid grid-cols-2 gap-4 rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-4 text-sm">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Admission Roll No
                  </p>
                  <p className="mt-0.5 font-mono-num text-base font-semibold text-[#0B1220]">
                    {record.rollNo}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Registration No
                  </p>
                  <p className="mt-0.5 font-mono-num text-base font-semibold text-[#A66E12]">
                    {record.regNo}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Application Date
                  </p>
                  <p className="mt-0.5 font-mono-num font-medium text-[#0B1220]">
                    {record.admittedAt}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B]">
                    Confirmation Date
                  </p>
                  <p className="mt-0.5 font-mono-num font-medium text-[#0B1220]">
                    {record.confirmedAt || '—'}
                  </p>
                </div>
              </div>

              <div className="w-[126px] h-[150px] shrink-0 overflow-hidden rounded-lg border-2 border-[#0B1220]/20 bg-[#F8F9FB] flex items-center justify-center">
                {record.photoBase64 ? (
                  <img
                    src={record.photoBase64}
                    alt={record.studentName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="text-center px-2">
                    <p className="text-[11px] font-medium text-[#64748B]">
                      Passport Photo
                    </p>
                    <p className="text-[10px] text-[#94A3B8] mt-1">
                      Not Uploaded
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Student Details Table */}
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-[#A66E12] mb-3">
                Student &amp; Program Information
              </h2>
              <table className="w-full border-collapse border border-[#CBD5E1] text-sm">
                <tbody>
                  <tr className="border-b border-[#CBD5E1]">
                    <th className="w-44 bg-[#F8F9FB] px-4 py-2.5 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Student Name
                    </th>
                    <td className="px-4 py-2.5 font-semibold text-[#0B1220]">
                      {record.studentName}
                    </td>
                  </tr>
                  <tr className="border-b border-[#CBD5E1]">
                    <th className="bg-[#F8F9FB] px-4 py-2.5 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Phone / WhatsApp
                    </th>
                    <td className="px-4 py-2.5 font-mono-num text-[#0B1220]">
                      {record.phone}
                    </td>
                  </tr>
                  <tr className="border-b border-[#CBD5E1]">
                    <th className="bg-[#F8F9FB] px-4 py-2.5 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Email Address
                    </th>
                    <td className="px-4 py-2.5 break-all text-[#0B1220]">
                      {record.email}
                    </td>
                  </tr>
                  <tr className="border-b border-[#CBD5E1]">
                    <th className="bg-[#F8F9FB] px-4 py-2.5 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Date of Birth
                    </th>
                    <td className="px-4 py-2.5 font-mono-num text-[#0B1220]">
                      {record.dateOfBirth}
                    </td>
                  </tr>
                  <tr className="border-b border-[#CBD5E1]">
                    <th className="bg-[#F8F9FB] px-4 py-2.5 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Academic Program
                    </th>
                    <td className="px-4 py-2.5 font-semibold text-[#0B1220]">
                      {record.programTitle}
                    </td>
                  </tr>
                  {record.subjects && record.subjects.length > 0 && (
                    <tr className="border-b border-[#CBD5E1]">
                      <th className="bg-[#F8F9FB] px-4 py-2.5 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                        Enrolled Subjects
                      </th>
                      <td className="px-4 py-2.5 text-[#0B1220]">
                        {record.subjects.join(', ')}
                      </td>
                    </tr>
                  )}
                  {record.institution && (
                    <tr className="border-b border-[#CBD5E1]">
                      <th className="bg-[#F8F9FB] px-4 py-2.5 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                        Institution
                      </th>
                      <td className="px-4 py-2.5 text-[#0B1220]">
                        {record.institution}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <th className="bg-[#F8F9FB] px-4 py-2.5 text-left font-medium text-[#475569] border-r border-[#CBD5E1]">
                      Full Address
                    </th>
                    <td className="px-4 py-2.5 text-[#0B1220]">
                      {record.address}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Declaration */}
            <div className="rounded-lg border border-[#E2E6EC] bg-[#FDF6E7]/50 p-4 text-xs leading-relaxed text-[#334155]">
              <p className="font-semibold text-[#0B1220] mb-1">Declaration:</p>
              <p className="font-bn">
                আমি এই মর্মে ঘোষণা করছি যে, উপরে প্রদত্ত সকল তথ্য সঠিক ও সত্য। আমি Science Study Point.bd-এর সকল একাডেমিক নিয়ম-কানুন ও নির্দেশনা মেনে চলতে সম্মত।
              </p>
            </div>

            {/* Signature Blocks (Guardian Signature removed; Instructor signature image supported) */}
            <div className="grid grid-cols-2 gap-12 pt-8 text-center text-xs items-end">
              <div>
                <div className="h-12" />
                <div className="mx-auto max-w-[200px] border-t border-[#0B1220]/50 pt-2">
                  <p className="font-semibold text-[#0B1220]">Student Signature</p>
                </div>
              </div>
              <div>
                <div className="h-12 flex items-end justify-center pb-1">
                  {signatureUrl && (
                    <img
                      src={signatureUrl}
                      alt="Instructor signature"
                      className="max-h-12 max-w-[160px] object-contain"
                    />
                  )}
                </div>
                <div className="mx-auto max-w-[220px] border-t border-[#0B1220]/50 pt-2">
                  <p className="font-semibold text-[#0B1220]">
                    {SITE_INFO.instructorName}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    Founder &amp; Physics Instructor
                  </p>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

/* ==================== PRINTABLE CERTIFICATE (Print / Save as PDF) ==================== */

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

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B1220]/80 p-4 backdrop-blur-xs print-overlay">
      <div className="mx-auto max-w-[960px] space-y-4">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 shadow-lg print-hidden">
          <div className="flex items-center gap-2 text-sm font-medium text-[#0B1220]">
            <Award className="h-4.5 w-4.5 text-[#A66E12]" />
            <span>
              Certificate Preview ·{' '}
              <span className="font-semibold">{record.studentName}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#1E293B]"
            >
              <Printer className="h-4 w-4" />
              Print / Save as PDF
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

        {/* Certificate Sheet */}
        <article className="print-sheet relative rounded-xl bg-white p-5 sm:p-8 shadow-2xl border border-[#CBD5E1]">
          <div className="relative border-[6px] border-double border-[#0B1220] p-6 sm:p-10 bg-gradient-to-br from-[#FFFFFF] via-[#FDFBF7] to-[#FDF6E7]/60">
            {/* Gold Inner Frame */}
            <div className="pointer-events-none absolute inset-2 border border-[#D99A26]/70" />

            <div className="relative z-10 text-center space-y-6">
              {/* Brand Header */}
              <div className="flex flex-col items-center gap-2.5">
                <img
                  src="/assets/ssp_logo.png"
                  alt="Science Study Point logo"
                  className="h-16 w-16 rounded-full object-cover ring-2 ring-[#D99A26] shadow-sm"
                />
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B1220]">
                    {SITE_INFO.brandName}
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.26em] text-[#A66E12] mt-0.5 font-semibold">
                    {SITE_INFO.tagline} · {SITE_INFO.address}
                  </p>
                </div>
              </div>

              <div className="space-y-1 pt-2">
                <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-wide text-[#0B1220]">
                  Certificate of Achievement
                </h1>
                <p className="text-xs uppercase tracking-[0.22em] text-[#64748B]">
                  This is proudly presented to
                </p>
              </div>

              {/* Student Name */}
              <div className="mx-auto max-w-2xl border-b-2 border-[#D99A26] pb-3 pt-1">
                <p className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1220]">
                  {record.studentName}
                </p>
              </div>

              {/* Body Text */}
              <p className="mx-auto max-w-2xl text-sm sm:text-base leading-relaxed text-[#334155]">
                for successfully completing the{' '}
                <strong className="text-[#0B1220]">{record.programTitle}</strong>
                {record.subjects && record.subjects.length > 0 && (
                  <>
                    {' '}covering{' '}
                    <strong className="text-[#0B1220]">
                      {record.subjects.join(', ')}
                    </strong>
                  </>
                )}{' '}
                at {SITE_INFO.brandName}.
              </p>

              {/* Result / Grade Highlight */}
              <div className="mx-auto max-w-lg grid grid-cols-3 gap-3 rounded-lg border border-[#D99A26]/40 bg-white/90 px-4 py-4">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#64748B]">
                    Roll No
                  </p>
                  <p className="mt-1 font-mono-num text-sm font-semibold text-[#0B1220]">
                    {record.rollNo}
                  </p>
                </div>
                <div className="border-x border-[#E2E6EC]">
                  <p className="text-[10px] uppercase tracking-wider text-[#A66E12]">
                    Grade / Result
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold text-[#0B1220]">
                    {record.grade || 'Completed'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#64748B]">
                    Reg No
                  </p>
                  <p className="mt-1 font-mono-num text-sm font-semibold text-[#0B1220]">
                    {record.regNo}
                  </p>
                </div>
              </div>

              {record.resultNote && (
                <p className="font-bn text-sm text-[#475569] italic max-w-xl mx-auto">
                  “{record.resultNote}”
                </p>
              )}

              {/* Footer Signatures */}
              <div className="pt-8 grid grid-cols-3 gap-6 items-end text-xs">
                <div className="text-left">
                  <p className="text-[11px] text-[#64748B]">Date of Issue</p>
                  <p className="mt-1 font-mono-num font-semibold text-[#0B1220]">
                    {issueDate}
                  </p>
                </div>

                <div className="flex flex-col items-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#D99A26] bg-[#FDF6E7] text-[#A66E12]">
                    <Award className="h-7 w-7" />
                  </div>
                  <p className="mt-1 text-[10px] uppercase tracking-widest text-[#A66E12] font-semibold">
                    Verified Seal
                  </p>
                </div>

                <div className="text-right">
                  <div className="ml-auto w-48 flex flex-col items-center">
                    <div className="h-12 flex items-end justify-center pb-1">
                      {signatureUrl && (
                        <img
                          src={signatureUrl}
                          alt="Instructor signature"
                          className="max-h-12 max-w-[160px] object-contain"
                        />
                      )}
                    </div>
                    <div className="w-full border-t border-[#0B1220]/60 pt-2 text-center">
                      <p className="font-semibold text-[#0B1220]">
                        {SITE_INFO.instructorName}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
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
}
