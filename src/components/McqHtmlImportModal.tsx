import {
  AlertCircle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, useMemo, useState } from 'react';
import { McqQuestion } from '../data/siteData';

const MAX_HTML_BYTES = 512 * 1024;
const MAX_IMPORTED_QUESTIONS = 200;

export const SAMPLE_MCQ_HTML = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <title>MCQ Question Template — SSP</title>
</head>
<body>
  <div class="mcq-item" data-answer="C" data-marks="1">
    <p class="question">বলের SI একক কোনটি?</p>
    <ul class="options">
      <li>জুল (J)</li>
      <li>ওয়াট (W)</li>
      <li>নিউটন (N)</li>
      <li>প্যাসকেল (Pa)</li>
    </ul>
    <p class="explanation">নিউটনের দ্বিতীয় সূত্র অনুযায়ী বলের SI একক নিউটন (N) = kg·m/s²।</p>
  </div>

  <div class="mcq-item" data-answer="2" data-marks="1">
    <p class="question">আলো শূন্য মাধ্যমে প্রতি সেকেন্ডে কত দূরত্ব অতিক্রম করে?</p>
    <ul class="options">
      <li>3 × 10⁶ m</li>
      <li>3 × 10⁸ m</li>
      <li>3 × 10⁷ m</li>
      <li>3 × 10⁵ m</li>
    </ul>
    <p class="explanation">শূন্য মাধ্যমে আলোর বেগ c ≈ 3 × 10⁸ m/s।</p>
  </div>
</body>
</html>`;

function cleanText(raw: string | null | undefined): string {
  return (raw || '').replace(/\s+/g, ' ').trim();
}

function stripOptionPrefix(raw: string): string {
  return cleanText(raw).replace(/^(?:[A-Da-d]|[1-4]|ক|খ|গ|ঘ|১|২|৩|৪)[.)।:\-]\s*/, '').trim();
}

function stripQuestionPrefix(raw: string): string {
  return cleanText(raw).replace(/^(?:Q\.?\s*\d+|\d+|[০-৯]+)[.)।:\-]\s*/i, '').trim();
}

function parseAnswerToken(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const token = cleanText(raw)
    .replace(/^(?:ans(?:wer)?|correct|উত্তর|সঠিক উত্তর)\s*[:\-–=.]?\s*/i, '')
    .trim();
  if (!token) return null;

  const upper = token.toUpperCase();
  if (upper === 'A' || upper.startsWith('A)') || upper.startsWith('A.')) return 0;
  if (upper === 'B' || upper.startsWith('B)') || upper.startsWith('B.')) return 1;
  if (upper === 'C' || upper.startsWith('C)') || upper.startsWith('C.')) return 2;
  if (upper === 'D' || upper.startsWith('D)') || upper.startsWith('D.')) return 3;

  if (token === 'ক' || token.startsWith('ক)') || token.startsWith('ক.')) return 0;
  if (token === 'খ' || token.startsWith('খ)') || token.startsWith('খ.')) return 1;
  if (token === 'গ' || token.startsWith('গ)') || token.startsWith('গ.')) return 2;
  if (token === 'ঘ' || token.startsWith('ঘ)') || token.startsWith('ঘ.')) return 3;

  const bnDigits: Record<string, string> = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4' };
  const normalized = token.replace(/[০-৪]/g, (d) => bnDigits[d] ?? d);
  const numMatch = normalized.match(/^([0-4])/);
  if (numMatch) {
    const n = Number(numMatch[1]);
    // Treat 1-4 as 1-indexed human option number, 0 as first option
    if (n >= 1 && n <= 4) return n - 1;
    if (n === 0) return 0;
  }
  return null;
}

function normalizeOptions(opts: string[]): [string, string, string, string] {
  const padded = [opts[0] || '', opts[1] || '', opts[2] || '', opts[3] || ''];
  return [
    padded[0].slice(0, 500),
    padded[1].slice(0, 500),
    padded[2].slice(0, 500),
    padded[3].slice(0, 500),
  ];
}

function makeQuestion(
  idx: number,
  question: string,
  options: string[],
  correctIndex: number,
  marks: number,
  explanation: string
): McqQuestion {
  const safeCorrect =
    Number.isFinite(correctIndex) && correctIndex >= 0 && correctIndex <= 3
      ? Math.floor(correctIndex)
      : 0;
  const safeMarks = Number.isFinite(marks) && marks > 0 ? Math.min(100, marks) : 1;
  return {
    id: `q-imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    question: cleanText(question).slice(0, 1200),
    options: normalizeOptions(options),
    correctIndex: safeCorrect,
    marks: safeMarks,
    explanation: cleanText(explanation).slice(0, 1200),
  };
}

