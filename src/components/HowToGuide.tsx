import {
  ArrowRight,
  BadgeCheck,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  MailCheck,
  Pause,
  Play,
  ShieldCheck,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageView } from '../data/siteData';

type GuideTabId = 'account' | 'admission' | 'exam';

interface GuideStep {
  titleBn: string;
  titleEn: string;
  descBn: string;
  badgeText: string;
  codeHint?: string;
  icon: typeof UserPlus;
  previewPoints: string[];
}

interface GuideTab {
  id: GuideTabId;
  labelBn: string;
  labelEn: string;
  summaryBn: string;
  ctaLabelBn: string;
  ctaLabelEn: string;
  steps: GuideStep[];
}

const GUIDE_TABS: GuideTab[] = [
  {
    id: 'account',
    labelBn: 'অ্যাকাউন্ট খুলুন',
    labelEn: 'Create Account',
    summaryBn:
      'রেজিস্ট্রেশন নম্বর সংগ্রহ করে কয়েক মিনিটেই আপনার ইমেইল-ভেরিফাইড স্টুডেন্ট পোর্টাল চালু করুন।',
    ctaLabelBn: 'এখনই শুরু করুন',
    ctaLabelEn: 'Open Portal',
    steps: [
      {
        titleBn: 'প্রথমে অনলাইন রেজিস্ট্রেশন করুন',
        titleEn: 'Complete Registration',
        descBn:
          'হোমপেজের "Register Now" বাটনে ক্লিক করে নাম, মোবাইল নম্বর, প্রতিষ্ঠান ও পছন্দের Program সিলেক্ট করে সাবমিট করুন (Subject সিলেক্ট করতে হবে না)।',
        badgeText: 'ধাপ ১',
        codeHint: 'Register Now → Program',
        icon: UserPlus,
        previewPoints: ['নাম ও মোবাইল নম্বর', 'Program: SSC / HSC / Undergraduate', 'সাবমিট করলেই তাৎক্ষণিক ID'],
      },
      {
        titleBn: 'আপনার ৭ সংখ্যার রেজি. নম্বর সংরক্ষণ করুন',
        titleEn: 'Save Your Registration No',
        descBn:
          'সাবমিট সফল হলেই ২০ দিয়ে শুরু ৭ সংখ্যার একটি ইউনিক রেজিস্ট্রেশন নম্বর পাবেন। এটি আপনার অ্যাকাউন্ট ও অ্যাডমিশন—দুটোতেই লাগবে।',
        badgeText: 'ধাপ ২',
        codeHint: 'REG-2034567',
        icon: ShieldCheck,
        previewPoints: ['৭ সংখ্যার ইউনিক ফরম্যাট (20xxxxx)', 'একটি নম্বর দিয়ে একটিই অ্যাকাউন্ট', 'ভবিষ্যতের জন্য কপি করে রাখুন'],
      },
      {
        titleBn: 'Profile আইকন থেকে Sign Up করুন',
        titleEn: 'Sign Up in User Panel',
        descBn:
          'উপরের মেনুতে "Register Now" এর পাশে থাকা Profile আইকনে ক্লিক করে /portal পেজে যান। আপনার Reg No, ইমেইল ও পাসওয়ার্ড দিয়ে Sign Up করুন।',
        badgeText: 'ধাপ ৩',
        codeHint: '/portal → Sign Up',
        icon: UserRound,
        previewPoints: ['Reg No স্বয়ংক্রিয়ভাবে যাচাই হবে', 'বৈধ ইমেইল ও শক্তিশালী পাসওয়ার্ড দিন', 'একবারে একটি ডিভাইসে নিরাপদ লগইন'],
      },
      {
        titleBn: 'ইমেইল ভেরিফাই করে ড্যাশবোর্ডে প্রবেশ করুন',
        titleEn: 'Verify Email & Enter',
        descBn:
          'আপনার ইমেইলের ইনবক্স বা স্প্যাম ফোল্ডারে যাওয়া লিংকে ক্লিক করুন। তারপর "I\'ve Verified — Refresh" বাটনে চাপলেই পোর্টাল খুলে যাবে।',
        badgeText: 'ধাপ ৪',
        codeHint: "I've Verified — Refresh",
        icon: MailCheck,
        previewPoints: ['ইমেইল লিংক না পেলে Resend চাপুন', 'ভেরিফাই শেষেই ড্যাশবোর্ড আনলক', 'নোটস, পেমেন্ট ও রেজাল্ট এক জায়গায়'],
      },
    ],
  },
  {
    id: 'admission',
    labelBn: 'অ্যাডমিশন নিন',
    labelEn: 'Get Admission',
    summaryBn:
      'রেজিস্ট্রেশন নম্বর দিয়ে অনলাইনে ভর্তির আবেদন করুন এবং অনুমোদনের পর অফিসিয়াল রোল ও ফর্ম প্রিন্ট নিন।',
    ctaLabelBn: 'Courses পেজে যান',
    ctaLabelEn: 'Go to Courses',
    steps: [
      {
        titleBn: 'Courses পেজ থেকে Admission ফর্ম খুলুন',
        titleEn: 'Open Admission Form',
        descBn:
          'উপরের মেনু থেকে "Courses" পেজে গিয়ে Admission বাটনে ক্লিক করুন এবং ধাপভিত্তিক ভর্তি ফর্মটি চালু করুন।',
        badgeText: 'ধাপ ১',
        codeHint: 'Courses → Admission',
        icon: GraduationCap,
        previewPoints: ['সকল প্রোগ্রামের ভর্তি একই ফর্মে', 'মোবাইল ও কম্পিউটারে সহজ ইন্টারফেস', 'কয়েক মিনিটেই আবেদন সম্পন্ন'],
      },
      {
        titleBn: 'রেজি. নম্বর দিয়ে তথ্য যাচাই করুন',
        titleEn: 'Verify Reg No & Program',
        descBn:
          'আপনার ৭ সংখ্যার রেজিস্ট্রেশন নম্বর লিখে যাচাই করুন। এরপর আপনার Program নির্বাচন ও ব্যক্তিগত/শিক্ষাগত তথ্য সঠিকভাবে পূরণ করুন।',
        badgeText: 'ধাপ ২',
        codeHint: 'REG-2034567',
        icon: ShieldCheck,
        previewPoints: ['পূর্বের রেজি. তথ্য স্বয়ংক্রিয়ভাবে ম্যাচ হবে', 'আলাদা Subject সিলেক্ট করতে হবে না', 'সঠিক অভিভাবক ও যোগাযোগ নম্বর দিন'],
      },
      {
        titleBn: 'পাসপোর্ট ছবি আপলোড করে সাবমিট করুন',
        titleEn: 'Upload Photo & Submit',
        descBn:
          'আপনার একটি পরিষ্কার ছবি আপলোড করুন (সিস্টেম নিজেই সাইজ অপ্টিমাইজ করে নেবে) এবং আবেদনটি নিশ্চিত করে জমা দিন।',
        badgeText: 'ধাপ ৩',
        codeHint: 'Auto-Compressed Photo',
        icon: Camera,
        previewPoints: ['ছবি স্বয়ংক্রিয়ভাবে <=60KB হবে', 'সাবমিটের পর স্ট্যাটাস Pending থাকবে', 'অ্যাডমিন প্যানেলে সরাসরি জমা হয়'],
      },
      {
        titleBn: 'অফিসিয়াল রোল ও স্বাক্ষরযুক্ত ফর্ম পান',
        titleEn: 'Receive Official Roll',
        descBn:
          'অ্যাডমিন আবেদন অনুমোদন করলে ৫ সংখ্যার একটি ইউনিক রোল পাবেন (০০ দিয়ে শুরু নয়) এবং ইনস্ট্রাক্টরের স্বাক্ষরসহ অ্যাডমিশন ফর্ম প্রিন্ট করতে পারবেন।',
        badgeText: 'ধাপ ৪',
        codeHint: 'SSP-63245',
        icon: BadgeCheck,
        previewPoints: ['৫ সংখ্যার রোল (যেমন: SSP-63245)', 'পেইড এক্সাম ও সার্টিফিকেটে প্রয়োজনীয়', 'অফিসিয়াল স্বাক্ষরযুক্ত প্রিন্ট কপি'],
      },
    ],
  },
  {
    id: 'exam',
    labelBn: 'পরীক্ষায় অংশ নিন',
    labelEn: 'Join Exams',
    summaryBn:
      'ফ্রি ও পেইড MCQ/CQ মডেল টেস্টে অংশগ্রহণ করুন, সাথে সাথে স্কোর দেখুন এবং CQ খাতার ছবি আপলোড করুন।',
    ctaLabelBn: 'Exam Hub খুলুন',
    ctaLabelEn: 'Open Exam Hub',
    steps: [
      {
        titleBn: 'Exam Hub পেজে প্রবেশ করুন',
        titleEn: 'Visit Exam Hub',
        descBn:
          'মেনুর "More → Exam Hub" অপশনে যান। ফ্রি পরীক্ষার জন্য রেজি. নম্বর দিয়েই শুরু করা যাবে; পেইড পরীক্ষার জন্য লগইন ও অ্যাডমিশন রোল লাগবে।',
        badgeText: 'ধাপ ১',
        codeHint: 'More → Exam Hub',
        icon: ClipboardCheck,
        previewPoints: ['Free ও Paid পরীক্ষা আলাদাভাবে সাজানো', 'বিষয় ও ক্লাস অনুযায়ী সহজ তালিকা', 'সময় ও পূর্ণমান আগেই দেখা যায়'],
      },
      {
        titleBn: 'পছন্দের MCQ বা CQ পরীক্ষা বেছে নিন',
        titleEn: 'Select MCQ or CQ Test',
        descBn:
          'চলমান পরীক্ষাগুলোর মধ্যে থেকে আপনার কোর্সের MCQ অথবা CQ পরীক্ষাটি সিলেক্ট করে Start বাটনে ক্লিক করুন।',
        badgeText: 'ধাপ ২',
        codeHint: 'MCQ / CQ Model Test',
        icon: FileCheck2,
        previewPoints: ['পেইড কোর্সের জন্য পেমেন্ট অ্যাপ্রুভাল যাচাই', 'লাইভ কাউন্টডাউন টাইমার চালু হবে', 'সময় শেষ হলে নিরাপদ সাবমিশন'],
      },
      {
        titleBn: 'MCQ উত্তর দিন অথবা CQ ছবি আপলোড করুন',
        titleEn: 'Submit Answers & Photos',
        descBn:
          'MCQ-এ সঠিক অপশন বেছে নিন। CQ-এর ক্ষেত্রে প্রতিটি প্রশ্নের উত্তর আলাদা এক পৃষ্ঠায় লিখে ওই প্রশ্নের নিচেই একটি করে পরিষ্কার ছবি আপলোড করুন।',
        badgeText: 'ধাপ ৩',
        codeHint: 'প্রতি প্রশ্নের বিপরীতে ১টি ছবি',
        icon: Camera,
        previewPoints: ['MCQ সঠিক উত্তর সাথে সাথেই মূল্যায়ন হয়', 'প্রতিটি CQ প্রশ্নে আলাদা আপলোড বক্স', 'সাবমিটের আগে ছবির প্রিভিউ দেখা যায়'],
      },
      {
        titleBn: 'সাবমিট ও User Panel-এ রেজাল্ট দেখুন',
        titleEn: 'Track Your Results',
        descBn:
          'MCQ পরীক্ষার ফলাফল সাবমিট করলেই তাৎক্ষণিক দেখা যায়। CQ খাতা অ্যাডমিন মূল্যায়ন করার পর আপনার মার্কস ও ফিডব্যাক User Panel-এ যুক্ত হবে।',
        badgeText: 'ধাপ ৪',
        codeHint: '/portal → Exam Results',
        icon: CheckCircle2,
        previewPoints: ['তাৎক্ষণিক MCQ সঠিক-ভুল বিশ্লেষণ', 'বিষয়ভিত্তিক ও কোর্সভিত্তিক ফলাফল', 'শিক্ষকের মন্তব্যসহ CQ মূল্যায়ন'],
      },
    ],
  },
];

