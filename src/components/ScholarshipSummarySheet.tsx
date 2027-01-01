import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Printer, X } from 'lucide-react';
import {
  SCHOLARSHIP_CLASSES,
  ScholarshipClass,
  ScholarshipStudent,
  SITE_INFO,
} from '../data/siteData';

type SummaryStatusScope = 'all' | 'approved' | 'pending' | 'draft' | 'rejected';

interface InstitutionClassRow {
  key: string;
  name: string;
  code: string;
  isIndividual: boolean;
  counts: Record<ScholarshipClass, number>;
  total: number;
}

function createEmptyCounts(): Record<ScholarshipClass, number> {
  return {
    One: 0,
    Two: 0,
    Three: 0,
    Four: 0,
    Five: 0,
    Six: 0,
    Seven: 0,
    Eight: 0,
    Nine: 0,
    Ten: 0,
  };
}

function csvCell(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

interface PrintableScholarshipSummarySheetProps {
  students: ScholarshipStudent[];
  initialStatus?: SummaryStatusScope;
  signatureUrl?: string;
  examDate?: string;
  onClose: () => void;
}

export function PrintableScholarshipSummarySheet({
  students,
  initialStatus = 'all',
  signatureUrl,
  examDate,
  onClose,
}: PrintableScholarshipSummarySheetProps) {
  const [statusScope, setStatusScope] = useState<SummaryStatusScope>(initialStatus);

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

  const scopedStudents = useMemo(() => {
    if (statusScope === 'all') return students;
    return students.filter((s) => s.status === statusScope);
  }, [students, statusScope]);

  const { rows, totals, grandTotal, institutionCount, individualTotal } = useMemo(() => {
    const map = new Map<string, InstitutionClassRow>();
    const indCounts = createEmptyCounts();
    let indTotal = 0;

    scopedStudents.forEach((s) => {
      if (s.type === 'individual') {
        indCounts[s.studentClass] = (indCounts[s.studentClass] || 0) + 1;
        indTotal += 1;
        return;
      }
      const code = (s.schoolCode || '').trim().toUpperCase();
      const name = (s.schoolName || 'Unnamed Institution').trim();
      const key = s.schoolUid || code || name.toLowerCase();
      let row = map.get(key);
      if (!row) {
        row = {
          key,
          name,
          code,
          isIndividual: false,
          counts: createEmptyCounts(),
          total: 0,
        };
        map.set(key, row);
      }
      row.counts[s.studentClass] = (row.counts[s.studentClass] || 0) + 1;
      row.total += 1;
    });

    const sortedRows = Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    if (indTotal > 0) {
      sortedRows.push({
        key: '__individual__',
        name: 'Individual Applicants',
        code: '',
        isIndividual: true,
        counts: indCounts,
        total: indTotal,
      });
    }

    const colTotals = createEmptyCounts();
    let sumAll = 0;
    sortedRows.forEach((row) => {
      SCHOLARSHIP_CLASSES.forEach((cls) => {
        colTotals[cls] += row.counts[cls];
      });
      sumAll += row.total;
    });

    return {
      rows: sortedRows,
      totals: colTotals,
      grandTotal: sumAll,
      institutionCount: map.size,
      individualTotal: indTotal,
    };
  }, [scopedStudents]);

  const statusLabel =
    statusScope === 'all'
      ? 'All Applicants'
      : statusScope === 'approved'
      ? 'Approved Only'
      : statusScope === 'pending'
      ? 'Pending Only'
      : statusScope === 'draft'
      ? 'Draft Only'
      : 'Rejected Only';

  const generatedDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleDownloadCsv = () => {
    const headers = [
      'SL',
      'Institution',
      'School Code',
      ...SCHOLARSHIP_CLASSES.map((c) => `Class ${c}`),
      'Total',
    ];
    const lines = [headers.map(csvCell).join(',')];
    rows.forEach((row, idx) => {
      lines.push(
        [
          idx + 1,
          row.name,
          row.code || '-',
          ...SCHOLARSHIP_CLASSES.map((c) => row.counts[c]),
          row.total,
        ]
          .map(csvCell)
          .join(',')
      );
    });
    lines.push(
      [
        '',
        'Grand Total',
        '',
        ...SCHOLARSHIP_CLASSES.map((c) => totals[c]),
        grandTotal,
      ]
        .map(csvCell)
        .join(',')
    );

    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ssp-scholarship-institution-summary-${statusScope}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B192C]/85 p-4 backdrop-blur-xs print-overlay print-portal print-summary-portal">
      <div className="mx-auto max-w-[1080px] print:max-w-none space-y-4">
        {/* Preview Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-2.5 shadow-lg print-hidden">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0B192C]">
              Institution &amp; Class-wise Applicant Summary
            </p>
            <p className="text-[11px] text-[#64748B]">
              {institutionCount} institutions · {individualTotal} individual · {grandTotal} total applicants (A4 Landscape)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Filter summary by status"
              value={statusScope}
              onChange={(e) => setStatusScope(e.target.value as SummaryStatusScope)}
              className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs text-[#0B192C]"
            >
              <option value="all">All Status</option>
              <option value="approved">Approved Only</option>
              <option value="pending">Pending Only</option>
              <option value="draft">Draft Only</option>
              <option value="rejected">Rejected Only</option>
            </select>
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={rows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C59B27] bg-[#FDF6E7] px-3.5 py-2 text-xs font-semibold text-[#8E6D15] hover:bg-[#F9ECCB] disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={rows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132947] disabled:opacity-45"
            >
              <Printer className="h-3.5 w-3.5 text-[#C59B27]" />
              Print / Save PDF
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

        {/* Printable A4 Landscape Matrix Sheet */}
        <div className="bg-white rounded-lg shadow-lg p-6 sm:p-7 print:rounded-none print:shadow-none print:p-0 text-[#0B192C]">
          {/* Header */}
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
                  Applicant Summary
                </p>
                <p className="mt-1 text-[10px] font-medium text-[#475569]">
                  Institution &amp; Class-wise Count
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-x-4 gap-y-1 rounded border border-[#CBD5E1] bg-[#FAF8F3] px-3 py-2 text-[11px]">
              <div>
                <span className="text-[#64748B] font-medium">Filter: </span>
                <span className="font-bold text-[#0B192C]">{statusLabel}</span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Institutions: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">
                  {institutionCount}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Total Applicants: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">
                  {grandTotal}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Generated: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">
                  {generatedDate}
                </span>
              </div>
              {examDate && (
                <div className="col-span-2 sm:col-span-4">
                  <span className="text-[#64748B] font-medium">Exam Date: </span>
                  <span className="font-mono-num font-bold text-[#0B192C]">
                    {examDate}
                  </span>
                </div>
              )}
            </div>
          </div>

          {rows.length === 0 ? (
            <div className="py-10 text-center font-bn text-sm text-[#64748B]">
              এই ফিল্টারে কোনো আবেদনকারী পাওয়া যায়নি।
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-fixed border-collapse text-[11px] attendance-print-table">
                <thead>
                  <tr className="bg-[#0B192C] text-white">
                    <th className="border border-[#0B192C] px-1 py-2 text-center font-semibold w-[4%]">
                      SL
                    </th>
                    <th className="border border-[#0B192C] px-2.5 py-2 text-left font-semibold w-[26%]">
                      Institution Name
                    </th>
                    {SCHOLARSHIP_CLASSES.map((cls) => (
                      <th
                        key={cls}
                        className="border border-[#0B192C] px-1 py-2 text-center font-semibold w-[6.2%]"
                      >
                        {cls}
                      </th>
                    ))}
                    <th className="border border-[#0B192C] px-1.5 py-2 text-center font-semibold w-[8%]">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr
                      key={row.key}
                      className={`attendance-print-row ${
                        row.isIndividual ? 'bg-[#FAF8F3]' : idx % 2 === 1 ? 'bg-[#F8FAFC]' : 'bg-white'
                      }`}
                    >
                      <td className="border border-[#94A3B8] px-1 py-2 text-center font-mono-num text-[#334155]">
                        {idx + 1}
                      </td>
                      <td className="border border-[#94A3B8] px-2.5 py-2 break-words">
                        <p className="font-semibold text-[#0B192C] leading-snug">
                          {row.name}
                        </p>
                        {row.code && (
                          <p className="font-mono-num text-[9.5px] text-[#64748B]">
                            {row.code}
                          </p>
                        )}
                      </td>
                      {SCHOLARSHIP_CLASSES.map((cls) => {
                        const val = row.counts[cls];
                        return (
                          <td
                            key={cls}
                            className={`border border-[#94A3B8] px-1 py-2 text-center font-mono-num ${
                              val > 0
                                ? 'font-bold text-[#0B192C]'
                                : 'text-[#CBD5E1]'
                            }`}
                          >
                            {val > 0 ? val : '—'}
                          </td>
                        );
                      })}
                      <td className="border border-[#94A3B8] px-1.5 py-2 text-center font-mono-num font-bold text-[#0B192C] bg-[#FDF6E7]/60">
                        {row.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-[#0B192C]/10 font-bold text-[#0B192C]">
                    <td
                      colSpan={2}
                      className="border border-[#0B192C] px-2.5 py-2 text-right uppercase text-[10.5px] tracking-wide"
                    >
                      Grand Total ({rows.length} {rows.length === 1 ? 'Entry' : 'Entries'})
                    </td>
                    {SCHOLARSHIP_CLASSES.map((cls) => (
                      <td
                        key={cls}
                        className="border border-[#0B192C] px-1 py-2 text-center font-mono-num"
                      >
                        {totals[cls]}
                      </td>
                    ))}
                    <td className="border border-[#0B192C] px-1.5 py-2 text-center font-mono-num bg-[#0B192C] text-[#F4D078]">
                      {grandTotal}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* Footer Signature */}
          <div
            className="mt-6 pt-3 flex items-end justify-between gap-6 text-[11px]"
            style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
          >
            <div className="text-center min-w-[140px]">
              <div className="h-9" />
              <div className="border-t border-[#0B192C] pt-1">
                <p className="text-[10.5px] font-semibold text-[#0B192C]">
                  Prepared By
                </p>
                <p className="text-[9px] text-[#64748B]">Date &amp; Signature</p>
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
  );

  return createPortal(modal, document.body);
}
