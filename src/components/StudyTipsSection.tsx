import { Compass, Flame, Layers, Target } from 'lucide-react';

const STUDY_TIPS = [
  {
    number: '01',
    icon: Compass,
    titleBn: 'মুখস্থ নয়, মূল ধারণা বুঝে পড়ো',
    descBn:
      'সূত্র কীভাবে এসেছে এবং কোথায় প্রয়োগ হয়—একবার নিজের ভাষায় বুঝে নিলে পরীক্ষার হলে যেকোনো নতুন অঙ্ক সমাধান করা সহজ হয়ে যায়।',
  },
  {
    number: '02',
    icon: Target,
    titleBn: 'প্রতিদিন অল্প হলেও নিয়মিত অনুশীলন',
    descBn:
      'একদিনে ৫ ঘণ্টা পড়ার চেয়ে প্রতিদিন নিয়ম করে ১.৫ ঘণ্টা মনোযোগ দিয়ে পড়লে স্মৃতিতে স্থায়ীভাবে জমে থাকে।',
  },
  {
    number: '03',
    icon: Layers,
    titleBn: 'নিজের ভুলগুলো আলাদা খাতায় লিখো',
    descBn:
      'প্রতিটি মডেল টেস্ট বা ক্লাস টেস্টের পর যে প্রশ্নগুলো ভুল হয়েছে সেগুলো লিখে রাখো—পরীক্ষার আগে এই খাতাটিই তোমার সেরা অস্ত্র হবে।',
  },
  {
    number: '04',
    icon: Flame,
    titleBn: 'কঠিন অধ্যায়কে ছোট ছোট অংশে ভাগ করো',
    descBn:
      'ভেক্টর, গতি বা রসায়নের বড় অধ্যায় দেখে ভয় না পেয়ে প্রতিদিন একটি করে ছোট টপিক ও ৩-৪টি গাণিতিক সমস্যা শেষ করো।',
  },
];

export function StudyTipsSection() {
  return (
    <section
      id="study-inspiration"
      className="border-t border-[#E2E6EC] bg-[#F8F9FB] py-12 lg:py-14"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-wide text-[#A66E12]">
              Study Inspiration &amp; Daily Advice
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B1220]">
              পড়াশোনার অনুপ্রেরণামূলক উপদেশ
            </h2>
          </div>
          <p className="font-bn text-xs sm:text-sm text-[#64748B] max-w-md">
            বড় স্বপ্ন একদিনে পূরণ হয় না—প্রতিদিনের ছোট ছোট সঠিক অভ্যাসই তোমাকে এগিয়ে নিয়ে যাবে।
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STUDY_TIPS.map((tip) => {
            const Icon = tip.icon;
            return (
              <div
                key={tip.number}
                className="rounded-xl border border-[#E2E6EC] bg-white p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all hover:border-[#0B1220]/25 hover:-translate-y-0.5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D99A26]/35 bg-[#FDF6E7] text-[#A66E12]">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-[#94A3B8]">
                      {tip.number}
                    </span>
                  </div>
                  <h3 className="font-bn text-[15px] sm:text-base font-semibold text-[#0B1220] leading-snug">
                    {tip.titleBn}
                  </h3>
                  <p className="font-bn text-xs sm:text-[13px] leading-relaxed text-[#475569]">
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
