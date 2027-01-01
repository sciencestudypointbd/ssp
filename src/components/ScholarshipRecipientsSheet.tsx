import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { ScholarshipWinner, SITE_INFO } from '../data/siteData';

interface PrintableScholarshipRecipientsSheetProps {
  winners: ScholarshipWinner[];
  schoolName: string;
  schoolCode?: string;
  yearLabel: string;
  classLabel: string;
  typeLabel: string;
  signatureUrl?: string;
  onClose: () => void;
}

export function PrintableScholarshipRecipientsSheet({
  winners,
  schoolName,
  schoolCode,
  yearLabel,
  classLabel,
  typeLabel,
  signatureUrl,
  onClose,
}: PrintableScholarshipRecipientsSheetProps) {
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

  const sortedWinners = [...winners].sort((a, b) =>
    (a.rollNo || '').localeCompare(b.rollNo || '', undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  );

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto ssp-thin-scroll bg-[#0B192C]/85 p-4 backdrop-blur-xs print-overlay print-portal print-attendance-portal">
      <div className="mx-auto max-w-[820px] print:max-w-none space-y-4">
        {/* Preview Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-2.5 shadow-lg print-hidden">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0B192C] truncate">
              Scholarship List — {schoolName}
            </p>
            <p className="text-[11px] text-[#64748B]">
              Total Recipients: {sortedWinners.length} · {yearLabel} · {classLabel} · {typeLabel}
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
              aria-label="Close scholarship list"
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
                  Scholarship List
                </p>
                <p className="mt-1 text-[10px] font-medium text-[#475569]">
                  {yearLabel}
                </p>
              </div>
            </div>

            {/* Meta Grid */}
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-x-4 gap-y-1.5 rounded border border-[#CBD5E1] bg-[#FAF8F3] px-3 py-2 text-[11px]">
              <div className="col-span-2">
                <span className="text-[#64748B] font-medium">Institution: </span>
                <span className="font-bold text-[#0B192C]">
                  {schoolName}
                  {schoolCode ? ` (${schoolCode})` : ''}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Class: </span>
                <span className="font-bold text-[#0B192C]">{classLabel}</span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Type: </span>
                <span className="font-bold text-[#0B192C]">{typeLabel}</span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Year: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">{yearLabel}</span>
              </div>
              <div>
                <span className="text-[#64748B] font-medium">Total Recipients: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">
                  {sortedWinners.length}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-[#64748B] font-medium">Printed On: </span>
                <span className="font-mono-num font-bold text-[#0B192C]">
                  {new Date().toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Continuous Recipients Table */}
          <table className="w-full table-fixed border-collapse text-[11px] attendance-print-table">
            <thead>
              <tr className="bg-[#0B192C] text-white font-bn">
                <th className="border border-[#0B192C] px-1.5 py-2 text-center font-semibold w-[8%]">
                  ক্রমিক
                </th>
                <th className="border border-[#0B192C] px-2 py-2 text-center font-semibold w-[14%]">
                  রোল
                </th>
                <th className="border border-[#0B192C] px-1.5 py-2 text-center font-semibold w-[10%]">
                  ছবি
                </th>
                <th className="border border-[#0B192C] px-3 py-2 text-left font-semibold w-[40%]">
                  নাম
                </th>
                <th className="border border-[#0B192C] px-2.5 py-2 text-center font-semibold w-[28%]">
                  বৃত্তির টাইপ
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedWinners.map((winner, idx) => (
                <tr key={winner.id} className="attendance-print-row">
                  <td className="border border-[#94A3B8] px-1.5 py-2 text-center font-mono-num text-[#334155]">
                    {idx + 1}
                  </td>
                  <td className="border border-[#94A3B8] px-2 py-2 text-center font-mono-num font-bold text-[#0B192C] break-words">
                    {winner.rollNo || '—'}
                  </td>
                  <td className="border border-[#94A3B8] p-1 text-center">
                    <div className="mx-auto h-[42px] w-[36px] overflow-hidden border border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center">
                      {winner.photoBase64 ? (
                        <img
                          src={winner.photoBase64}
                          alt={winner.studentName}
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <span className="text-[7px] text-[#94A3B8]">Photo</span>
                      )}
                    </div>
                  </td>
                  <td className="border border-[#94A3B8] px-3 py-2 align-middle break-words">
                    <p className="font-semibold text-[#0B192C] leading-snug text-[12px]">
                      {winner.studentName}
                    </p>
                    <p className="text-[10px] text-[#475569] leading-snug mt-0.5">
                      Class {winner.studentClass} · Year {winner.year}
                    </p>
                  </td>
                  <td className="border border-[#94A3B8] px-2.5 py-2 text-center align-middle font-bn font-semibold text-[#0B192C] break-words">
                    {winner.scholarshipType || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Signature Footer */}
          <div
            className="mt-8 pt-2 flex justify-end"
            style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
          >
            <div className="text-center min-w-[200px] space-y-1">
              <div className="h-12 flex items-end justify-center">
                {signatureUrl ? (
                  <img
                    src={signatureUrl}
                    alt="Official Signature"
                    className="max-h-12 max-w-[170px] object-contain mix-blend-multiply"
                  />
                ) : (
                  <div className="h-8" aria-hidden="true" />
                )}
              </div>
              <div className="border-t border-[#475569]/70 pt-1.5 font-bn text-[11px]">
                <p className="font-bold text-[#0B192C] leading-tight">পরিচালক</p>
                <p className="text-[#334155] leading-tight mt-0.5">
                  Science Study Point (SSP)
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
