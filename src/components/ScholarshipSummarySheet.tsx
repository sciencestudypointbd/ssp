import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Download, Printer, X } from 'lucide-react';
import {
  SCHOLARSHIP_CLASSES,
  ScholarshipStudent,
  SITE_INFO,
} from '../data/siteData';

function csvCell(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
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

function getStatusBadge(status: ScholarshipStudent['status']): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'approved':
      return {
        label: 'APPROVED',
        className: 'border-emerald-300 bg-emerald-50 text-emerald-800',
      };
    case 'pending':
      return {
        label: 'PENDING',
        className: 'border-amber-300 bg-amber-50 text-amber-800',
      };
    case 'rejected':
      return {
        label: 'REJECTED',
        className: 'border-red-300 bg-red-50 text-red-700',
      };
    case 'draft':
    default:
      return {
        label: 'DRAFT',
        className: 'border-slate-300 bg-slate-100 text-slate-700',
      };
  }
}

function compareSummaryOrder(a: ScholarshipStudent, b: ScholarshipStudent): number {
  const cA = SCHOLARSHIP_CLASSES.indexOf(a.studentClass);
  const cB = SCHOLARSHIP_CLASSES.indexOf(b.studentClass);
  if (cA !== cB) return cA - cB;
  const rA = (a.rollNo || '').trim();
  const rB = (b.rollNo || '').trim();
  if (rA && rB) {
    const diff = rA.localeCompare(rB, undefined, { numeric: true, sensitivity: 'base' });
    if (diff !== 0) return diff;
  } else if (rA && !rB) {
    return -1;
  } else if (!rA && rB) {
    return 1;
  }
  return (a.studentName || '').localeCompare(b.studentName || '');
}

interface PrintableScholarshipSummarySheetProps {
  students: ScholarshipStudent[];
  institutionLabel: string;
  classLabel: string;
  statusLabel: string;
  signatureUrl?: string;
  examDate?: string;
  onClose: () => void;
}