function parseJsonScriptTags(doc: Document): McqQuestion[] {
  const results: McqQuestion[] = [];
  const scripts = doc.querySelectorAll('script[type="application/json"]');
  scripts.forEach((script) => {
    try {
      const parsed = JSON.parse(script.textContent || '');
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.questions)
        ? parsed.questions
        : [];
      list.forEach((item: Record<string, unknown>) => {
        if (!item || typeof item !== 'object') return;
        const qText = String(item.question || item.q || item.prompt || '').trim();
        const rawOpts = Array.isArray(item.options) ? item.options.map((o) => String(o || '')) : [];
        if (!qText || rawOpts.filter((o) => o.trim()).length < 2) return;
        const ans =
          typeof item.correctIndex === 'number'
            ? item.correctIndex
            : parseAnswerToken(String(item.answer ?? item.correct ?? '')) ?? 0;
        const marks = Number(item.marks ?? 1);
        const exp = String(item.explanation ?? item.exp ?? '');
        results.push(makeQuestion(results.length, qText, rawOpts, ans, marks, exp));
      });
    } catch {
      // Ignore invalid JSON script blocks
    }
  });
  return results.slice(0, MAX_IMPORTED_QUESTIONS);
}

function parseStructuredBlocks(doc: Document): McqQuestion[] {
  const selectors = [
    '.mcq-item',
    '.mcq',
    '.question-item',
    '.question-block',
    '.question-card',
    '.quiz-item',
    '[data-mcq]',
    '[data-question-item]',
  ];
  let blocks: Element[] = [];
  for (const sel of selectors) {
    const found = Array.from(doc.querySelectorAll(sel));
    if (found.length > 0) {
      blocks = found;
      break;
    }
  }
  if (blocks.length === 0) return [];

  const results: McqQuestion[] = [];
  blocks.forEach((block) => {
    const qEl =
      block.querySelector('.question, .q-text, .mcq-question, [data-question], h3, h4, h2') ||
      block.querySelector('p');
    const questionText = stripQuestionPrefix(qEl?.textContent || '');

    let optEls: Element[] = Array.from(block.querySelectorAll('li'));
    if (optEls.length < 2) {
      optEls = Array.from(block.querySelectorAll('.option, .mcq-option, [data-option]'));
    }
    if (optEls.length < 2) {
      optEls = Array.from(block.querySelectorAll('label'));
    }

    const options: string[] = [];
    let correctIdx: number | null = parseAnswerToken(
      block.getAttribute('data-answer') ||
        block.getAttribute('data-correct') ||
        block.getAttribute('data-correct-index')
    );
    // Support explicit 0-based numeric data-correct-index
    const zeroBasedAttr = block.getAttribute('data-correct-index');
    if (zeroBasedAttr !== null && /^[0-3]$/.test(zeroBasedAttr.trim())) {
      correctIdx = Number(zeroBasedAttr.trim());
    }

    optEls.slice(0, 4).forEach((el, oi) => {
      const txt = stripOptionPrefix(el.textContent || '');
      options.push(txt);
      if (correctIdx === null) {
        const isMarkedCorrect =
          el.classList.contains('correct') ||
          el.classList.contains('is-correct') ||
          el.classList.contains('right') ||
          el.getAttribute('data-correct') === 'true' ||
          el.hasAttribute('data-correct') ||
          Boolean(el.querySelector('input[type="radio"][checked], input[type="checkbox"][checked], mark'));
        if (isMarkedCorrect) {
          correctIdx = oi;
        }
      }
    });

    if (correctIdx === null) {
      const ansEl = block.querySelector('.answer, .ans, .correct-answer, [data-answer-text]');
      correctIdx = parseAnswerToken(ansEl?.textContent);
    }

    const expEl = block.querySelector('.explanation, .exp, .note, .solution, [data-explanation]');
    const explanation = cleanText(expEl?.textContent || '').replace(
      /^(?:exp(?:lanation)?|ব্যাখ্যা|সমাধান)\s*[:\-–.]?\s*/i,
      ''
    );

    const marksAttr = Number(block.getAttribute('data-marks') || '1');
    if (questionText && options.filter((o) => o.trim()).length >= 2) {
      results.push(
        makeQuestion(
          results.length,
          questionText,
          options,
          correctIdx ?? 0,
          marksAttr,
          explanation
        )
      );
    }
  });

  return results.slice(0, MAX_IMPORTED_QUESTIONS);
}

