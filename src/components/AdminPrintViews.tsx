import { useEffect, useId, useState } from 'react';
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
                      className="max-h-11 max-w-[155px] object-contain mix-blend-multiply"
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

function extractSealArchedText(rawType: string, fallback = 'HONOR AWARD'): string {
  const cleaned = (rawType || '').replace(/\(.*?\)/g, '').trim();
  if (!cleaned) return fallback;
  const withoutTrailing = cleaned.replace(/\s*(scholarship|stipend|waiver|program)\s*$/i, '').trim();
  const base = (withoutTrailing || cleaned).toUpperCase();
  if (base.length <= 12) return `${base} AWARD`;
  const firstWord = base.split(/\s+/)[0];
  return `${firstWord.slice(0, 12)} AWARD`;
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

/* Ornate repeating navy filigree border + inner gold diamond lattice + 4 gold corner flourishes */
function OrnateCertificateFrameSvg({ idPrefix }: { idPrefix: string }) {
  const scrollHId = `${idPrefix}-navy-scroll-h`;
  const scrollVId = `${idPrefix}-navy-scroll-v`;
  const latticeId = `${idPrefix}-gold-lattice`;
  const cornerId = `${idPrefix}-corner-flourish`;
  const medalGradId = `${idPrefix}-medal-grad`;
  const ribbonGradId = `${idPrefix}-ribbon-grad`;

  return (
    <svg
      viewBox="0 0 1122 794"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        {/* Horizontal navy scroll pattern */}
        <pattern
          id={scrollHId}
          width="68"
          height="26"
          patternUnits="userSpaceOnUse"
        >
          <rect width="68" height="26" fill="#1b314e" />
          <path
            d="M0 13 C8 3, 18 3, 24 13 C30 23, 40 23, 46 13 C52 3, 60 3, 68 13"
            fill="none"
            stroke="#c7a359"
            strokeWidth="1.6"
          />
          <path
            d="M0 13 C8 23, 18 23, 24 13 C30 3, 40 3, 46 13 C52 23, 60 23, 68 13"
            fill="none"
            stroke="#dfc07b"
            strokeWidth="0.9"
            opacity="0.85"
          />
          <circle cx="12" cy="13" r="2.2" fill="#e5c882" />
          <circle cx="35" cy="13" r="2.8" fill="#1b314e" stroke="#e5c882" strokeWidth="1.1" />
          <circle cx="57" cy="13" r="2.2" fill="#e5c882" />
          <path d="M24 5 L27 9 L24 13 L21 9 Z" fill="#c7a359" opacity="0.9" />
          <path d="M46 13 L49 17 L46 21 L43 17 Z" fill="#c7a359" opacity="0.9" />
        </pattern>

        {/* Vertical navy scroll pattern */}
        <pattern
          id={scrollVId}
          width="26"
          height="68"
          patternUnits="userSpaceOnUse"
        >
          <rect width="26" height="68" fill="#1b314e" />
          <path
            d="M13 0 C3 8, 3 18, 13 24 C23 30, 23 40, 13 46 C3 52, 3 60, 13 68"
            fill="none"
            stroke="#c7a359"
            strokeWidth="1.6"
          />
          <path
            d="M13 0 C23 8, 23 18, 13 24 C23 30, 23 40, 13 46 C3 52, 3 60, 13 68"
            fill="none"
            stroke="#dfc07b"
            strokeWidth="0.9"
            opacity="0.85"
          />
          <circle cx="13" cy="12" r="2.2" fill="#e5c882" />
          <circle cx="13" cy="35" r="2.8" fill="#1b314e" stroke="#e5c882" strokeWidth="1.1" />
          <circle cx="13" cy="57" r="2.2" fill="#e5c882" />
          <path d="M5 24 L9 27 L13 24 L9 21 Z" fill="#c7a359" opacity="0.9" />
          <path d="M13 46 L17 49 L21 46 L17 43 Z" fill="#c7a359" opacity="0.9" />
        </pattern>

        {/* Inner gold diamond lattice strip */}
        <pattern
          id={latticeId}
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 5 L5 0 L10 5 L5 10 Z" fill="none" stroke="#c3a466" strokeWidth="0.8" />
        </pattern>

        {/* Corner scrollwork motif */}
        <g id={cornerId}>
          <path
            d="M4 4 C26 4, 48 6, 66 20 C52 16, 36 16, 28 24 C40 24, 48 32, 46 42 C38 34, 28 34, 22 40 C22 48, 26 56, 32 62 C20 58, 12 46, 12 34 C12 20, 4 12, 4 4 Z"
            fill="#d4b572"
            stroke="#9a7735"
            strokeWidth="0.9"
          />
          <path
            d="M6 12 C6 34, 8 54, 22 72 C17 58, 18 42, 26 32"
            fill="none"
            stroke="#b69148"
            strokeWidth="1.6"
          />
          <path
            d="M12 6 C34 6, 54 8, 72 22 C58 17, 42 18, 32 26"
            fill="none"
            stroke="#b69148"
            strokeWidth="1.6"
          />
          <path
            d="M18 18 C28 18, 34 24, 34 34 C24 34, 18 28, 18 18 Z"
            fill="#fffbf0"
            stroke="#b69148"
            strokeWidth="1.2"
          />
          <circle cx="24" cy="24" r="3" fill="#b69148" />
          <path
            d="M46 14 C56 12, 66 16, 70 24 C61 21, 54 22, 49 26"
            fill="none"
            stroke="#c9a861"
            strokeWidth="1.3"
          />
          <path
            d="M14 46 C12 56, 16 66, 24 70 C21 61, 22 54, 26 49"
            fill="none"
            stroke="#c9a861"
            strokeWidth="1.3"
          />
          <circle cx="76" cy="18" r="2.2" fill="#c9a861" />
          <circle cx="18" cy="76" r="2.2" fill="#c9a861" />
        </g>

        {/* Gold foil metallic gradient for seal & accents */}
        <radialGradient id={medalGradId} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fff0b8" />
          <stop offset="32%" stopColor="#e6c46d" />
          <stop offset="72%" stopColor="#c99f45" />
          <stop offset="100%" stopColor="#9c7526" />
        </radialGradient>
        <linearGradient id={ribbonGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#a97f2c" />
          <stop offset="45%" stopColor="#edd07e" />
          <stop offset="100%" stopColor="#a17726" />
        </linearGradient>
      </defs>

      {/* Outer crisp gold & navy pinstripe */}
      <rect x="26" y="26" width="1070" height="742" fill="none" stroke="#1b314e" strokeWidth="1.6" />
      <rect x="30" y="30" width="1062" height="734" fill="none" stroke="#c7a359" strokeWidth="1.8" />

      {/* Ornate Navy Scrollwork Band (Top / Bottom / Left / Right) */}
      <rect x="32" y="32" width="1058" height="26" fill={`url(#${scrollHId})`} />
      <rect x="32" y="736" width="1058" height="26" fill={`url(#${scrollHId})`} />
      <rect x="32" y="58" width="26" height="678" fill={`url(#${scrollVId})`} />
      <rect x="1064" y="58" width="26" height="678" fill={`url(#${scrollVId})`} />

      {/* 4 Navy Corner Medallions */}
      {[
        [32, 32],
        [1064, 32],
        [32, 736],
        [1064, 736],
      ].map(([cx, cy], idx) => (
        <g key={idx} transform={`translate(${cx},${cy})`}>
          <rect width="26" height="26" fill="#1b314e" stroke="#e5c882" strokeWidth="1.4" />
          <path d="M13 3 L23 13 L13 23 L3 13 Z" fill="#c7a359" />
          <circle cx="13" cy="13" r="4" fill="#1b314e" stroke="#f0d797" strokeWidth="1" />
        </g>
      ))}

      {/* Inner gold hairline & diamond lattice strip */}
      <rect x="60" y="60" width="1002" height="674" fill="none" stroke="#c7a359" strokeWidth="1.6" />
      <rect x="64" y="64" width="994" height="666" fill="none" stroke={`url(#${latticeId})`} strokeWidth="8" />
      <rect x="69" y="69" width="984" height="656" fill="none" stroke="#b59351" strokeWidth="1.4" />
      <rect x="75" y="75" width="972" height="644" fill="none" stroke="#d5bb7f" strokeWidth="0.9" />

      {/* 4 Inner Corner Floral Ornaments */}
      <use href={`#${cornerId}`} x="78" y="78" />
      <use href={`#${cornerId}`} transform="translate(1044,78) scale(-1,1)" />
      <use href={`#${cornerId}`} transform="translate(78,716) scale(1,-1)" />
      <use href={`#${cornerId}`} transform="translate(1044,716) scale(-1,-1)" />
    </svg>
  );
}

/* Circular Science Study Point Emblem Seal (matching Image 1 top center crest) */
function SspCrestEmblem({ idPrefix }: { idPrefix: string }) {
  const topArcId = `${idPrefix}-crest-top-arc`;
  const bottomArcId = `${idPrefix}-crest-bottom-arc`;

  return (
    <svg
      viewBox="0 0 150 150"
      aria-label="Science Study Point Emblem"
      className="h-[92px] w-[92px] sm:h-[114px] sm:w-[114px] print:h-[116px] print:w-[116px] drop-shadow-sm"
    >
      <defs>
        <path id={topArcId} d="M 24 75 A 51 51 0 0 1 126 75" />
        <path id={bottomArcId} d="M 129 75 A 54 54 0 0 1 21 75" />
      </defs>
      {/* Cream halo behind crest so it breaks the top border cleanly */}
      <circle cx="75" cy="75" r="73" fill="#fffdf6" />
      {/* Thin gold outer ring */}
      <circle cx="75" cy="75" r="68" fill="#ffffff" stroke="#c7a359" strokeWidth="2.5" />
      {/* Deep navy band */}
      <circle cx="75" cy="75" r="62" fill="#1b314e" />
      {/* Inner cream medallion */}
      <circle cx="75" cy="75" r="44" fill="#fffdf6" stroke="#d9bc77" strokeWidth="2" />

      {/* Arched top & bottom text */}
      <text
        fill="#f7eed3"
        fontSize="10.2"
        fontWeight="700"
        letterSpacing="1.3"
        className="font-cinzel"
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          SCIENCE STUDY POINT
        </textPath>
      </text>
      <text
        fill="#ecd28b"
        fontSize="6.7"
        fontWeight="600"
        letterSpacing="0.85"
        className="font-cert-sans"
      >
        <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
          EXCELLENCE IN SCIENCE EDUCATION
        </textPath>
      </text>

      {/* Left & right small stars */}
      <circle cx="22" cy="75" r="2" fill="#dfc07b" />
      <circle cx="128" cy="75" r="2" fill="#dfc07b" />

      {/* Subtle gold laurel branches inside inner circle */}
      <path
        d="M52 103 C41 91, 41 72, 49 60 M98 103 C109 91, 109 72, 101 60"
        fill="none"
        stroke="#c59e4c"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {[
        [44, 92, -35],
        [42, 82, -20],
        [43, 72, -5],
        [47, 63, 15],
        [106, 92, 35],
        [108, 82, 20],
        [107, 72, 5],
        [103, 63, -15],
      ].map(([x, y, rot], i) => (
        <ellipse
          key={i}
          cx={x}
          cy={y}
          rx="2.6"
          ry="5.2"
          fill="#c9a553"
          transform={`rotate(${rot} ${x} ${y})`}
        />
      ))}

      {/* Graduation Cap */}
      <polygon points="75,45 96,54 75,63 54,54" fill="#1b314e" />
      <path d="M62 59 V66 C62 69 88 69 88 66 V59 L75 64 Z" fill="#1b314e" />
      <line x1="94" y1="54" x2="94" y2="66" stroke="#c59e4c" strokeWidth="1.8" />
      <circle cx="94" cy="67" r="2" fill="#c59e4c" />

      {/* Open Book */}
      <path
        d="M53 76 C61 73, 69 75, 75 79 C81 75, 89 73, 97 76 V98 C89 95, 81 97, 75 101 C69 97, 61 95, 53 98 Z"
        fill="#1b314e"
      />
      <path
        d="M56 78.5 C62 76.5, 69 78, 74 81.5 V97.5 C69 94.5, 62 93.5, 56 95.5 Z M94 78.5 C88 76.5, 81 78, 76 81.5 V97.5 C81 94.5, 88 93.5, 94 95.5 Z"
        fill="#fffdf6"
      />
      {/* Torch flame at center */}
      <path
        d="M75 68 C79 73, 80 78, 75 81 C70 78, 71 73, 75 68 Z"
        fill="#d19d37"
      />
      <rect x="73.2" y="81" width="3.6" height="12" rx="1" fill="#1b314e" />
      <line x1="70" y1="106" x2="80" y2="106" stroke="#c59e4c" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/* Embossed Scalloped Gold Foil Ribbon Seal (matching Image 1 bottom center seal) */
function EmbossedRibbonSeal({
  idPrefix,
  archedLabel,
  year,
}: {
  idPrefix: string;
  archedLabel: string;
  year: string;
}) {
  const topArcId = `${idPrefix}-seal-top-arc`;
  const foilGradId = `${idPrefix}-gold-foil`;
  const ribbonGradId = `${idPrefix}-gold-ribbon`;

  // Build scalloped starburst outer perimeter
  const spikes = 36;
  const cx = 65;
  const cy = 58;
  const outerR = 50;
  const innerR = 45.5;
  const points: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / spikes;
    points.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }

  return (
    <svg
      viewBox="0 0 130 142"
      aria-hidden="true"
      className="h-[104px] w-[96px] sm:h-[124px] sm:w-[114px] print:h-[126px] print:w-[116px] drop-shadow-md"
    >
      <defs>
        <path id={topArcId} d="M 32 58 A 33 33 0 0 1 98 58" />
        <radialGradient id={foilGradId} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#fff2be" />
          <stop offset="30%" stopColor="#e8c872" />
          <stop offset="70%" stopColor="#c79c3f" />
          <stop offset="100%" stopColor="#9a7122" />
        </radialGradient>
        <linearGradient id={ribbonGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#a57b28" />
          <stop offset="48%" stopColor="#f0d282" />
          <stop offset="100%" stopColor="#9c7221" />
        </linearGradient>
      </defs>

      {/* Hanging double ribbons */}
      <polygon
        points="42,92 61,95 45,140 36,129 22,135"
        fill={`url(#${ribbonGradId})`}
        stroke="#8d651c"
        strokeWidth="0.9"
      />
      <polygon
        points="88,92 69,95 85,140 94,129 108,135"
        fill={`url(#${ribbonGradId})`}
        stroke="#8d651c"
        strokeWidth="0.9"
      />

      {/* Scalloped outer seal edge */}
      <polygon
        points={points.join(' ')}
        fill={`url(#${foilGradId})`}
        stroke="#9b7223"
        strokeWidth="1"
      />
      {/* Embossed inner rings */}
      <circle cx={cx} cy={cy} r="41" fill="none" stroke="#fff6d6" strokeWidth="1.3" opacity="0.85" />
      <circle cx={cx} cy={cy} r="38" fill="none" stroke="#8f671e" strokeWidth="0.9" opacity="0.65" />
      <circle cx={cx} cy={cy} r="28" fill="none" stroke="#8f671e" strokeWidth="0.8" opacity="0.5" />

      {/* Arched award title */}
      <text
        fill="#3a2808"
        fontSize="8.6"
        fontWeight="700"
        letterSpacing="0.8"
        className="font-cert-sans"
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          {archedLabel}
        </textPath>
      </text>

      {/* Tiny stars */}
      <text x="27" y="61" fill="#4f370d" fontSize="6.5">★</text>
      <text x="98" y="61" fill="#4f370d" fontSize="6.5">★</text>

      {/* Center stacked text */}
      <text
        x={cx}
        y="50"
        textAnchor="middle"
        fill="#2d1f06"
        fontSize="8.4"
        fontWeight="800"
        letterSpacing="0.5"
        className="font-cert-sans"
      >
        SCIENCE
      </text>
      <text
        x={cx}
        y="60"
        textAnchor="middle"
        fill="#2d1f06"
        fontSize="8.4"
        fontWeight="800"
        letterSpacing="0.5"
        className="font-cert-sans"
      >
        STUDY
      </text>
      <text
        x={cx}
        y="70"
        textAnchor="middle"
        fill="#2d1f06"
        fontSize="8.4"
        fontWeight="800"
        letterSpacing="0.5"
        className="font-cert-sans"
      >
        POINT
      </text>
      <text
        x={cx}
        y="88"
        textAnchor="middle"
        fill="#3a2808"
        fontSize="8.5"
        fontWeight="700"
        letterSpacing="1"
        className="font-cert-sans"
      >
        {year}
      </text>
    </svg>
  );
}

/* Double-framed notched footer box matching Image 1 */
function NotchedFooterBox({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative border-[1.5px] border-[#b7954f] bg-[#fbf7ec]/90 px-4 py-2.5 ${className}`}>
      <div className="pointer-events-none absolute inset-[3px] border border-[#d6be86]" />
      {/* Small chamfered corner squares */}
      <span className="pointer-events-none absolute -top-[1px] -left-[1px] h-2 w-2 border-r border-b border-[#b7954f] bg-[#faf5e8]" />
      <span className="pointer-events-none absolute -top-[1px] -right-[1px] h-2 w-2 border-l border-b border-[#b7954f] bg-[#faf5e8]" />
      <span className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-2 w-2 border-r border-t border-[#b7954f] bg-[#faf5e8]" />
      <span className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-2 w-2 border-l border-t border-[#b7954f] bg-[#faf5e8]" />
      <div className="relative z-10">{children}</div>
    </div>
  );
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
  coordinatorSignatureUrl?: string;
  directorSignatureUrl?: string;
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
  coordinatorSignatureUrl,
  directorSignatureUrl,
  onClose,
}: RoyalCertificateModalProps) {
  const effectiveDirSig = directorSignatureUrl || signatureUrl || '';
  const effectiveCoordSig = coordinatorSignatureUrl || '';
  const [rollNo, setRollNo] = useState(initialRoll);
  const [studentName, setStudentName] = useState(initialName);
  const [batchOrClass, setBatchOrClass] = useState(initialBatchOrClass);
  const [certificateId, setCertificateId] = useState(initialCertificateId);
  const [typeOrGrade, setTypeOrGrade] = useState(initialTypeOrGrade);
  const [coordName, setCoordName] = useState('');
  const [coordTitle, setCoordTitle] = useState('Academic Coordinator');
  const [dirName, setDirName] = useState(SITE_INFO.instructorName);
  const [dirTitle, setDirTitle] = useState('Director, Science Study Point');
  const [useUploadedCoordSig, setUseUploadedCoordSig] = useState(Boolean(effectiveCoordSig));
  const [useUploadedDirSig, setUseUploadedDirSig] = useState(Boolean(effectiveDirSig));
  const [showEditor, setShowEditor] = useState(false);

  useEffect(() => {
    setUseUploadedCoordSig(Boolean(effectiveCoordSig));
  }, [effectiveCoordSig]);

  useEffect(() => {
    setUseUploadedDirSig(Boolean(effectiveDirSig));
  }, [effectiveDirSig]);

  useEffect(() => {
    document.body.classList.add('ssp-printing-portal');
    return () => {
      document.body.classList.remove('ssp-printing-portal');
    };
  }, []);

  const isScholarship = mode === 'scholarship';
  const sealArchedLabel = extractSealArchedText(
    typeOrGrade,
    isScholarship ? 'SCHOLAR AWARD' : 'MERIT AWARD'
  );
  const displayYear = (year || String(new Date().getFullYear())).trim();
  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B192C]/85 p-4 backdrop-blur-xs print-overlay print-portal print-certificate-portal">
      <div className="mx-auto max-w-[1122px] space-y-3 print-certificate-wrap">
        {/* Toolbar (hidden when printing) */}
        <div className="rounded-lg bg-white px-4 py-3 shadow-lg print-hidden space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-[#1b314e]">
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
                className="inline-flex items-center gap-1.5 rounded-md border border-[#d7b46a] bg-[#fbf7ee] px-3 py-2 text-xs font-semibold text-[#1b314e] hover:bg-[#f5ecd7]"
              >
                {showEditor ? 'Hide Fields' : 'Edit Fields'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-md bg-[#1b314e] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#244066]"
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
            <div className="space-y-3 border-t border-[#E2E6EC] pt-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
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
                    {isScholarship ? 'Scholarship Type' : 'Grade / Result'}
                  </label>
                  <input
                    type="text"
                    value={typeOrGrade}
                    onChange={(e) => setTypeOrGrade(e.target.value)}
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
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 items-end">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Signature 1 Name
                  </label>
                  <input
                    type="text"
                    value={coordName}
                    onChange={(e) => setCoordName(e.target.value)}
                    placeholder="Blank (sign by hand) or type"
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Signature 1 Title
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={coordTitle}
                      onChange={(e) => setCoordTitle(e.target.value)}
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                    />
                    {effectiveCoordSig && (
                      <label className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-[#475569] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useUploadedCoordSig}
                          onChange={(e) => setUseUploadedCoordSig(e.target.checked)}
                        />
                        Use Image
                      </label>
                    )}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Signature 2 Name
                  </label>
                  <input
                    type="text"
                    value={dirName}
                    onChange={(e) => setDirName(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Signature 2 Title
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={dirTitle}
                      onChange={(e) => setDirTitle(e.target.value)}
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                    />
                    {effectiveDirSig && (
                      <label className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-[#475569] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useUploadedDirSig}
                          onChange={(e) => setUseUploadedDirSig(e.target.checked)}
                        />
                        Use Image
                      </label>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Ornate A4 Landscape Certificate Sheet (matching Image 1) */}
        <article className="print-sheet print-certificate-sheet ssp-cert-parchment font-cert-sans relative mx-auto w-full overflow-hidden aspect-[1.414/1]">
          {/* Vector Ornate Navy Filigree Border + Gold Diamond Lattice + Corner Flourishes */}
          <OrnateCertificateFrameSvg idPrefix={`single-${instanceId}`} />

          {/* Main Content Positioned Inside the Frame */}
          <div className="relative z-10 flex h-full w-full flex-col justify-between px-[9.5%] pt-[4.6%] pb-[8.2%] print:pb-[8.2%]">
            {/* TOP: Crest Emblem breaking over top border */}
            <div className="flex flex-col items-center text-center">
              <div className="-mt-[1%] mb-1">
                <SspCrestEmblem idPrefix={`single-${instanceId}`} />
              </div>

              <div className="font-cinzel text-2xl sm:text-[32px] print:text-[33px] font-extrabold tracking-[2px] text-[#1b314e] leading-tight">
                SCIENCE STUDY POINT
              </div>
              <div className="mt-0.5 text-[10px] sm:text-[12.5px] print:text-[13px] font-medium uppercase tracking-[1.9px] text-[#1f2937]">
                {isScholarship
                  ? 'ACADEMIC EXCELLENCE & SCHOLARSHIP PROGRAM'
                  : 'ACADEMIC EXCELLENCE & ACHIEVEMENT PROGRAM'}
              </div>

              <h1 className="ssp-cert-gold-title font-cinzel-dec mt-2 sm:mt-2.5 text-2xl sm:text-[40px] print:text-[42px] font-bold uppercase tracking-[1.5px] leading-[1.1]">
                {isScholarship
                  ? 'Certificate of Scholarship'
                  : 'Certificate of Achievement'}
              </h1>

              <p className="mt-1.5 sm:mt-2 text-xs sm:text-[15.5px] print:text-[16px] font-medium text-[#1f2937]">
                This certificate is proudly awarded to
              </p>

              {/* Dynamic Student Name */}
              <div className="font-script mx-auto mt-0.5 w-full max-w-[660px] border-b-[1.5px] border-[#b89a5c] pb-0.5 text-4xl sm:text-[60px] print:text-[64px] text-[#1b314e] leading-[1.04]">
                {studentName}
              </div>

              {/* Dynamic Roll No & Batch / Class */}
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-xs sm:text-[14.5px] print:text-[15px] font-medium text-[#1f2937]">
                <span>
                  Roll No: <strong className="font-semibold font-mono-num">{rollNo}</strong>
                </span>
                <span aria-hidden="true" className="text-[#1b314e]">▪</span>
                <span>
                  Batch: <strong className="font-semibold">{batchOrClass}</strong>
                </span>
              </div>

              {/* Tapered Gold Lines + Outlined Scholarship Type Badge */}
              <div className="mt-2 sm:mt-2.5 flex w-full max-w-[760px] items-center justify-center">
                <span className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-[#c7a359] to-[#b8954d]" />
                <span
                  aria-hidden="true"
                  className="mx-1 h-2 w-2 rotate-45 border border-[#b8954d] bg-[#fdfaf1]"
                />
                <div className="rounded-full border-[1.5px] border-[#b8954d] bg-[#fdfaf1] px-5 sm:px-7 py-0.5 text-xs sm:text-[14.5px] print:text-[15px] font-bold text-[#142338] shadow-2xs ring-1 ring-[#e2cca0]/70 ring-inset">
                  {isScholarship ? 'Scholarship Type: ' : 'Grade / Result: '}
                  <span>{typeOrGrade}</span>
                </div>
                <span
                  aria-hidden="true"
                  className="mx-1 h-2 w-2 rotate-45 border border-[#b8954d] bg-[#fdfaf1]"
                />
                <span className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-[#c7a359] to-[#b8954d]" />
              </div>

              {/* Dynamic Citation Paragraph */}
              <p className="mx-auto mt-2.5 sm:mt-3 max-w-[760px] text-center text-xs sm:text-[14.5px] print:text-[15px] leading-[1.5] text-[#1f2937]">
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
                    the <strong>Science Study Point {typeOrGrade}.</strong>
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
                    this <strong>Science Study Point Certificate of Achievement.</strong>
                  </>
                )}
                {note ? (
                  <span className="mt-0.5 block italic text-[11.5px] sm:text-[12.5px] text-[#4b5563]">
                    {note}
                  </span>
                ) : null}
              </p>
            </div>

            {/* FOOTER: Left Notched Date/ID Box | Center Gold Ribbon Seal | Right Notched Dual Signatures Box (cleanly inside inner gold margin) */}
            <div className="relative grid grid-cols-[0.88fr_auto_1.18fr] items-end gap-3 sm:gap-4 px-1">
              {/* Left: Date & Certificate ID */}
              <NotchedFooterBox className="mb-0.5 py-2 text-center">
                <div className="text-[10.5px] sm:text-[12.5px] print:text-[13px] leading-[1.55] text-[#1f2937] whitespace-nowrap">
                  <div>
                    <strong>Date:</strong> {issueDate}
                  </div>
                  <div>
                    <strong>Certificate ID:</strong>{' '}
                    <span className="font-mono-num font-semibold">{certificateId}</span>
                  </div>
                </div>
              </NotchedFooterBox>

              {/* Center: Embossed Gold Ribbon Seal */}
              <div className="-mb-5 sm:-mb-6 print:-mb-6 flex items-end justify-center px-0.5">
                <EmbossedRibbonSeal
                  idPrefix={`single-${instanceId}`}
                  archedLabel={sealArchedLabel}
                  year={displayYear}
                />
              </div>

              {/* Right: Dual Signatures Box */}
              <NotchedFooterBox className="mb-0.5 px-3 py-2">
                <div className="grid grid-cols-2 gap-3 text-center items-end">
                  <div className="min-w-0">
                    <div className="mb-1 flex h-[28px] sm:h-[32px] items-end justify-center border-b-[1px] border-dotted border-[#4b5563] pb-0.5">
                      {effectiveCoordSig && useUploadedCoordSig ? (
                        <img
                          src={effectiveCoordSig}
                          alt="Academic Coordinator signature"
                          className="max-h-[28px] max-w-[115px] object-contain mix-blend-multiply"
                        />
                      ) : coordName ? (
                        <span className="font-handwriting text-[17px] sm:text-[21px] leading-none text-[#142338] whitespace-nowrap">
                          {coordName}
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[8.5px] sm:text-[10px] print:text-[10px] font-semibold text-[#1f2937] leading-tight whitespace-nowrap">
                      {coordTitle}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="mb-1 flex h-[28px] sm:h-[32px] items-end justify-center border-b-[1px] border-dotted border-[#4b5563] pb-0.5">
                      {effectiveDirSig && useUploadedDirSig ? (
                        <img
                          src={effectiveDirSig}
                          alt="Director signature"
                          className="max-h-[28px] max-w-[115px] object-contain mix-blend-multiply"
                        />
                      ) : dirName ? (
                        <span className="font-handwriting text-[17px] sm:text-[21px] leading-none text-[#142338] whitespace-nowrap">
                          {dirName}
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[8.5px] sm:text-[10px] print:text-[10px] font-semibold text-[#1f2937] leading-tight whitespace-nowrap">
                      {dirTitle}
                    </div>
                  </div>
                </div>
              </NotchedFooterBox>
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
  coordinatorSignatureUrl,
  directorSignatureUrl,
  onClose,
}: {
  record: AdmissionRecord;
  signatureUrl?: string;
  coordinatorSignatureUrl?: string;
  directorSignatureUrl?: string;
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
      coordinatorSignatureUrl={coordinatorSignatureUrl}
      directorSignatureUrl={directorSignatureUrl}
      onClose={onClose}
    />
  );
}

/* ==================== UNIFIED SCHOLARSHIP CERTIFICATE ==================== */

export function PrintableScholarshipCertificate({
  data,
  signatureUrl,
  coordinatorSignatureUrl,
  directorSignatureUrl,
  onClose,
}: {
  data: UnifiedScholarshipCertificateData;
  signatureUrl?: string;
  coordinatorSignatureUrl?: string;
  directorSignatureUrl?: string;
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
      coordinatorSignatureUrl={coordinatorSignatureUrl}
      directorSignatureUrl={directorSignatureUrl}
      onClose={onClose}
    />
  );
}

/* ==================== BULK SCHOLARSHIP CERTIFICATES (A4 Landscape, 1 per page) ==================== */

export function PrintableBulkScholarshipCertificates({
  items,
  title,
  coordinatorSignatureUrl,
  directorSignatureUrl,
  onClose,
}: {
  items: UnifiedScholarshipCertificateData[];
  title: string;
  coordinatorSignatureUrl?: string;
  directorSignatureUrl?: string;
  onClose: () => void;
}) {
  const effectiveCoordSig = coordinatorSignatureUrl || '';
  const effectiveDirSig = directorSignatureUrl || '';
  const [coordName, setCoordName] = useState('');
  const [coordTitle, setCoordTitle] = useState('Academic Coordinator');
  const [dirName, setDirName] = useState(SITE_INFO.instructorName);
  const [dirTitle, setDirTitle] = useState('Director, Science Study Point');
  const [useUploadedCoordSig, setUseUploadedCoordSig] = useState(Boolean(effectiveCoordSig));
  const [useUploadedDirSig, setUseUploadedDirSig] = useState(Boolean(effectiveDirSig));
  const [showSigEditor, setShowSigEditor] = useState(false);

  useEffect(() => {
    setUseUploadedCoordSig(Boolean(effectiveCoordSig));
  }, [effectiveCoordSig]);

  useEffect(() => {
    setUseUploadedDirSig(Boolean(effectiveDirSig));
  }, [effectiveDirSig]);

  useEffect(() => {
    document.body.classList.add('ssp-printing-portal');
    return () => {
      document.body.classList.remove('ssp-printing-portal');
    };
  }, []);

  const modal = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B192C]/85 p-4 backdrop-blur-xs print-overlay print-portal print-certificate-portal">
      <div className="mx-auto max-w-[1122px] space-y-4 print-certificate-wrap print:space-y-0">
        {/* Toolbar (hidden when printing) */}
        <div className="rounded-lg bg-white px-4 py-3 shadow-lg print-hidden space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-[#1b314e]">
              <Award className="h-4.5 w-4.5 text-[#a67c37]" />
              <span>
                {title} ·{' '}
                <span className="font-mono-num font-semibold text-[#a67c37]">
                  Total: {items.length} (A4 Landscape — 1 per page)
                </span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSigEditor((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#d7b46a] bg-[#fbf7ee] px-3 py-2 text-xs font-semibold text-[#1b314e] hover:bg-[#f5ecd7]"
              >
                {showSigEditor ? 'Hide Signatures' : 'Edit Signatures'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-md bg-[#1b314e] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#244066]"
              >
                <Printer className="h-4 w-4 text-[#d7b46a]" />
                Print All ({items.length}) / Save PDF
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close bulk certificate preview"
                className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E6EC] text-[#475569] hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showSigEditor && (
            <div className="grid grid-cols-1 gap-2.5 border-t border-[#E2E6EC] pt-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Signature 1 Name
                </label>
                <input
                  type="text"
                  value={coordName}
                  onChange={(e) => setCoordName(e.target.value)}
                  placeholder="Blank or type"
                  className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Signature 1 Title
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={coordTitle}
                    onChange={(e) => setCoordTitle(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                  />
                  {effectiveCoordSig && (
                    <label className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-[#475569] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useUploadedCoordSig}
                        onChange={(e) => setUseUploadedCoordSig(e.target.checked)}
                      />
                      Image
                    </label>
                  )}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Signature 2 Name
                </label>
                <input
                  type="text"
                  value={dirName}
                  onChange={(e) => setDirName(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Signature 2 Title
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={dirTitle}
                    onChange={(e) => setDirTitle(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                  />
                  {effectiveDirSig && (
                    <label className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-[#475569] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useUploadedDirSig}
                        onChange={(e) => setUseUploadedDirSig(e.target.checked)}
                      />
                      Image
                    </label>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* All certificates stacked (1 per A4 Landscape page when printing) */}
        {items.map((item, idx) => {
          const issueDate = formatFullCertificateDate(item.issueDate);
          const displayYear = (item.year || String(new Date().getFullYear())).trim();
          const certificateId =
            item.certificateId?.trim() || buildDefaultCertificateId('SCH', displayYear, item.rollNo);
          const sealArchedLabel = extractSealArchedText(item.scholarshipType, 'SCHOLAR AWARD');
          const prefix = `bulk-${idx}-${item.rollNo.replace(/[^a-zA-Z0-9]/g, '')}`;

          return (
            <article
              key={`${item.certificateId || item.rollNo}-${idx}`}
              className="print-sheet print-certificate-sheet print-certificate-sheet-multi ssp-cert-parchment font-cert-sans relative mx-auto w-full overflow-hidden aspect-[1.414/1]"
            >
              <OrnateCertificateFrameSvg idPrefix={prefix} />

              <div className="relative z-10 flex h-full w-full flex-col justify-between px-[9.5%] pt-[4.6%] pb-[8.2%] print:pb-[8.2%]">
                <div className="flex flex-col items-center text-center">
                  <div className="-mt-[1%] mb-1">
                    <SspCrestEmblem idPrefix={prefix} />
                  </div>

                  <div className="font-cinzel text-2xl sm:text-[32px] print:text-[33px] font-extrabold tracking-[2px] text-[#1b314e] leading-tight">
                    SCIENCE STUDY POINT
                  </div>
                  <div className="mt-0.5 text-[10px] sm:text-[12.5px] print:text-[13px] font-medium uppercase tracking-[1.9px] text-[#1f2937]">
                    ACADEMIC EXCELLENCE &amp; SCHOLARSHIP PROGRAM
                  </div>

                  <h1 className="ssp-cert-gold-title font-cinzel-dec mt-2 sm:mt-2.5 text-2xl sm:text-[40px] print:text-[42px] font-bold uppercase tracking-[1.5px] leading-[1.1]">
                    Certificate of Scholarship
                  </h1>

                  <p className="mt-1.5 sm:mt-2 text-xs sm:text-[15.5px] print:text-[16px] font-medium text-[#1f2937]">
                    This certificate is proudly awarded to
                  </p>

                  <div className="font-script mx-auto mt-0.5 w-full max-w-[660px] border-b-[1.5px] border-[#b89a5c] pb-0.5 text-4xl sm:text-[60px] print:text-[64px] text-[#1b314e] leading-[1.04]">
                    {item.studentName}
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-xs sm:text-[14.5px] print:text-[15px] font-medium text-[#1f2937]">
                    <span>
                      Roll No: <strong className="font-semibold font-mono-num">{item.rollNo}</strong>
                    </span>
                    <span aria-hidden="true" className="text-[#1b314e]">▪</span>
                    <span>
                      Batch: <strong className="font-semibold">{item.classOrBatchLabel}</strong>
                    </span>
                  </div>

                  <div className="mt-2 sm:mt-2.5 flex w-full max-w-[760px] items-center justify-center">
                    <span className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-[#c7a359] to-[#b8954d]" />
                    <span
                      aria-hidden="true"
                      className="mx-1 h-2 w-2 rotate-45 border border-[#b8954d] bg-[#fdfaf1]"
                    />
                    <div className="rounded-full border-[1.5px] border-[#b8954d] bg-[#fdfaf1] px-5 sm:px-7 py-0.5 text-xs sm:text-[14.5px] print:text-[15px] font-bold text-[#142338] shadow-2xs ring-1 ring-[#e2cca0]/70 ring-inset">
                      Scholarship Type: <span>{item.scholarshipType}</span>
                    </div>
                    <span
                      aria-hidden="true"
                      className="mx-1 h-2 w-2 rotate-45 border border-[#b8954d] bg-[#fdfaf1]"
                    />
                    <span className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-[#c7a359] to-[#b8954d]" />
                  </div>

                  <p className="mx-auto mt-2.5 sm:mt-3 max-w-[760px] text-center text-xs sm:text-[14.5px] print:text-[15px] leading-[1.5] text-[#1f2937]">
                    In recognition of outstanding academic merit, exceptional performance in the
                    Scholarship Evaluation Examination
                    {item.institution ? (
                      <>
                        {' '}representing <strong>{item.institution}</strong>
                      </>
                    ) : null}
                    , and dedicated pursuit of scientific knowledge, the recipient is honored with
                    the <strong>Science Study Point {item.scholarshipType}.</strong>
                    {item.note ? (
                      <span className="mt-0.5 block italic text-[11.5px] sm:text-[12.5px] text-[#4b5563]">
                        {item.note}
                      </span>
                    ) : null}
                  </p>
                </div>

                <div className="relative grid grid-cols-[0.88fr_auto_1.18fr] items-end gap-3 sm:gap-4 px-1">
                  <NotchedFooterBox className="mb-0.5 py-2 text-center">
                    <div className="text-[10.5px] sm:text-[12.5px] print:text-[13px] leading-[1.55] text-[#1f2937] whitespace-nowrap">
                      <div>
                        <strong>Date:</strong> {issueDate}
                      </div>
                      <div>
                        <strong>Certificate ID:</strong>{' '}
                        <span className="font-mono-num font-semibold">{certificateId}</span>
                      </div>
                    </div>
                  </NotchedFooterBox>

                  <div className="-mb-5 sm:-mb-6 print:-mb-6 flex items-end justify-center px-0.5">
                    <EmbossedRibbonSeal
                      idPrefix={prefix}
                      archedLabel={sealArchedLabel}
                      year={displayYear}
                    />
                  </div>

                  <NotchedFooterBox className="mb-0.5 px-3 py-2">
                    <div className="grid grid-cols-2 gap-3 text-center items-end">
                      <div className="min-w-0">
                        <div className="mb-1 flex h-[28px] sm:h-[32px] items-end justify-center border-b-[1px] border-dotted border-[#4b5563] pb-0.5">
                          {effectiveCoordSig && useUploadedCoordSig ? (
                            <img
                              src={effectiveCoordSig}
                              alt="Academic Coordinator signature"
                              className="max-h-[28px] max-w-[115px] object-contain mix-blend-multiply"
                            />
                          ) : coordName ? (
                            <span className="font-handwriting text-[17px] sm:text-[21px] leading-none text-[#142338] whitespace-nowrap">
                              {coordName}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[8.5px] sm:text-[10px] print:text-[10px] font-semibold text-[#1f2937] leading-tight whitespace-nowrap">
                          {coordTitle}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="mb-1 flex h-[28px] sm:h-[32px] items-end justify-center border-b-[1px] border-dotted border-[#4b5563] pb-0.5">
                          {effectiveDirSig && useUploadedDirSig ? (
                            <img
                              src={effectiveDirSig}
                              alt="Director signature"
                              className="max-h-[28px] max-w-[115px] object-contain mix-blend-multiply"
                            />
                          ) : dirName ? (
                            <span className="font-handwriting text-[17px] sm:text-[21px] leading-none text-[#142338] whitespace-nowrap">
                              {dirName}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[8.5px] sm:text-[10px] print:text-[10px] font-semibold text-[#1f2937] leading-tight whitespace-nowrap">
                          {dirTitle}
                        </div>
                      </div>
                    </div>
                  </NotchedFooterBox>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
