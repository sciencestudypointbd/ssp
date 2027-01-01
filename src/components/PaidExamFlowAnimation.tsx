import {
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  KeyRound,
  Lock,
  LogIn,
  MousePointerClick,
  Pause,
  Play,
  ShieldCheck,
  Trophy,
  Unlock,
} from 'lucide-react';
import { useEffect, useState } from 'react';

interface FlowStep {
  num: string;
  shortLabel: string;
  titleBn: string;
  descBn: string;
  icon: typeof LogIn;
}

const PAID_EXAM_STEPS: FlowStep[] = [
  {
    num: '০১',
    shortLabel: 'লগইন',
    titleBn: 'পোর্টালে লগইন করুন',
    descBn: "Student's Profile-এ ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করে অ্যাকাউন্ট যাচাই নিশ্চিত করুন।",
    icon: LogIn,
  },
  {
    num: '০২',
    shortLabel: 'বিষয়',
    titleBn: 'শ্রেণি ও বিষয় নির্বাচন করুন',
    descBn: 'SSC বা HSC থেকে পছন্দের বিষয় বেছে নিয়ে Buy বাটনে ক্লিক করুন।',
    icon: BookOpen,
  },
  {
    num: '০৩',
    shortLabel: 'পেমেন্ট',
    titleBn: 'পেমেন্ট তথ্য জমা দিন',
    descBn: 'bKash/Nagad-এ ফি পাঠিয়ে প্রেরক নম্বর ও Transaction ID সাবমিট করুন।',
    icon: CreditCard,
  },
  {
    num: '০৪',
    shortLabel: 'অনুমোদন',
    titleBn: 'অ্যাডমিন অনুমোদন ও আনলক',
    descBn: 'পেমেন্ট যাচাই সম্পন্ন হলেই ওই বিষয়ের সব পরীক্ষা স্বয়ংক্রিয়ভাবে আনলক হবে।',
    icon: ShieldCheck,
  },
  {
    num: '০৫',
    shortLabel: 'রোল',
    titleBn: 'রেজি. ও অ্যাডমিশন রোল দিন',
    descBn: 'Registration No ও Admission Roll দিয়ে যাচাই করে Start Exam চাপুন।',
    icon: KeyRound,
  },
  {
    num: '০৬',
    shortLabel: 'ফলাফল',
    titleBn: 'পরীক্ষা দিন ও ফলাফল দেখুন',
    descBn: 'নির্ধারিত সময়ের মধ্যে MCQ/CQ উত্তর জমা দিলেই ফলাফল সংরক্ষিত হবে।',
    icon: Trophy,
  },
];

const STEP_DURATION_MS = 3800;

