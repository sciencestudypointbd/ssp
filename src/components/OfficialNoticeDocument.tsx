import { Pin, Printer, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { SITE_INFO } from '../data/siteData';

export interface OfficialNoticeDocumentProps {
  heading: string;
  date: string;
  body?: string;
  pinned?: boolean;
  officialSignatureUrl?: string;
  attachment?: React.ReactNode;
}

export function OfficialNoticeDocument({
  heading,
  date,
  body,
  pinned,
  officialSignatureUrl,
  attachment,
}: OfficialNoticeDocumentProps) {
  return (
    <div className="space-y-5 text-[#0F172A]">
      {/* Official Institution Letterhead */}
      <div className="border-b-2 border-[#0B1220] pb-4 flex items-center gap-3.5">
        <img
          src="/assets/ssp_logo.png"
          alt={`${SITE_INFO.brandName} Logo`}
          className="h-12 w-12 rounded-full object-cover ring-1 ring-[#C59B27] shrink-0"
        />
        <div className="min-w-0">
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0B1220] leading-tight">
            {SITE_INFO.brandName}
          </h3>
          <p className="text-xs text-[#475569] leading-snug">
            {SITE_INFO.tagline} · {SITE_INFO.address}
          </p>
        </div>
      </div>

      {/* Date row (right-aligned) */}
      <div className="flex items-center justify-between gap-3 text-xs text-[#334155]">
        <div>
          {pinned && (
            <span className="inline-flex items-center gap-1 rounded bg-[#FDF6E7] border border-[#D99A26]/40 px-2 py-0.5 text-[11px] font-semibold text-[#A66E12]">
              <Pin className="h-3 w-3 fill-[#D99A26]" />
              Pinned
            </span>
          )}
        </div>
        <p className="font-bn text-xs sm:text-[13px] font-medium text-[#334155]">
          তারিখ: <span className="font-mono-num font-semibold text-[#0B1220]">{date}</span>
        </p>
      </div>

      {/* Single Notice Heading */}
      <h4 className="font-bn text-lg sm:text-xl font-bold text-[#0B1220] leading-snug text-center pt-1">
        {heading}
      </h4>

      {/* Notice Body */}
      {body && (
        <div className="font-bn text-[15px] leading-[1.85] text-[#0F172A] whitespace-pre-line min-h-[120px]">
          {body}
        </div>
      )}

      {/* Official Signature Footer */}
      <div
        className="pt-8 flex justify-end"
        style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
      >
        <div className="text-center min-w-[200px] space-y-1">
          <div className="h-14 flex items-end justify-center">
            {officialSignatureUrl ? (
              <img
                src={officialSignatureUrl}
                alt="Official Signature"
                className="max-h-14 max-w-[180px] object-contain mix-blend-multiply"
              />
            ) : (
              <div className="h-10" aria-hidden="true" />
            )}
          </div>
          <div className="border-t border-[#475569]/70 pt-1.5 font-bn">
            <p className="text-sm font-bold text-[#0B1220] leading-tight">পরিচালক</p>
            <p className="text-xs font-medium text-[#334155] leading-tight mt-0.5">
              Science Study Point (SSP)
            </p>
          </div>
        </div>
      </div>

      {/* Optional Attachment / PDF Preview (below signature) */}
      {attachment && (
        <div className="pt-5 border-t border-[#E2E6EC] print-hidden">{attachment}</div>
      )}
    </div>
  );
}

interface PrintableOfficialNoticeProps {
  heading: string;
  date: string;
  body?: string;
  officialSignatureUrl?: string;
  onClose: () => void;
}

export function PrintableOfficialNotice({
  heading,
  date,
  body,
  officialSignatureUrl,
  onClose,
}: PrintableOfficialNoticeProps) {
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

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto ssp-thin-scroll bg-[#0B192C]/85 p-4 backdrop-blur-xs print-overlay print-portal print-notice-portal">
      <div className="mx-auto max-w-[780px] print:max-w-none space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-2.5 shadow-lg print-hidden">
          <p className="font-bn text-sm font-semibold text-[#0B192C] truncate">
            {heading}
          </p>
          <div className="flex items-center gap-2 shrink-0">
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
              aria-label="Close notice print preview"
              className="rounded-md border border-[#CBD5E1] p-2 text-[#475569] hover:bg-[#F1F5F9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8 sm:p-10 print:rounded-none print:shadow-none print:p-0">
          <OfficialNoticeDocument
            heading={heading}
            date={date}
            body={body}
            officialSignatureUrl={officialSignatureUrl}
          />
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}

interface OfficialNoticeModalProps {
  heading: string;
  date: string;
  body?: string;
  pinned?: boolean;
  officialSignatureUrl?: string;
  attachment?: React.ReactNode;
  allowPrint?: boolean;
  onClose: () => void;
}

export function OfficialNoticeModal({
  heading,
  date,
  body,
  pinned,
  officialSignatureUrl,
  attachment,
  allowPrint = true,
  onClose,
}: OfficialNoticeModalProps) {
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !printing) onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, printing]);

  if (printing) {
    return (
      <PrintableOfficialNotice
        heading={heading}
        date={date}
        body={body}
        officialSignatureUrl={officialSignatureUrl}
        onClose={() => setPrinting(false)}
      />
    );
  }

  const modal = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl bg-white shadow-2xl border border-[#E2E6EC] overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220] transition-colors"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <div className="overflow-y-auto ssp-thin-scroll px-6 py-6 sm:px-8 sm:py-7">
          <OfficialNoticeDocument
            heading={heading}
            date={date}
            body={body}
            pinned={pinned}
            officialSignatureUrl={officialSignatureUrl}
            attachment={attachment}
          />
        </div>

        <div className="border-t border-[#E2E6EC] bg-[#F8F9FB]/70 px-6 py-3 flex items-center justify-end gap-2 shrink-0">
          {allowPrint && (
            <button
              type="button"
              onClick={() => setPrinting(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1220] hover:bg-[#F1F5F9]"
            >
              <Printer className="h-3.5 w-3.5 text-[#A66E12]" />
              Print Notice
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#0B1220] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
