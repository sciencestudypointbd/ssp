import { Download, ExternalLink, FileText } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import {
  downloadPdfFile,
  getPdfEmbedUrl,
  isSafeHttpUrl,
  isSafePdfDataUrl,
  pdfDataUrlToBlobUrl,
} from '../lib/firebaseService';

interface PdfViewerBlockProps {
  pdfUrl?: string;
  pdfData?: string;
  pdfName?: string;
  title?: string;
}

export function PdfViewerBlock({
  pdfUrl,
  pdfData,
  pdfName,
  title = 'PDF Document',
}: PdfViewerBlockProps) {
  const safeExternal = useMemo(() => getPdfEmbedUrl(pdfUrl), [pdfUrl]);
  const blobUrl = useMemo(() => {
    if (pdfData && isSafePdfDataUrl(pdfData)) {
      return pdfDataUrlToBlobUrl(pdfData);
    }
    return null;
  }, [pdfData]);

  useEffect(() => {
    return () => {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, [blobUrl]);

  const previewSrc = blobUrl || safeExternal;
  const externalHref =
    blobUrl || (pdfUrl && isSafeHttpUrl(pdfUrl) ? pdfUrl.trim() : null);

  if (!previewSrc) return null;

  return (
    <div className="space-y-3 rounded-xl border border-[#E2E6EC] bg-[#F8F9FB] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 text-[#A66E12] shrink-0" />
          <span className="text-xs font-semibold text-[#0B1220] truncate">
            {pdfName || `${title}.pdf`}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {externalHref && (
            <a
              href={externalHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0B1220] hover:bg-[#F1F5F9]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open PDF
            </a>
          )}
          <button
            type="button"
            onClick={() => downloadPdfFile({ pdfData, pdfUrl, pdfName })}
            className="inline-flex items-center gap-1 rounded-md bg-[#0B1220] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E293B]"
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </button>
        </div>
      </div>

      <iframe
        title={title}
        src={previewSrc}
        className="w-full h-[460px] rounded-lg border border-[#E2E6EC] bg-white"
      />
    </div>
  );
}
