import { Compass, Flame, Layers, Sparkles, Target } from 'lucide-react';

const STUDY_TIPS = [
  {
    number: '01',
    icon: Compass,
    accent: 'gold' as const,
    titleBn: 'মুখস্থ নয়, মূল ধারণা বুঝে পড়ো',
    descBn:
      'সূত্র কীভাবে এসেছে এবং কোথায় প্রয়োগ হয়—একবার নিজের ভাষায় বুঝে নিলে পরীক্ষার হলে যেকোনো নতুন অঙ্ক সমাধান করা সহজ হয়ে যায়।',
  },
  {
    number: '02',
    icon: Target,
    accent: 'navy' as const,
    titleBn: 'প্রতিদিন অল্প হলেও নিয়মিত অনুশীলন',
    descBn:
      'একদিনে ৫ ঘণ্টা পড়ার চেয়ে প্রতিদিন নিয়ম করে ১.৫ ঘণ্টা মনোযোগ দিয়ে পড়লে তা স্মৃতিতে স্থায়ীভাবে জমে থাকে।',
  },
  {
    number: '03',
    icon: Layers,
    accent: 'gold' as const,
    titleBn: 'নিজের ভুলগুলো আলাদা খাতায় লিখো',
    descBn:
      'প্রতিটি মডেল টেস্ট বা ক্লাস টেস্টের পর যে প্রশ্নগুলো ভুল হয়েছে সেগুলো লিখে রাখো—পরীক্ষার আগে এই খাতাটিই তোমার সেরা অস্ত্র হবে।',
  },
  {
    number: '04',
    icon: Flame,
    accent: 'navy' as const,
    titleBn: 'কঠিন অধ্যায়কে ছোট ছোট অংশে ভাগ করো',
    descBn:
      'ভেক্টর, গতি বা রসায়নের বড় অধ্যায় দেখে ভয় না পেয়ে প্রতিদিন একটি করে ছোট টপিক ও ৩-৪টি গাণিতিক সমস্যা শেষ করো।',
  },
];

export function StudyTipsSection() {
  return (
    <section
      id="study-inspiration"
      className="relative overflow-hidden border-y border-[#E6DFD0] bg-[#FAF8F3] py-14 lg:py-16"
    >
      {/* Subtle warm radial glow aligned with Navy #0B192C + Gold #C59B27 */}
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 18%, rgba(197, 155, 39, 0.10), transparent 42%), radial-gradient(circle at 88% 82%, rgba(11, 25, 44, 0.06), transparent 44%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between mb-10">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C59B27]/35 bg-white/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8E6D15] shadow-xs">
              <Sparkles className="h-3 w-3 text-[#C59B27]" />
              Daily Mindset
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0B192C]">
              Study Inspiration &amp; Daily Advice
            </h2>
          </div>

          <blockquote className="max-w-md border-l-2 border-[#C59B27] bg-white/70 px-4 py-2.5 rounded-r-lg font-bn text-xs sm:text-sm leading-relaxed text-[#334155] shadow-xs">
            বড় স্বপ্ন একদিনে পূরণ হয় না—প্রতিদিনের ছোট ছোট সঠিক অভ্যাসই তোমাকে এগিয়ে নিয়ে যাবে।
          </blockquote>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STUDY_TIPS.map((tip) => {
            const Icon = tip.icon;
            const isGold = tip.accent === 'gold';
            return (
              <div
                key={tip.number}
                className="group relative overflow-hidden rounded-xl border border-[#E6DFD0] bg-white/95 p-6 flex flex-col justify-between gap-4 shadow-[0_6px_20px_-14px_rgba(11,25,44,0.22)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C59B27]/70 hover:shadow-[0_14px_32px_-16px_rgba(197,155,39,0.45)]"
              >
                {/* Thin top accent bar */}
                <span
                  className={`absolute inset-x-0 top-0 h-[3px] transition-all duration-300 ${
                    isGold
                      ? 'bg-gradient-to-r from-[#C59B27] via-[#E1BF5B] to-[#C59B27]'
                      : 'bg-gradient-to-r from-[#0B192C] via-[#1C3252] to-[#0B192C]'
                  }`}
                  aria-hidden="true"
                />

                <div className="space-y-3.5 pt-1">
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg border shadow-xs transition-colors ${
                        isGold
                          ? 'border-[#C59B27]/45 bg-[#FAF4E3] text-[#8E6D15] group-hover:bg-[#C59B27] group-hover:text-white'
                          : 'border-[#0B192C]/15 bg-[#0B192C] text-[#E8C868] group-hover:border-[#C59B27]/60'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <span className="font-mono-num text-xs font-semibold tracking-wider text-[#94A3B8] group-hover:text-[#C59B27] transition-colors">
                      {tip.number}
                    </span>
                  </div>
                  <h3 className="font-bn text-[15px] sm:text-base font-semibold text-[#0B192C] leading-snug">
                    {tip.titleBn}
                  </h3>
                  <p className="font-bn text-xs sm:text-[13.5px] leading-relaxed text-[#475569]">
                    {tip.descBn}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