export function PaidExamFlowAnimation() {
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [cycleKey, setCycleKey] = useState(0);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % PAID_EXAM_STEPS.length);
      setCycleKey((k) => k + 1);
    }, STEP_DURATION_MS);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const goTo = (index: number) => {
    setStepIdx((index + PAID_EXAM_STEPS.length) % PAID_EXAM_STEPS.length);
    setCycleKey((k) => k + 1);
  };

  const current = PAID_EXAM_STEPS[stepIdx];
  const progressRatio = (stepIdx + 1) / PAID_EXAM_STEPS.length;

  return (
    <div
      className="w-full rounded-2xl border border-[#E2E6EC] bg-white shadow-sm overflow-hidden"
      onMouseEnter={() => setIsPlaying(false)}
      onMouseLeave={() => setIsPlaying(true)}
    >
      {/* Top Navy Bar */}
      <div className="flex items-center justify-between gap-3 bg-[#0B1220] px-4 py-2.5 text-white">
        <div className="min-w-0">
          <p className="font-bn text-xs sm:text-sm font-semibold tracking-tight text-white truncate">
            পেইড পরীক্ষায় অংশগ্রহণের ধাপসমূহ
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono-num text-[11px] text-[#D99A26] mr-1 tabular-nums">
            {stepIdx + 1}/{PAID_EXAM_STEPS.length}
          </span>
          <button
            type="button"
            onClick={() => goTo(stepIdx - 1)}
            aria-label="আগের ধাপ"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-white/5 text-white/85 hover:bg-white/15 transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying((p) => !p);
              setCycleKey((k) => k + 1);
            }}
            aria-label={isPlaying ? 'বিরতি দিন' : 'চালু করুন'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#D99A26]/50 bg-[#D99A26]/15 text-[#D99A26] hover:bg-[#D99A26]/25 transition-colors"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => goTo(stepIdx + 1)}
            aria-label="পরের ধাপ"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-white/5 text-white/85 hover:bg-white/15 transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Stepper Timeline */}
      <div className="border-b border-[#E2E6EC] bg-[#F8F9FB] px-3 sm:px-4 pt-3 pb-2.5">
        <div className="relative grid grid-cols-6 gap-1">
          {/* Background Track */}
          <div
            aria-hidden="true"
            className="absolute top-3.5 left-[8.33%] right-[8.33%] h-0.5 bg-[#E2E6EC]"
          />
          {/* Active Track (compositor scaleX) */}
          <div
            aria-hidden="true"
            style={{
              transform: `scaleX(${stepIdx / (PAID_EXAM_STEPS.length - 1)})`,
              transformOrigin: 'left center',
            }}
            className="absolute top-3.5 left-[8.33%] right-[8.33%] h-0.5 bg-[#D99A26] transition-transform duration-300 ease-out"
          />

          {PAID_EXAM_STEPS.map((step, i) => {
            const Icon = step.icon;
            const active = i === stepIdx;
            const completed = i < stepIdx;
            return (
              <button
                key={step.num}
                type="button"
                onClick={() => goTo(i)}
                className="relative z-10 flex flex-col items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26] rounded-md py-0.5"
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs transition-all duration-200 ${
                    active
                      ? 'border-[#0B1220] bg-[#0B1220] text-[#D99A26] scale-110 shadow-sm'
                      : completed
                      ? 'border-[#D99A26] bg-[#FDF6E7] text-[#A66E12]'
                      : 'border-[#CBD5E1] bg-white text-[#64748B] hover:border-[#94A3B8]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span
                  className={`font-bn text-[10px] leading-tight whitespace-nowrap transition-colors ${
                    active ? 'font-semibold text-[#0B1220]' : completed ? 'font-medium text-[#A66E12]' : 'text-[#64748B]'
                  }`}
                >
                  {step.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated Stage Preview + Caption */}
      <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center min-h-[156px]">
        {/* Left: Step Copy */}
        <div key={`copy-${stepIdx}-${cycleKey}`} className="sm:col-span-5 space-y-1.5 animate-flow-enter">
          <p className="font-bn text-[11px] font-semibold text-[#A66E12]">
            ধাপ {current.num} / ০৬
          </p>
          <h3 className="font-bn text-base font-bold text-[#0B1220] leading-snug">
            {current.titleBn}
          </h3>
          <p className="font-bn text-xs text-[#475569] leading-relaxed">
            {current.descBn}
          </p>
        </div>

        {/* Right: Mini Visual Stage */}
        <div
          key={`stage-${stepIdx}-${cycleKey}`}
          className="sm:col-span-7 rounded-xl border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 min-h-[118px] flex flex-col justify-center animate-flow-enter relative overflow-hidden"
        >
          {stepIdx === 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-[#475569]">
                <span className="font-semibold text-[#0B1220]">Student&apos;s Profile</span>
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700 animate-flow-pop">
                  <BadgeCheck className="h-3.5 w-3.5" /> Verified
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono-num text-[11px] text-[#0B1220]">
                  student@email.com
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono-num text-[11px] text-[#64748B]">
                    REG-2034567
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#0B1220] px-2.5 py-1.5 text-[11px] font-semibold text-white whitespace-nowrap">
                    <LogIn className="h-3 w-3 text-[#D99A26]" /> Login
                  </span>
                </div>
              </div>
            </div>
          )}

          {stepIdx === 1 && (
            <div className="space-y-2 relative">
              <div className="flex items-center gap-1.5 text-[10px]">
                <span className="rounded bg-[#0B1220] px-2 py-0.5 font-semibold text-white">SSC</span>
                <span className="rounded border border-[#CBD5E1] bg-white px-2 py-0.5 text-[#475569]">HSC</span>
                <span className="ml-auto font-bn text-[#64748B]">বিষয় নির্বাচন</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#0B1220] bg-white px-3 py-2">
                <div>
                  <p className="text-xs font-semibold text-[#0B1220]">SSC Physics</p>
                  <p className="font-mono-num text-[10px] text-[#64748B]">MCQ &amp; CQ · সব পরীক্ষা</p>
                </div>
                <span className="relative inline-flex items-center gap-1 rounded-md bg-[#0B1220] px-2.5 py-1 font-mono-num text-[11px] font-semibold text-white">
                  <Lock className="h-3 w-3 text-[#D99A26]" /> ৳250
                  <MousePointerClick className="h-4 w-4 text-[#D99A26] absolute -bottom-3 -right-2 drop-shadow animate-flow-cursor" />
                </span>
              </div>
            </div>
          )}

          {stepIdx === 2 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold text-[#0B1220]">bKash / Nagad Payment</span>
                <span className="font-mono-num font-semibold text-[#A66E12]">৳250</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5 font-mono-num text-[10px] text-[#0B1220]">
                  017XX-XXXXXX
                </div>
                <div className="rounded-md border border-[#D99A26] bg-[#FDF6E7] px-2 py-1.5 font-mono-num text-[10px] font-semibold text-[#92600A]">
                  Trx: B8K4X9Q2
                </div>
              </div>
              <div className="flex justify-end">
                <span className="inline-flex items-center gap-1 rounded-md bg-[#0B1220] px-3 py-1 text-[10px] font-semibold text-white animate-flow-pop">
                  <CreditCard className="h-3 w-3 text-[#D99A26]" /> Submit Payment
                </span>
              </div>
            </div>
          )}

          {stepIdx === 3 && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-center">
                <Clock className="mx-auto h-4 w-4 text-amber-700" />
                <p className="mt-1 font-bn text-[10px] font-semibold text-amber-900">যাচাই চলছে</p>
                <p className="text-[9px] text-amber-700">Pending</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#A66E12] animate-flow-pop" />
              <div className="flex-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-2 text-center animate-flow-pop">
                <Unlock className="mx-auto h-4 w-4 text-emerald-700" />
                <p className="mt-1 font-bn text-[10px] font-semibold text-emerald-900">অনুমোদিত</p>
                <p className="text-[9px] text-emerald-700">Unlocked</p>
              </div>
            </div>
          )}

          {stepIdx === 4 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-[#475569]">
                <span className="font-semibold text-[#0B1220]">Exam Entry Check</span>
                <span className="font-bn text-[#A66E12]">উভয় নম্বর দিন</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5">
                  <p className="text-[9px] text-[#64748B]">Reg No</p>
                  <p className="font-mono-num text-[11px] font-semibold text-[#0B1220]">REG-2034567</p>
                </div>
                <div className="rounded-md border border-[#D99A26] bg-[#FDF6E7] px-2 py-1.5">
                  <p className="text-[9px] text-[#92600A]">Admission Roll</p>
                  <p className="font-mono-num text-[11px] font-semibold text-[#0B1220]">SSP-63245</p>
                </div>
              </div>
              <div className="flex justify-end">
                <span className="inline-flex items-center gap-1 rounded-md bg-[#0B1220] px-3 py-1 text-[10px] font-semibold text-white animate-flow-pop">
                  <CheckCircle2 className="h-3 w-3 text-[#D99A26]" /> Verify &amp; Start
                </span>
              </div>
            </div>
          )}

          {stepIdx === 5 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="font-bn text-[11px] font-semibold text-[#0B1220]">
                    বলের SI একক কোনটি?
                  </p>
                  <p className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-bn text-[10px] font-semibold text-emerald-900 animate-flow-pop">
                    <CheckCircle2 className="h-3 w-3" /> C. নিউটন (N)
                  </p>
                </div>
                <div className="rounded-lg border border-[#D99A26]/50 bg-[#FDF6E7] px-3 py-2 text-center animate-flow-pop shrink-0">
                  <p className="font-bn text-[9px] text-[#92600A]">ফলাফল</p>
                  <p className="font-mono-num text-sm font-bold text-[#0B1220] tabular-nums">18/20</p>
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] text-[#64748B] font-bn">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-[#A66E12]" /> সময়: ২০ মিনিট
                </span>
                <span className="text-emerald-700 font-medium">ফলাফল সংরক্ষিত ✓</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Auto-Play Progress Bar (compositor scaleX) */}
      <div className="h-1 w-full bg-[#E2E6EC] overflow-hidden">
        <div
          key={`bar-${stepIdx}-${cycleKey}-${isPlaying ? 'play' : 'pause'}`}
          style={!isPlaying ? { transform: `scaleX(${progressRatio})`, transformOrigin: 'left center' } : undefined}
          className={`h-full w-full bg-[#D99A26] ${isPlaying ? 'animate-flow-progress' : ''}`}
        />
      </div>
    </div>
  );
}
