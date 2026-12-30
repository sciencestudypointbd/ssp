import { ArrowUpRight, BookOpen, Lightbulb, Printer, X } from 'lucide-react';
import { useState } from 'react';
import {
  NoteCategory,
  NoteOrSuggestionItem,
  SITE_INFO,
} from '../data/siteData';

const NOTE_CATEGORIES: Array<'All' | NoteCategory> = [
  'All',
  'Physics',
  'Chemistry',
  'Mathematics',
  'ICT',
  'Undergraduate',
];

interface NotesPageProps {
  items: NoteOrSuggestionItem[];
}

export function NotesPage({ items }: NotesPageProps) {
  const [category, setCategory] = useState<'All' | NoteCategory>('All');
  const [selectedItem, setSelectedItem] =
    useState<NoteOrSuggestionItem | null>(null);

  const filtered =
    category === 'All'
      ? items
      : items.filter((item) => item.category === category);

  const notes = filtered.filter((item) => item.kind === 'note');
  const suggestions = filtered.filter((item) => item.kind === 'suggestion');

  return (
    <div className="pb-16">
      {/* Header */}
      <section className="border-b border-[#E2E6EC] bg-white physics-grid">
        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <p className="text-xs font-medium tracking-wide text-[#A66E12]">
            More · Study Archive · {SITE_INFO.shortName}
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B1220]">
            Notes &amp; Suggestion
          </h1>
          <p className="mt-3 font-bn text-base leading-relaxed text-[#475569] max-w-2xl">
            ক্যাটাগরি নির্বাচন করে অধ্যায়ভিত্তিক সংক্ষিপ্ত নোটস এবং বোর্ড/সেমিস্টার পরীক্ষার সাজেশন আলাদা সারিতে দেখুন।
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-8 space-y-12">
        {/* Category Filter */}
        <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[#E2E6EC]/60 p-1">
          {NOTE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-white text-[#0B1220] shadow-xs'
                  : 'text-[#475569] hover:text-[#0B1220]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Row 1: Notes */}
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-5 w-5 text-[#A66E12]" />
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220]">
                Notes <span className="font-bn text-lg font-normal text-[#64748B]">(নোটস)</span>
              </h2>
            </div>
            <span className="font-mono-num text-xs text-[#64748B]">
              {notes.length} items
            </span>
          </div>

          {notes.length === 0 ? (
            <p className="font-bn text-sm text-[#64748B] py-6">
              এই ক্যাটাগরিতে এখনো কোনো নোট যুক্ত করা হয়নি।
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {notes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="group rounded-xl border border-[#E2E6EC] bg-white p-6 text-left transition-all hover:border-[#0B1220]/30 hover:-translate-y-0.5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <p className="text-xs text-[#64748B]">
                      {item.category} <span aria-hidden="true">·</span>{' '}
                      {item.level}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <p className="font-bn text-xs font-medium text-[#A66E12]">
                      {item.bnTitle}
                    </p>
                    <p className="font-bn text-sm leading-relaxed text-[#475569]">
                      {item.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E2E6EC] pt-3.5 text-xs font-medium text-[#0B1220]">
                    <span className="font-mono-num text-[#64748B]">
                      {item.date}
                    </span>
                    <span className="inline-flex items-center gap-1 group-hover:text-[#A66E12]">
                      Read Note
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Row 2: Suggestions */}
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
            <div className="flex items-center gap-2.5">
              <Lightbulb className="h-5 w-5 text-[#A66E12]" />
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220]">
                Suggestions{' '}
                <span className="font-bn text-lg font-normal text-[#64748B]">
                  (সাজেশন)
                </span>
              </h2>
            </div>
            <span className="font-mono-num text-xs text-[#64748B]">
              {suggestions.length} items
            </span>
          </div>

          {suggestions.length === 0 ? (
            <p className="font-bn text-sm text-[#64748B] py-6">
              এই ক্যাটাগরিতে এখনো কোনো সাজেশন যুক্ত করা হয়নি।
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="group rounded-xl border border-[#E2E6EC] bg-white p-6 text-left transition-all hover:border-[#0B1220]/30 hover:-translate-y-0.5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <p className="text-xs text-[#64748B]">
                      {item.category} <span aria-hidden="true">·</span>{' '}
                      {item.level}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <p className="font-bn text-xs font-medium text-[#A66E12]">
                      {item.bnTitle}
                    </p>
                    <p className="font-bn text-sm leading-relaxed text-[#475569]">
                      {item.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E2E6EC] pt-3.5 text-xs font-medium text-[#0B1220]">
                    <span className="font-mono-num text-[#64748B]">
                      {item.date}
                    </span>
                    <span className="inline-flex items-center gap-1 group-hover:text-[#A66E12]">
                      View Suggestion
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Detail Reader Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedItem(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl bg-white shadow-2xl border border-[#E2E6EC] overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E6EC] px-6 py-5 shrink-0">
              <div>
                <p className="text-xs text-[#64748B]">
                  {selectedItem.kind === 'note' ? 'Note' : 'Suggestion'} ·{' '}
                  {selectedItem.category} · {selectedItem.level}
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#0B1220]">
                  {selectedItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-6 space-y-5">
              <div>
                <p className="font-bn text-sm font-medium text-[#A66E12]">
                  {selectedItem.bnTitle}
                </p>
                <p className="mt-1.5 font-bn text-sm leading-relaxed text-[#475569]">
                  {selectedItem.summary}
                </p>
              </div>

              <div className="divide-y divide-[#E2E6EC] rounded-lg border border-[#E2E6EC]">
                {selectedItem.points.map((pt, idx) => (
                  <div
                    key={pt}
                    className="flex items-start gap-3 p-4 font-bn text-sm leading-relaxed text-[#0F172A]"
                  >
                    <span className="font-mono-num text-xs font-semibold text-[#A66E12] mt-0.5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{pt}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-lg bg-[#FDF6E7] border border-[#D99A26]/30 p-4">
                <p className="text-xs font-semibold text-[#A66E12] mb-1">
                  Exam Tip (সহজ কৌশল)
                </p>
                <p className="font-bn text-sm leading-relaxed text-[#0B1220]">
                  {selectedItem.tipBn}
                </p>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-[#E2E6EC] pt-4 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-md border border-[#E2E6EC] px-4 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
                >
                  <Printer className="h-4 w-4" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="rounded-md bg-[#0B1220] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
