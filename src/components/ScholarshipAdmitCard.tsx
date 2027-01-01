import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { ScholarshipStudent, SITE_INFO } from '../data/siteData';

function CornerMark({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute h-8 w-8 ${className}`}
    >
      <path d="M2 2H34V6H6V34H2V2Z" fill="#0B192C" />
      <path d="M9 9H28V11.5H11.5V28H9V9Z" fill="#C59B27" />
    </svg>
  );
}

function formatExamDate(raw?: string): string {
  if (!raw || !raw.trim()) return 'TBA';
  const parts = raw.trim().split('-');
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  return raw.trim();
}

function AdmitCardSheet({
  student,
  signatureUrl,
  examDate,
}: {
  student: ScholarshipStudent;
  signatureUrl?: string;
  examDate?: string;
}) {
  return (
    <article
      className="relative overflow-hidden rounded-lg border-2 border-[#0B192C] bg-[#FDFBF7] p-1.5 shadow-sm print:shadow-none print:rounded-none"
      style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
    >
      <div className="relative border border-[#C59B27] px-6 py-5 sm:px-8 sm:py-6">
        <CornerMark className="left-1.5 top-1.5" />
        <CornerMark className="right-1.5 top-1.5 -scale-x-100" />
        <CornerMark className="left-1.5 bottom-1.5 -scale-y-100" />
        <CornerMark className="right-1.5 bottom-1.5 -scale-x-100 -scale-y-100" />

        {/* Subtle SSP Watermark */}
        <img
          src="/assets/ssp_logo.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full object-cover opacity-[0.04]"
        />

        {/* Header */}
        <div className="relative flex flex-col items-center border-b border-[#C59B27]/50 pb-3 text-center">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/ssp_logo.png"
              alt="SSP Logo"
              className="h-9 w-9 rounded-full object-cover ring-1 ring-[#C59B27]"
            />
            <div className="text-left">
              <h2 className="font-display text-lg font-bold tracking-tight text-[#0B192C]">
                {SITE_INFO.brandName}
              </h2>
              <p className="text-[10px] tracking-wide text-[#64748B]">
                Simplifying Science for Everyone • Kurigram, Bangladesh
              </p>
            </div>
          </div>
          <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#0B192C] px-4 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#C59B27]">
            Scholarship Exam Admit Card
          </div>
        </div>

        {/* Body: Details + Photo */}
        <div className="relative mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12 print:grid-cols-12 items-start">
          <div className="sm:col-span-9 print:col-span-9 grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-5 gap-y-2.5 text-xs">
            <div className="sm:col-span-2 print:col-span-2 grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-5 gap-y-2 items-center rounded-md border border-[#C59B27]/60 bg-[#FAF6E8] px-3 py-2">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-[#8C6D1F]">
                  Roll Number
                </p>
                <p className="font-mono-num text-lg font-extrabold text-[#0B192C]">
                  {student.rollNo || 'PENDING'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-x-3 items-start text-left">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[#8C6D1F]">
                    Class
                  </p>
                  <p className="text-sm font-bold text-[#0B192C] leading-tight">
                    Class {student.studentClass}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[#8C6D1F]">
                    Exam Date
                  </p>
                  <p className="font-mono-num text-xs font-bold text-[#0B192C] leading-tight mt-0.5">
                    {formatExamDate(examDate)}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <p className="text-[9px] uppercase tracking-wider text-[#64748B]">
                Candidate Name
              </p>
              <p className="text-sm font-bold text-[#0B192C]">{student.studentName}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-[#64748B]">
                Date of Birth
              </p>
              <p className="font-mono-num font-semibold text-[#0B192C]">
                {student.dateOfBirth}
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-[#64748B]">
                Father&apos;s Name
              </p>
              <p className="font-semibold text-[#0B192C]">{student.fatherName}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-[#64748B]">
                Mother&apos;s Name
              </p>
              <p className="font-semibold text-[#0B192C]">{student.motherName}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-[#64748B]">
                Mobile Number
              </p>
              <p className="font-mono-num font-semibold text-[#0B192C]">
                {student.phone}
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-[#64748B]">
                Institution
              </p>
              <p className="font-semibold text-[#0B192C]">
                {student.schoolName || student.institutionName || 'Individual Candidate'}
              </p>
            </div>
            <div className="sm:col-span-2 print:col-span-2 rounded-md border border-[#C59B27]/50 bg-[#FAF6E8]/70 px-3 py-1.5 flex items-center justify-start gap-2">
              <p className="text-[9px] font-bold uppercase tracking-wider text-[#8C6D1F] shrink-0">
                Exam Center (পরীক্ষা কেন্দ্র):
              </p>
              <p className="text-xs font-bold text-[#0B192C] text-left">
                {student.examCenter || 'To be announced'}
              </p>
            </div>
          </div>

          <div className="sm:col-span-3 print:col-span-3 flex flex-col items-center">
            <div className="h-[132px] w-[112px] overflow-hidden rounded border-2 border-[#0B192C] bg-white flex items-center justify-center">
              {student.photoBase64 ? (
                <img
                  src={student.photoBase64}
                  alt={student.studentName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-[10px] text-[#94A3B8]">Photo</span>
              )}
            </div>
          </div>
        </div>

        {/* Footer: Instructions + Signature */}
        <div className="relative mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-[#C59B27]/40 pt-3">
          <div className="text-[10px] leading-relaxed text-[#475569] font-bn max-w-md">
            <p className="font-semibold text-[#0B192C]">নির্দেশনা:</p>
            <p>১. পরীক্ষার দিন অবশ্যই এই প্রবেশপত্রের প্রিন্ট কপি সাথে আনতে হবে।</p>
            <p>২. পরীক্ষা শুরুর অন্তত ৩০ মিনিট পূর্বে কেন্দ্রে উপস্থিত থাকতে হবে।</p>
          </div>
          <div className="text-center min-w-[160px]">
            <div className="h-9 flex items-end justify-center mb-0.5">
              {signatureUrl && (
                <img
                  src={signatureUrl}
                  alt="Authorized signature"
                  className="max-h-9 max-w-[150px] object-contain mix-blend-multiply"
                />
              )}
            </div>
            <div className="border-t border-[#0B192C] pt-1">
              <p className="text-[11px] font-bold text-[#0B192C]">
                {SITE_INFO.instructorName}
              </p>
              <p className="text-[9px] text-[#64748B]">
                Controller of Examinations · SSP
              </p>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export function PrintableScholarshipAdmitCards({
  students,
  title,
  signatureUrl,
  examDate,
  onClose,
}: {
  students: ScholarshipStudent[];
  title: string;
  signatureUrl?: string;
  examDate?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    document.body.classList.add('ssp-printing-portal');
    return () => {
      document.body.classList.remove('ssp-printing-portal');
    };
  }, []);

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B192C]/85 p-4 backdrop-blur-xs print-overlay print-portal print-admit-portal">
      <div className="mx-auto max-w-[820px] print:max-w-none space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-2.5 shadow-lg print-hidden">
          <div>
            <p className="text-sm font-semibold text-[#0B192C]">{title}</p>
            <p className="text-[11px] text-[#64748B]">
              Total Admit Cards: {students.length} (A4 Portrait — 2 cards per page)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132947]"
            >
              <Printer className="h-3.5 w-3.5 text-[#C59B27]" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#CBD5E1] p-2 text-[#475569] hover:bg-[#F1F5F9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-5 print:space-y-6">
          {students.map((s) => (
            <AdmitCardSheet
              key={s.id}
              student={s}
              signatureUrl={signatureUrl}
              examDate={examDate}
            />
          ))}
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