export function PrintableScholarshipSummarySheet({
  students,
  institutionLabel,
  classLabel,
  statusLabel,
  signatureUrl,
  examDate,
  onClose,
}: PrintableScholarshipSummarySheetProps) {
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

  const sortedStudents = useMemo(
    () => [...students].sort(compareSummaryOrder),
    [students]
  );

  const statusCounts = useMemo(() => {
    const counts = { approved: 0, pending: 0, draft: 0, rejected: 0 };
    sortedStudents.forEach((s) => {
      if (s.status === 'approved') counts.approved += 1;
      else if (s.status === 'pending') counts.pending += 1;
      else if (s.status === 'rejected') counts.rejected += 1;
      else counts.draft += 1;
    });
    return counts;
  }, [sortedStudents]);

  const generatedDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleDownloadCsv = () => {
    const headers = [
      'SL',
      'Roll No',
      'Candidate Name',
      'Father Name',
      'Mother Name',
      'DOB',
      'Phone',
      'Class',
      'Type',
      'Institution',
      'School Code',
      'Status',
    ];
    const lines = [headers.map(csvCell).join(',')];
    sortedStudents.forEach((s, idx) => {
      lines.push(
        [
          idx + 1,
          s.rollNo || '',
          s.studentName || '',
          s.fatherName || '',
          s.motherName || '',
          s.dateOfBirth || '',
          s.phone || '',
          `Class ${s.studentClass}`,
          s.type === 'individual' ? 'Individual' : 'Institutional',
          s.type === 'individual'
            ? s.institutionName || 'Individual'
            : s.schoolName || '',
          s.schoolCode || '',
          (s.status || '').toUpperCase(),
        ]
          .map(csvCell)
          .join(',')
      );
    });

    const slug = `${institutionLabel}-${classLabel}-${statusLabel}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);

    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ssp-scholarship-summary-${slug || 'list'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B192C]/85 p-4 backdrop-blur-xs print-overlay print-portal print-summary-portal">
      <div className="mx-auto max-w-[820px] print:max-w-none space-y-4">
        {/* Preview Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-2.5 shadow-lg print-hidden">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0B192C] truncate">
              Summary List — {institutionLabel} · {classLabel} · {statusLabel}
            </p>
            <p className="text-[11px] text-[#64748B]">
              Total Candidates: {sortedStudents.length} · Continuous candidate summary sheet (A4 Portrait)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={sortedStudents.length === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C59B27] bg-[#FDF6E7] px-3.5 py-2 text-xs font-semibold text-[#8E6D15] hover:bg-[#F9ECCB] disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={sortedStudents.length === 0}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132947] disabled:opacity-45"
            >
              <Printer className="h-3.5 w-3.5 text-[#C59B27]" />
              Print / Download PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close summary sheet"
              className="rounded-md border border-[#CBD5E1] p-2 text-[#475569] hover:bg-[#F1F5F9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Continuous Printable A4 Portrait Summary Sheet (Attendance Sheet Style) */}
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
                  Summary List
                </p>
                <p className="mt-1 text-[10px] font-medium text-[#475569]">
                  Scholarship Applicants
                </p>
              </div>
            </div>

            {/* Meta Grid */}
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-x-4 gap-y-1.5 rounded border border-[#CBD5E1] bg-[#FAF8F3] px-3 py-2 text-[11px]">
              <div className="col-span-2">
                <span className="text-[#64748B] font-medium">Institution: </span>
                <span className="font-bold text-[#0B192C]">{institutionLabel}</span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Class: </span>
                <span className="font-bold text-[#0B192C]">{classLabel}</span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Status: </span>
                <span className="font-bold text-[#0B192C]">{statusLabel}</span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Total Applicants: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">
                  {sortedStudents.length}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Exam Date: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">
                  {formatExamDate(examDate)}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-[#64748B] font-medium">Generated: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">
                  {generatedDate}
                </span>
              </div>
            </div>
          </div>

          {sortedStudents.length === 0 ? (
            <div className="py-10 text-center font-bn text-sm text-[#64748B]">
              এই ফিল্টারে কোনো আবেদনকারী পাওয়া যায়নি।
            </div>
          ) : (
            <table className="w-full table-fixed border-collapse text-[11px] attendance-print-table">
              <thead>
                <tr className="bg-[#0B192C] text-white">
                  <th className="border border-[#0B192C] px-1 py-2 text-center font-semibold w-[5%]">
                    SL
                  </th>
                  <th className="border border-[#0B192C] px-1 py-2 text-center font-semibold w-[8%]">
                    Photo
                  </th>
                  <th className="border border-[#0B192C] px-2 py-2 text-left font-semibold w-[38%]">
                    Candidate Information
                  </th>
                  <th className="border border-[#0B192C] px-1.5 py-2 text-center font-semibold w-[12%]">
                    Class
                  </th>
                  <th className="border border-[#0B192C] px-2 py-2 text-left font-semibold w-[23%]">
                    Institution
                  </th>
                  <th className="border border-[#0B192C] px-1.5 py-2 text-center font-semibold w-[14%]">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedStudents.map((student, idx) => {
                  const badge = getStatusBadge(student.status);
                  const instName =
                    student.type === 'individual'
                      ? student.institutionName || 'Individual'
                      : student.schoolName || 'Unnamed Institution';
                  return (
                    <tr key={student.id} className="attendance-print-row">
                      <td className="border border-[#94A3B8] px-1 py-1.5 text-center font-mono-num text-[#334155]">
                        {idx + 1}
                      </td>
                      <td className="border border-[#94A3B8] p-1 text-center">
                        <div className="mx-auto h-[42px] w-[34px] overflow-hidden border border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center">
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
                        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                          <p className="font-semibold text-[#0B192C] leading-snug">
                            {student.studentName}
                          </p>
                          {student.rollNo && (
                            <span className="font-mono-num text-[9.5px] font-bold text-[#0B192C]">
                              Roll: {student.rollNo}
                            </span>
                          )}
                        </div>
                        <p className="text-[9.5px] text-[#475569] leading-snug">
                          F: {student.fatherName} · M: {student.motherName}
                        </p>
                        <p className="font-mono-num text-[9px] text-[#64748B] leading-snug">
                          DOB: {student.dateOfBirth || '—'}
                          {student.phone ? ` · ${student.phone}` : ''}
                        </p>
                      </td>
                      <td className="border border-[#94A3B8] px-1.5 py-1.5 text-center align-middle font-medium text-[#0B192C] break-words">
                        Class {student.studentClass}
                      </td>
                      <td className="border border-[#94A3B8] px-2 py-1.5 align-middle text-[10px] text-[#334155] leading-snug break-words">
                        <p className="font-medium text-[#0B192C]">{instName}</p>
                        <p className="text-[9px] text-[#64748B]">
                          {student.type === 'individual'
                            ? 'Individual Applicant'
                            : student.schoolCode || 'Institutional'}
                        </p>
                      </td>
                      <td className="border border-[#94A3B8] px-1 py-1.5 text-center align-middle">
                        <span
                          className={`inline-block rounded border px-1.5 py-0.5 text-[9px] font-bold tracking-wide ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* Summary Counts & Signature Footer */}
          <div
            className="mt-6 pt-3 border-t border-[#94A3B8] flex flex-wrap items-end justify-between gap-6 text-[11px]"
            style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-[#334155]">
              <span>
                Approved:{' '}
                <strong className="font-mono-num text-emerald-800">
                  {statusCounts.approved}
                </strong>
              </span>
              <span>
                Pending:{' '}
                <strong className="font-mono-num text-amber-800">
                  {statusCounts.pending}
                </strong>
              </span>
              <span>
                Draft:{' '}
                <strong className="font-mono-num text-slate-700">
                  {statusCounts.draft}
                </strong>
              </span>
              <span>
                Rejected:{' '}
                <strong className="font-mono-num text-red-700">
                  {statusCounts.rejected}
                </strong>
              </span>
            </div>

            <div className="flex items-end gap-8">
              <div className="text-center min-w-[130px]">
                <div className="h-9" />
                <div className="border-t border-[#0B192C] pt-1">
                  <p className="text-[10.5px] font-semibold text-[#0B192C]">
                    Prepared By
                  </p>
                  <p className="text-[9px] text-[#64748B]">Date &amp; Signature</p>
                </div>
              </div>

              <div className="text-center min-w-[155px]">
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