function parsePlainTextFallback(doc: Document): McqQuestion[] {
  // Convert block tags to newlines safely on a cloned body
  const clone = doc.body.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  clone.querySelectorAll('p, div, li, h1, h2, h3, h4, tr').forEach((el) => {
    el.append('\n');
  });
  const lines = (clone.textContent || '')
    .split(/\r?\n/)
    .map((l) => cleanText(l))
    .filter(Boolean);

  const results: McqQuestion[] = [];
  let curQ = '';
  let curOpts: string[] = [];
  let curAns: number | null = null;
  let curExp = '';

  const flush = () => {
    if (curQ && curOpts.filter((o) => o.trim()).length >= 2) {
      results.push(
        makeQuestion(results.length, curQ, curOpts, curAns ?? 0, 1, curExp)
      );
    }
    curQ = '';
    curOpts = [];
    curAns = null;
    curExp = '';
  };

  const optRegex = /^(?:[A-Da-d]|ক|খ|গ|ঘ)[.)।:\-]\s+(.+)/;
  const ansRegex = /^(?:ans(?:wer)?|correct(?:\s+answer)?|উত্তর|সঠিক উত্তর)\s*[:\-–=.]?\s*(.+)/i;
  const expRegex = /^(?:exp(?:lanation)?|ব্যাখ্যা|সমাধান)\s*[:\-–.]?\s*(.+)/i;
  const qStartRegex = /^(?:Q\.?\s*\d+|\d+|[০-৯]+)[.)।:\-]\s+(.+)/i;

  for (const line of lines) {
    const expMatch = line.match(expRegex);
    if (expMatch && curQ) {
      curExp = cleanText(expMatch[1]);
      continue;
    }
    const ansMatch = line.match(ansRegex);
    if (ansMatch && curQ) {
      const parsed = parseAnswerToken(ansMatch[1]);
      if (parsed !== null) curAns = parsed;
      continue;
    }
    const optMatch = line.match(optRegex);
    if (optMatch && curQ) {
      curOpts.push(cleanText(optMatch[1]));
      continue;
    }
    const qMatch = line.match(qStartRegex);
    if (qMatch) {
      flush();
      curQ = cleanText(qMatch[1]);
      continue;
    }
    if (curQ && curOpts.length === 0) {
      curQ = `${curQ} ${line}`.trim();
    } else if (!curQ && results.length === 0 && line.length > 4) {
      curQ = line;
    }
  }
  flush();

  return results.slice(0, MAX_IMPORTED_QUESTIONS);
}

export function parseMcqFromHtml(rawHtml: string): McqQuestion[] {
  if (!rawHtml || !rawHtml.trim()) return [];
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');

  // First try structured JSON inside <script type="application/json">
  const fromJson = parseJsonScriptTags(doc);
  if (fromJson.length > 0) return fromJson;

  // Strip executable/style/embedded elements before reading text nodes
  doc
    .querySelectorAll('script, style, noscript, iframe, object, embed, svg, canvas')
    .forEach((node) => node.remove());

  const fromBlocks = parseStructuredBlocks(doc);
  if (fromBlocks.length > 0) return fromBlocks;

  return parsePlainTextFallback(doc);
}

interface McqHtmlImportModalProps {
  onImport: (questions: McqQuestion[], mode: 'replace' | 'append') => void;
  onClose: () => void;
}

