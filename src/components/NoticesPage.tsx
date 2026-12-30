import { ArrowLeft, ArrowUpRight, Bell, FileText, Pin } from 'lucide-react';
import { useState } from 'react';
import { NoticeItem, SITE_INFO } from '../data/siteData';
import { sortNoticesPinnedFirst } from '../lib/contentStore';

const NOTICE_CATEGORIES = [
  'All',
  'Announcement',
  'Batch',
  'Exam',
  'Resource',
] as const;

type NoticeCategoryFilter = (typeof NOTICE_CATEGORIES)[number];

interface NoticesPageProps {
  notices: NoticeItem[];
  onSelectNotice: (notice: NoticeItem) => void;
  onBackHome: () => void;
}

export function NoticesPage({
  notices,
  onSelectNotice,
  onBackHome,
}: NoticesPageProps) {
  const [filter, setFilter] = useState<NoticeCategoryFilter>('All');

  const visible = sortNoticesPinnedFirst(
    filter === 'All'
      ? notices
      : notices.filter((item) => item.category === filter)
  );

  return (
    <div className="pb-16">
      <section className="border-b border-[#E2E6EC] bg-white physics-grid">
        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0B1220] mb-5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </button>
          <p className="text-xs font-medium tracking-wide text-[#A66E12]">
            Notice Board Archive · {SITE_INFO.shortName}
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B1220]">
            All Notices &amp; Updates
          </h1>
          <p className="mt-3 font-bn text-base leading-relaxed text-[#475569] max-w-2xl">
            Science Study Point.bd-এর সকল পরিচিতিমূলক ঘোষণা, ব্যাচ আপডেট এবং একাডেমিক নোটিশ এখানে সংরক্ষিত থাকবে।
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-8 space-y-6">
        <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[#E2E6EC]/60 p-1">
          {NOTICE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === cat
                  ? 'bg-white text-[#0B1220] shadow-xs'
                  : 'text-[#475569] hover:text-[#0B1220]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-10 text-center space-y-2">
            <Bell className="mx-auto h-6 w-6 text-[#94A3B8]" />
            <p className="font-bn text-sm text-[#475569]">
              এই ক্যাটাগরিতে এখনো কোনো নোটিশ প্রকাশিত হয়নি।
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E6EC] rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
            {visible.map((notice) => (
              <button
                key={notice.id}
                type="button"
                onClick={() => onSelectNotice(notice)}
                className="group flex w-full flex-col gap-3 p-6 text-left transition-colors hover:bg-[#F8F9FB] sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1.5 max-w-3xl">
                  <p className="text-xs text-[#64748B] flex flex-wrap items-center gap-x-2 gap-y-1">
                    {notice.pinned && (
                      <span className="inline-flex items-center gap-1 text-[#A66E12] font-semibold">
                        <Pin className="h-3 w-3 fill-[#D99A26]" />
                        Pinned
                      </span>
                    )}
                    <span>{notice.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{notice.date}</span>
                    {(notice.pdfData || notice.pdfUrl) && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#FDF6E7] px-1.5 py-0.5 text-[10px] font-semibold text-[#A66E12] border border-[#D99A26]/30">
                        <FileText className="h-3 w-3" />
                        PDF
                      </span>
                    )}
                    {notice.isIntro && (
                      <span className="text-[#A66E12] font-medium">
                        · Introductory Notice
                      </span>
                    )}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors">
                    {notice.title}
                  </h2>
                  <p className="font-bn text-sm font-medium text-[#334155]">
                    {notice.bnTitle}
                  </p>
                  <p className="font-bn text-sm leading-relaxed text-[#475569] line-clamp-2">
                    {notice.contentBn}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0B1220] shrink-0 sm:mt-1 group-hover:text-[#A66E12]">
                  {notice.pdfData || notice.pdfUrl ? 'Open PDF' : 'Read Notice'}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