interface HowToGuideProps {
  onNavigate: (page: PageView) => void;
  onOpenRegister: () => void;
  compact?: boolean;
}

export function HowToGuide({
  onNavigate,
  onOpenRegister,
  compact = false,
}: HowToGuideProps) {
  const [activeTabId, setActiveTabId] = useState<GuideTabId>('account');
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [tickKey, setTickKey] = useState(0);

  const currentTab = GUIDE_TABS.find((t) => t.id === activeTabId) || GUIDE_TABS[0];
  const currentStep = currentTab.steps[activeStepIdx] || currentTab.steps[0];
  const ActiveIcon = currentStep.icon;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % currentTab.steps.length);
      setTickKey((k) => k + 1);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPlaying, currentTab.steps.length, activeTabId]);

  const handleSelectTab = (tabId: GuideTabId) => {
    setActiveTabId(tabId);
    setActiveStepIdx(0);
    setTickKey((k) => k + 1);
  };

  const handleSelectStep = (idx: number) => {
    setActiveStepIdx(idx);
    setTickKey((k) => k + 1);
  };

  const handlePrev = () => {
    setActiveStepIdx((prev) => (prev - 1 + currentTab.steps.length) % currentTab.steps.length);
    setTickKey((k) => k + 1);
  };

  const handleNext = () => {
    setActiveStepIdx((prev) => (prev + 1) % currentTab.steps.length);
    setTickKey((k) => k + 1);
  };

  const handlePrimaryAction = () => {
    if (activeTabId === 'account') {
      onNavigate('portal');
    } else if (activeTabId === 'admission') {
      onNavigate('courses');
    } else {
      onNavigate('exams');
    }
  };

  if (compact) {
    return (
      <div
        id="how-to-guide"
        className="h-full flex flex-col justify-between rounded-xl border border-[#0B1220] bg-[#0B1220] physics-grid-dark p-5 sm:p-6 text-white shadow-lg"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <p className="text-[11px] font-medium tracking-wide text-[#D99A26]">
              Quick Start Guide
            </p>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
                {currentTab.labelBn}
              </h2>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous step"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying((p) => !p);
                    setTickKey((k) => k + 1);
                  }}
                  aria-label={isPlaying ? 'Pause walkthrough' : 'Play walkthrough'}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[#D99A26]/40 bg-[#D99A26]/15 text-[#D99A26] hover:bg-[#D99A26]/25 transition-colors cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="h-3 w-3" />
                  ) : (
                    <Play className="h-3 w-3 ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next step"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* 3 Compact Tabs */}
          <div
            role="tablist"
            aria-label="Student guide sections"
            className="grid grid-cols-3 gap-1.5 rounded-lg border border-white/10 bg-white/5 p-1"
          >
            {GUIDE_TABS.map((tab) => {
              const isSelected = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`rounded-md px-2 py-1.5 text-center transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#D99A26] text-[#0B1220]'
                      : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="block font-bn text-[11px] font-semibold leading-tight truncate">
                    {tab.labelBn}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Animated Step Spotlight */}
          <div
            key={`compact-spotlight-${activeTabId}-${activeStepIdx}`}
            className="space-y-3.5 animate-guide-enter pt-1"
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-mono-num font-semibold text-[#D99A26]">
                STEP 0{activeStepIdx + 1} / 0{currentTab.steps.length}
              </span>
              <span className="font-bn text-[#94A3B8]">{currentStep.badgeText}</span>
            </div>

            <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                key={`compact-progress-${activeTabId}-${activeStepIdx}-${tickKey}-${isPlaying ? 'play' : 'pause'}`}
                className={`h-full w-full bg-[#D99A26] ${
                  isPlaying ? 'animate-guide-progress' : 'scale-x-100 opacity-50'
                }`}
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D99A26]/15 border border-[#D99A26]/40 text-[#D99A26]">
                <ActiveIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
                  {currentStep.titleEn}
                </p>
                <h3 className="font-bn text-base font-semibold text-white leading-snug">
                  {currentStep.titleBn}
                </h3>
              </div>
            </div>

            {currentStep.codeHint && (
              <div className="rounded-lg border border-[#D99A26]/30 bg-white/5 px-3 py-2 flex items-center justify-between gap-2">
                <span className="font-bn text-[11px] text-[#CBD5E1]">নির্দেশনা</span>
                <span className="font-mono-num text-xs font-semibold text-[#F6C86E] truncate">
                  {currentStep.codeHint}
                </span>
              </div>
            )}

            <p className="font-bn text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
              {currentStep.descBn}
            </p>

            <ul className="space-y-1.5">
              {currentStep.previewPoints.map((point) => (
                <li
                  key={point}
                  className="flex items-center gap-2 font-bn text-xs text-white/90"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#D99A26]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-white/10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#D99A26] px-3.5 py-2 text-xs font-semibold text-[#0B1220] hover:bg-[#E5AA38] transition-colors cursor-pointer"
            >
              <span className="font-bn">{currentTab.ctaLabelBn}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            {activeTabId === 'account' && (
              <button
                type="button"
                onClick={onOpenRegister}
                className="inline-flex items-center gap-1 rounded-md border border-white/20 px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                Register Now
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {currentTab.steps.map((s, idx) => (
              <button
                key={s.titleEn}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => handleSelectStep(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeStepIdx
                    ? 'w-7 bg-[#D99A26]'
                    : 'w-2 bg-white/25 hover:bg-white/45'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section
      id="how-to-guide"
      className="border-t border-[#E2E6EC] bg-white py-10 lg:py-12"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between mb-6">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-wide text-[#A66E12]">
              Simple 4-Step Walkthrough
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B1220]">
              Quick Start Guide
            </h2>
            <p className="font-bn text-xs sm:text-sm text-[#475569] max-w-xl">
              অ্যাকাউন্ট খোলা, অ্যাডমিশন নেওয়া ও পরীক্ষায় অংশ নেওয়ার সহজ নিয়ম নিচের ট্যাবগুলোতে ক্লিক করে দেখুন।
            </p>
          </div>

          {/* 3 Interactive Tabs */}
          <div
            role="tablist"
            aria-label="Student guide sections"
            className="inline-flex flex-wrap gap-2 rounded-xl border border-[#E2E6EC] bg-[#F8F9FB] p-1.5"
          >
            {GUIDE_TABS.map((tab) => {
              const isSelected = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`rounded-lg px-4 py-2 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#0B1220] text-white shadow-sm'
                      : 'text-[#334155] hover:bg-white hover:text-[#0B1220]'
                  }`}
                >
                  <span className="block font-bn text-xs sm:text-sm font-semibold leading-tight">
                    {tab.labelBn}
                  </span>
                  <span
                    className={`block text-[10px] leading-tight mt-0.5 ${
                      isSelected ? 'text-[#D99A26]' : 'text-[#64748B]'
                    }`}
                  >
                    {tab.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main animated walkthrough grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          {/* Left: Interactive Step Cards */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {currentTab.steps.map((step, idx) => {
              const isActive = idx === activeStepIdx;
              const isCompleted = idx < activeStepIdx;
              const StepIcon = step.icon;
              return (
                <button
                  key={`${currentTab.id}-${step.titleEn}`}
                  type="button"
                  onClick={() => handleSelectStep(idx)}
                  className={`group relative overflow-hidden rounded-xl border p-4 sm:p-5 text-left transition-all cursor-pointer ${
                    isActive
                      ? 'border-[#0B1220] bg-[#F8F9FB] shadow-[0_8px_24px_-16px_rgba(11,18,32,0.35)]'
                      : 'border-[#E2E6EC] bg-white hover:border-[#CBD5E1] hover:bg-[#F8F9FB]/60'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        isActive
                          ? 'border-[#D99A26] bg-[#0B1220] text-[#D99A26]'
                          : isCompleted
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-[#E2E6EC] bg-[#F8F9FB] text-[#475569] group-hover:text-[#0B1220]'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <StepIcon className="h-5 w-5" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-bn text-[11px] font-semibold ${
                            isActive ? 'text-[#A66E12]' : 'text-[#64748B]'
                          }`}
                        >
                          {step.badgeText}
                        </span>
                        <span className="text-[#CBD5E1]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[11px] font-medium text-[#64748B]">
                          {step.titleEn}
                        </span>
                      </div>

                      <h3 className="font-bn text-[15px] sm:text-base font-semibold text-[#0B1220]">
                        {step.titleBn}
                      </h3>

                      {isActive && (
                        <p className="font-bn text-xs sm:text-sm leading-relaxed text-[#475569] animate-guide-enter">
                          {step.descBn}
                        </p>
                      )}
                    </div>

                    <span
                      className={`font-mono-num text-xs font-semibold shrink-0 transition-colors ${
                        isActive ? 'text-[#0B1220]' : 'text-[#94A3B8]'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                  </div>

                  {/* Animated auto-advance bar inside active step */}
                  {isActive && (
                    <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-[#E2E6EC]">
                      <div
                        key={`progress-${activeTabId}-${activeStepIdx}-${tickKey}-${isPlaying ? 'play' : 'pause'}`}
                        className={`h-full w-full bg-[#D99A26] ${
                          isPlaying ? 'animate-guide-progress' : 'scale-x-100 opacity-50'
                        }`}
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Observatory Animated Focus Preview Card */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-[#0B1220] bg-[#0B1220] physics-grid-dark p-6 sm:p-7 text-white">
            <div className="space-y-5">
              {/* Top Controls */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-xs font-semibold text-[#D99A26]">
                    STEP 0{activeStepIdx + 1} / 0{currentTab.steps.length}
                  </span>
                  <span className="text-white/25" aria-hidden="true">
                    |
                  </span>
                  <span className="font-bn text-xs text-[#CBD5E1]">
                    {currentTab.labelBn}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous step"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying((p) => !p);
                      setTickKey((k) => k + 1);
                    }}
                    aria-label={isPlaying ? 'Pause walkthrough' : 'Play walkthrough'}
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-[#D99A26]/40 bg-[#D99A26]/15 text-[#D99A26] hover:bg-[#D99A26]/25 transition-colors cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5 ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next step"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Animated Step Spotlight */}
              <div
                key={`spotlight-${activeTabId}-${activeStepIdx}`}
                className="space-y-4 animate-guide-enter"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#D99A26]/15 border border-[#D99A26]/40 text-[#D99A26]">
                    <ActiveIcon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                      {currentStep.titleEn}
                    </p>
                    <h3 className="font-bn text-lg sm:text-xl font-semibold text-white leading-snug">
                      {currentStep.titleBn}
                    </h3>
                  </div>
                </div>

                {currentStep.codeHint && (
                  <div className="rounded-lg border border-[#D99A26]/30 bg-white/5 px-4 py-2.5 flex items-center justify-between gap-3">
                    <span className="font-bn text-[11px] text-[#CBD5E1]">
                      দ্রুত নির্দেশনা / উদাহরণ
                    </span>
                    <span className="font-mono-num text-xs sm:text-sm font-semibold text-[#F6C86E]">
                      {currentStep.codeHint}
                    </span>
                  </div>
                )}

                <p className="font-bn text-sm leading-relaxed text-[#CBD5E1]">
                  {currentStep.descBn}
                </p>

                <ul className="space-y-2 pt-1">
                  {currentStep.previewPoints.map((point) => (
                    <li
                      key={point}
                      className="flex items-center gap-2.5 font-bn text-xs sm:text-sm text-white/90"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D99A26]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Bottom Step Dots + Direct Action Buttons */}
            <div className="mt-7 pt-5 border-t border-white/10 space-y-4">
              <p className="font-bn text-xs text-[#94A3B8]">
                {currentTab.summaryBn}
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className="inline-flex items-center gap-2 rounded-md bg-[#D99A26] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0B1220] hover:bg-[#E5AA38] transition-colors cursor-pointer"
                >
                  <span className="font-bn">{currentTab.ctaLabelBn}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                {activeTabId === 'account' && (
                  <button
                    type="button"
                    onClick={onOpenRegister}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-4 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Register Now
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                {currentTab.steps.map((s, idx) => (
                  <button
                    key={s.titleEn}
                    type="button"
                    aria-label={`Go to step ${idx + 1}`}
                    onClick={() => handleSelectStep(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === activeStepIdx
                        ? 'w-7 bg-[#D99A26]'
                        : 'w-2 bg-white/25 hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