export function McqHtmlImportModal({ onImport, onClose }: McqHtmlImportModalProps) {
  const [htmlCode, setHtmlCode] = useState('');
  const [mode, setMode] = useState<'append' | 'replace'>('append');
  const [fileError, setFileError] = useState('');
  const [copied, setCopied] = useState(false);

  const parsedQuestions = useMemo(() => parseMcqFromHtml(htmlCode), [htmlCode]);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setFileError('');
    if (!file) return;
    if (file.size > MAX_HTML_BYTES) {
      setFileError('HTML ফাইলের সাইজ সর্বোচ্চ 512 KB হতে পারবে।');
      return;
    }
    const nameLower = file.name.toLowerCase();
    if (
      !nameLower.endsWith('.html') &&
      !nameLower.endsWith('.htm') &&
      !nameLower.endsWith('.txt') &&
      file.type !== 'text/html' &&
      file.type !== 'text/plain'
    ) {
      setFileError('শুধুমাত্র .html, .htm বা .txt ফাইল আপলোড করুন।');
      return;
    }
    try {
      const text = await file.text();
      setHtmlCode(text);
    } catch {
      setFileError('ফাইলটি পড়া যায়নি।');
    }
  };

  const handleCopySample = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_MCQ_HTML);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setHtmlCode(SAMPLE_MCQ_HTML);
    }
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_MCQ_HTML], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ssp-mcq-template.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E2E6EC] bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E6EC] bg-[#0B1220] px-6 py-4 text-white">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#D99A26]">
              HTML Code Importer
            </p>
            <h3 className="font-display text-lg font-semibold flex items-center gap-2">
              <Code2 className="h-4.5 w-4.5 text-[#D99A26]" />
              Import MCQ Questions from HTML
            </h3>
            <p className="font-bn text-xs text-[#94A3B8]">
              .html ফাইল আপলোড করুন অথবা HTML কোড পেস্ট করুন — স্বয়ংক্রিয়ভাবে প্রশ্ন, অপশন, সঠিক উত্তর ও ব্যাখ্যা যোগ হবে।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close HTML importer"
            className="rounded-md p-1 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Upload & Sample Template Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E6EC] bg-[#FAF8F3] px-3.5 py-2.5">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0B1220] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]">
              <Upload className="h-3.5 w-3.5 text-[#D99A26]" />
              Upload .html File
              <input
                type="file"
                accept=".html,.htm,.txt,text/html,text/plain"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopySample}
                className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0B1220] hover:bg-[#F1F5F9]"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#A66E12]" />
                )}
                {copied ? 'Copied' : 'Copy Sample'}
              </button>
              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-1 rounded-md border border-[#C59B27]/50 bg-[#FDF6E7] px-2.5 py-1.5 text-[11px] font-semibold text-[#92600A] hover:bg-[#FBEAC6]"
              >
                <Download className="h-3.5 w-3.5" />
                Sample HTML
              </button>
            </div>
          </div>

          {fileError && (
            <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 font-bn text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {fileError}
            </div>
          )}

          {/* Paste HTML Textarea */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B1220]">
              HTML কোড পেস্ট করুন (নিরাপদভাবে শুধু টেক্সট পড়া হবে)
            </label>
            <textarea
              rows={7}
              value={htmlCode}
              onChange={(e) => {
                setHtmlCode(e.target.value);
                setFileError('');
              }}
              placeholder={`<div class="mcq-item" data-answer="C" data-marks="1">\n  <p class="question">প্রশ্ন লিখুন...</p>\n  <ul>\n    <li>অপশন ১</li>\n    <li>অপশন ২</li>\n    <li>অপশন ৩</li>\n    <li>অপশন ৪</li>\n  </ul>\n  <p class="explanation">ব্যাখ্যা...</p>\n</div>`}
              className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8F9FB] px-3 py-2 font-mono text-xs text-[#0B1220] focus:border-[#0B1220] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Preview Parsed Questions */}
          {htmlCode.trim() && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold flex items-center gap-1.5 text-[#0B1220]">
                  {parsedQuestions.length > 0 ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      শনাক্তকৃত প্রশ্ন: <span className="font-mono-num">{parsedQuestions.length}</span> টি
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                      কোনো MCQ শনাক্ত করা যায়নি — Sample HTML ফরম্যাট ব্যবহার করুন।
                    </>
                  )}
                </p>
                {parsedQuestions.length > 0 && (
                  <div className="inline-flex rounded-md border border-[#CBD5E1] bg-[#F8F9FB] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setMode('append')}
                      className={`rounded px-2.5 py-1 font-semibold ${
                        mode === 'append' ? 'bg-[#0B1220] text-white' : 'text-[#475569]'
                      }`}
                    >
                      আগেরগুলোর সাথে যোগ
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('replace')}
                      className={`rounded px-2.5 py-1 font-semibold ${
                        mode === 'replace' ? 'bg-[#0B1220] text-white' : 'text-[#475569]'
                      }`}
                    >
                      পুরো লিস্ট রিপ্লেস
                    </button>
                  </div>
                )}
              </div>

              {parsedQuestions.length > 0 && (
                <ul className="max-h-52 overflow-y-auto divide-y divide-[#E2E6EC] rounded-lg border border-[#E2E6EC] bg-[#F8F9FB]">
                  {parsedQuestions.map((q, idx) => (
                    <li key={q.id} className="p-3 text-xs space-y-1">
                      <p className="font-bn font-semibold text-[#0B1220]">
                        <span className="font-mono-num text-[#A66E12] mr-1.5">Q{idx + 1}.</span>
                        {q.question}
                        <span className="ml-2 font-mono-num text-[10px] text-[#64748B]">
                          ({q.marks} mark{q.marks > 1 ? 's' : ''})
                        </span>
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 font-bn text-[11px]">
                        {q.options.map((opt, oi) => (
                          <span
                            key={oi}
                            className={`rounded px-2 py-0.5 border ${
                              q.correctIndex === oi
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold'
                                : 'border-[#E2E6EC] bg-white text-[#475569]'
                            }`}
                          >
                            {String.fromCharCode(65 + oi)}. {opt || '—'}
                          </span>
                        ))}
                      </div>
                      {q.explanation && (
                        <p className="font-bn text-[11px] text-[#64748B]">
                          ব্যাখ্যা: {q.explanation}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Modal Footer Actions */}
          <div className="flex items-center justify-end gap-2 border-t border-[#E2E6EC] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#CBD5E1] px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F1F5F9]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={parsedQuestions.length === 0}
              onClick={() => {
                onImport(parsedQuestions, mode);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-45"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-[#D99A26]" />
              Import {parsedQuestions.length > 0 ? `(${parsedQuestions.length} MCQ)` : 'Questions'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
