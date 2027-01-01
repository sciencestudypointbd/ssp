import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { ScholarshipStudent, SITE_INFO } from '../data/siteData';

export function compareRollSerial(a: ScholarshipStudent, b: ScholarshipStudent): number {
  const ra = (a.rollNo || '').trim();
  const rb = (b.rollNo || '').trim();
  if (!ra && !rb) return (a.studentName || '').localeCompare(b.studentName || '');
  if (!ra) return 1;
  if (!rb) return -1;
  return ra.localeCompare(rb, undefined, { numeric: true, sensitivity: 'base' });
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

interface PrintableScholarshipAttendanceSheetProps {
  students: ScholarshipStudent[];
  centerLabel: string;
  classLabel: string;
  examDate?: string;
  signatureUrl?: string;
  onClose: () => void;
}

export function PrintableScholarshipAttendanceSheet({
  students,
  centerLabel,
  classLabel,
  examDate,
  signatureUrl,
  onClose,
}: PrintableScholarshipAttendanceSheetProps) {
  useEffect(() => {
    document.body.classList.add('ssp-printing-portal');
    return () => {
      document.body.classList.remove('ssp-printing-portal');
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const sortedStudents = [...students].sort(compareRollSerial);
  const firstRoll = sortedStudents.find((s) => s.rollNo?.trim())?.rollNo || '—';
  const lastRoll =
    [...sortedStudents].reverse().find((s) => s.rollNo?.trim())?.rollNo || '—';

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B192C]/85 p-4 backdrop-blur-xs print-overlay print-portal print-attendance-portal">
      <div className="mx-auto max-w-[820px] print:max-w-none space-y-4">
        {/* Preview Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-2.5 shadow-lg print-hidden">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0B192C] truncate">
              Attendance Sheet — {centerLabel} · {classLabel}
            </p>
            <p className="text-[11px] text-[#64748B]">
              Total Candidates: {sortedStudents.length} · Roll serial continuous sheet (A4 Portrait)
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132947]"
            >
              <Printer className="h-3.5 w-3.5 text-[#C59B27]" />
              Print / Download PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close attendance sheet"
              className="rounded-md border border-[#CBD5E1] p-2 text-[#475569] hover:bg-[#F1F5F9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Continuous Printable A4 Portrait Sheet */}
        <div className="bg-white rounded-lg shadow-lg p-6 sm:p-7 print:rounded-none print:shadow-none print:p-0 text-[#0B192C]">
          {/* Official Header */}
          <div className="border-b-2 border-[#0B192C] pb-3 mb-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/ssp_logo.png"
                  alt="SSP Logo"
                  className="h-11 w-11 rounded-full object-cover ring-1 ring-[#C59B27] shrink-0"
                />
                <div>
                  <h1 className="font-display text-xl font-bold tracking-tight text-[#0B192C] leading-tight">
                    {SITE_INFO.brandName}
                  </h1>
                  <p className="text-[11px] text-[#475569]">
                    {SITE_INFO.tagline} · {SITE_INFO.address}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="inline-block rounded bg-[#0B192C] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#F4D078]">
                  Attendance Sheet
                </p>
                <p className="mt-1 text-[10px] font-medium text-[#475569]">
                  Scholarship Examination
                </p>
              </div>
            </div>

            {/* Meta Grid */}
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-x-4 gap-y-1.5 rounded border border-[#CBD5E1] bg-[#FAF8F3] px-3 py-2 text-[11px]">
              <div className="col-span-2">
                <span className="text-[#64748B] font-medium">Exam Center: </span>
                <span className="font-bold text-[#0B192C]">{centerLabel}</span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Class: </span>
                <span className="font-bold text-[#0B192C]">{classLabel}</span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Exam Date: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">
                  {formatExamDate(examDate)}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Total Examinees: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">
                  {sortedStudents.length}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Roll Range: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">
                  {firstRoll} – {lastRoll}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-[#64748B] font-medium">Room / Hall No: </span>
                <span className="inline-block w-28 border-b border-dotted border-[#475569]" />
              </div>
            </div>
          </div>

          {/* Continuous Attendance Table (repeats thead on every A4 page) */}
          <table className="w-full table-fixed border-collapse text-[11px] attendance-print-table">
            <thead>
              <tr className="bg-[#0B192C] text-white">
                <th className="border border-[#0B192C] px-1 py-2 text-center font-semibold w-[5%]">
                  SL
                </th>
                <th className="border border-[#0B192C] px-1.5 py-2 text-center font-semibold w-[9%]">
                  Roll No
                </th>
                <th className="border border-[#0B192C] px-1 py-2 text-center font-semibold w-[6.5%]">
                  Photo
                </th>
                <th className="border border-[#0B192C] px-2 py-2 text-left font-semibold w-[27.5%]">
                  Candidate Name &amp; Guardian
                </th>
                <th className="border border-[#0B192C] px-2 py-2 text-left font-semibold w-[19%]">
                  Institution
                </th>
                <th className="border border-[#0B192C] px-1.5 py-2 text-center font-semibold w-[15%]">
                  Set / Serial No
                </th>
                <th className="border border-[#0B192C] px-1.5 py-2 text-center font-semibold w-[18%]">
                  Candidate Signature
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedStudents.map((student, idx) => (
                <tr key={student.id} className="attendance-print-row">
                  <td className="border border-[#94A3B8] px-1 py-1.5 text-center font-mono-num text-[#334155]">
                    {idx + 1}
                  </td>
                  <td className="border border-[#94A3B8] px-1.5 py-1.5 text-center font-mono-num font-bold text-[#0B192C] break-words">
                    {student.rollNo || '—'}
                  </td>
                  <td className="border border-[#94A3B8] p-1 text-center">
                    <div className="mx-auto h-[38px] w-[32px] overflow-hidden border border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center">
                      {student.photoBase64 ? (
                        <img
                          src={student.photoBase64}
                          alt={student.studentName}
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <span className="text-[7px] text-[#94A3B8]">Photo</span>
                      )}
                    </div>
                  </td>
                  <td className="border border-[#94A3B8] px-2 py-1.5 align-middle break-words">
                    <p className="font-semibold text-[#0B192C] leading-snug">
                      {student.studentName}
                    </p>
                    <p className="text-[9.5px] text-[#475569] leading-snug">
                      F: {student.fatherName} · M: {student.motherName}
                    </p>
                  </td>
                  <td className="border border-[#94A3B8] px-2 py-1.5 align-middle text-[10px] text-[#334155] leading-snug break-words">
                    {student.schoolName || student.institutionName || 'Individual'}
                  </td>
                  <td className="border border-[#94A3B8] px-2 py-1.5" />
                  <td className="border border-[#94A3B8] px-2 py-1.5 h-[46px]" />
                </tr>
              ))}
            </tbody>
          </table>

          {/* Summary & Signatures Footer */}
          <div
            className="mt-6 pt-3 border-t border-[#94A3B8] flex flex-wrap items-end justify-between gap-6 text-[11px]"
            style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
          >
            <div className="flex flex-wrap items-center gap-5 text-[#0B192C]">
              <p>
                <span className="font-medium text-[#475569]">Total Present: </span>
                <span className="inline-block w-16 border-b border-[#0B192C]" />
              </p>
              <p>
                <span className="font-medium text-[#475569]">Total Absent: </span>
                <span className="inline-block w-16 border-b border-[#0B192C]" />
              </p>
            </div>

            <div className="flex items-end gap-8">
              <div className="text-center min-w-[140px]">
                <div className="h-9" />
                <div className="border-t border-[#0B192C] pt-1">
                  <p className="text-[10.5px] font-semibold text-[#0B192C]">
                    Invigilator&apos;s Signature
                  </p>
                  <p className="text-[9px] text-[#64748B]">Date &amp; Name</p>
                </div>
              </div>

              <div className="text-center min-w-[160px]">
                <div className="h-9 flex items-end justify-center mb-0.5">
                  {signatureUrl && (
                    <img
                      src={signatureUrl}
                      alt="Controller of Examinations Signature"
                      className="max-h-9 max-w-[150px] object-contain mix-blend-multiply"
                    />
                  )}
                </div>
                <div className="border-t border-[#0B192C] pt-1">
                  <p className="text-[10.5px] font-bold text-[#0B192C]">
                    {SITE_INFO.instructorName}
                  </p>
                  <p className="text-[9px] text-[#64748B]">
                    Controller of Examinations · SSP
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
