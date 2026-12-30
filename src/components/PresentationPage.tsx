import { ArrowLeft, ArrowRight, ExternalLink, Pin, PlayCircle, X } from 'lucide-react';
import { useState } from 'react';
import { PresentationItem, PresentationSlide, SITE_INFO } from '../data/siteData';
import { isSafeHttpUrl } from '../lib/firebaseService';
import {
  BloodVesselsSim,
  BoneMarrowSim,
  HeartSim,
  KidneySim,
  PhotosynthesisSim,
  SpineSim,
} from './BiologySimulations';
import {
  BoylesLawSim,
  ChemicalBondSim,
  PhScaleSim,
  ReactionRateSim,
  TitrationCurveSim,
} from './ChemistrySimulations';
import {
  BohrAtomSim,
  ConvexLensSim,
  DoubleSlitSim,
  FaradayInductionSim,
  LorentzForceSim,
  OhmsCircuitSim,
  PhotoelectricSim,
  SimplePendulumSim,
  SnellsLawSim,
} from './InteractiveSimulations';
import { ProjectileLab } from './ProjectileLab';

type SubjectFilter = 'All' | 'Physics' | 'Chemistry' | 'Biology';

interface SimCatalogItem {
  id: string;
  subject: Exclude<SubjectFilter, 'All'>;
  topicBn: string;
  title: string;
  bnTitle: string;
  formula: string;
  render: () => React.ReactNode;
}

const SIM_CATALOG: SimCatalogItem[] = [
  // Physics (10)
  {
    id: 'snells-law',
    subject: 'Physics',
    topicBn: 'পদার্থবিজ্ঞান · আলো',
    title: 'Refraction & Snell’s Law',
    bnTitle: 'প্রতিসরণ ও পূর্ণ অভ্যন্তরীণ প্রতিফলন',
    formula: 'n₁ sin θ₁ = n₂ sin θ₂',
    render: () => <SnellsLawSim />,
  },
  {
    id: 'convex-lens',
    subject: 'Physics',
    topicBn: 'পদার্থবিজ্ঞান · আলো',
    title: 'Convex Lens Ray Diagram',
    bnTitle: 'উত্তল লেন্স ও বিম্ব গঠন',
    formula: '1/f = 1/u + 1/v',
    render: () => <ConvexLensSim />,
  },
  {
    id: 'double-slit',
    subject: 'Physics',
    topicBn: 'পদার্থবিজ্ঞান · আলো',
    title: 'Young’s Double-Slit Interference',
    bnTitle: 'ব্যতিচার ও দ্বি-চিড় পরীক্ষা',
    formula: 'β = (λL) / d',
    render: () => <DoubleSlitSim />,
  },
  {
    id: 'lorentz-force',
    subject: 'Physics',
    topicBn: 'পদার্থবিজ্ঞান · চুম্বক',
    title: 'Lorentz Force & Circular Motion',
    bnTitle: 'লরেন্টজ বল ও বৃত্তাকার গতি',
    formula: 'F = qvB sin θ',
    render: () => <LorentzForceSim />,
  },
  {
    id: 'faraday-induction',
    subject: 'Physics',
    topicBn: 'পদার্থবিজ্ঞান · চুম্বক',
    title: 'Faraday’s Induction',
    bnTitle: 'তড়িৎচৌম্বকীয় আবেশ',
    formula: 'ε = −N(ΔΦ/Δt)',
    render: () => <FaradayInductionSim />,
  },
  {
    id: 'ohms-circuit',
    subject: 'Physics',
    topicBn: 'পদার্থবিজ্ঞান · তড়িৎ',
    title: 'Ohm’s Law & Circuit Analysis',
    bnTitle: 'শ্রেণি ও সমান্তরাল বর্তনী',
    formula: 'V = IR · P = VI',
    render: () => <OhmsCircuitSim />,
  },
  {
    id: 'photoelectric',
    subject: 'Physics',
    topicBn: 'পদার্থবিজ্ঞান · কোয়ান্টাম',
    title: 'Photoelectric Effect',
    bnTitle: 'আলোক তড়িৎ ক্রিয়া',
    formula: 'Kmax = hf − Φ₀',
    render: () => <PhotoelectricSim />,
  },
  {
    id: 'bohr-atom',
    subject: 'Physics',
    topicBn: 'পদার্থবিজ্ঞান · কোয়ান্টাম',
    title: 'Bohr Atom & Spectral Lines',
    bnTitle: 'বোর পরমাণু ও বর্ণালি রেখা',
    formula: 'Eₙ = −13.6 / n² eV',
    render: () => <BohrAtomSim />,
  },
  {
    id: 'simple-pendulum',
    subject: 'Physics',
    topicBn: 'পদার্থবিজ্ঞান · বলবিদ্যা',
    title: 'Simple Pendulum & SHM',
    bnTitle: 'সরল দোলক ও পর্যায়বৃত্ত গতি',
    formula: 'T = 2π √(L / g)',
    render: () => <SimplePendulumSim />,
  },
  {
    id: 'projectile-motion',
    subject: 'Physics',
    topicBn: 'পদার্থবিজ্ঞান · বলবিদ্যা',
    title: 'Projectile Motion Lab',
    bnTitle: 'প্রাসের গতি বিশ্লেষণ',
    formula: 'R = (v₀² sin 2θ) / g',
    render: () => <ProjectileLab />,
  },

  // Chemistry (5)
  {
    id: 'boyles-law',
    subject: 'Chemistry',
    topicBn: 'রসায়ন · গ্যাস সূত্র',
    title: 'Boyle’s Law & Gas Pressure',
    bnTitle: 'বয়েলের সূত্র ও গ্যাসীয় চাপ',
    formula: 'P₁V₁ = P₂V₂ · PV = nRT',
    render: () => <BoylesLawSim />,
  },
  {
    id: 'ph-scale',
    subject: 'Chemistry',
    topicBn: 'রসায়ন · এসিড-ক্ষার',
    title: 'pH Scale & Indicator Lab',
    bnTitle: 'pH স্কেল ও লিটমাস পরীক্ষা',
    formula: 'pH = −log₁₀[H⁺]',
    render: () => <PhScaleSim />,
  },
  {
    id: 'chemical-bonding',
    subject: 'Chemistry',
    topicBn: 'রসায়ন · বন্ধন',
    title: 'Chemical Bonding Visualizer',
    bnTitle: 'আয়নিক ও সমযোজী বন্ধন (NaCl, H₂O)',
    formula: 'e⁻ Transfer & Sharing',
    render: () => <ChemicalBondSim />,
  },
  {
    id: 'reaction-rate',
    subject: 'Chemistry',
    topicBn: 'রসায়ন · বিক্রিয়ার হার',
    title: 'Reaction Rate & Catalyst',
    bnTitle: 'সক্রিয়ণ শক্তি ও প্রভাবক',
    formula: 'Rate ∝ [C] · e^(−Ea/RT)',
    render: () => <ReactionRateSim />,
  },
  {
    id: 'titration-curve',
    subject: 'Chemistry',
    topicBn: 'রসায়ন · টাইট্রেশন',
    title: 'Acid-Base Titration Curve',
    bnTitle: 'টাইট্রেশন ও তুল্যাংক বিন্দু',
    formula: 'HCl + NaOH → NaCl + H₂O',
    render: () => <TitrationCurveSim />,
  },

  // Biology (6)
  {
    id: 'kidney-nephron',
    subject: 'Biology',
    topicBn: 'জীববিজ্ঞান · বৃক্ক / কিডনি',
    title: 'Human Kidney & Nephron',
    bnTitle: 'বৃক্ক (কিডনি) ও নেফ্রন ছাঁকন',
    formula: 'GFR ≈ 90–125 mL/min',
    render: () => <KidneySim />,
  },
  {
    id: 'human-heart',
    subject: 'Biology',
    topicBn: 'জীববিজ্ঞান · হৃদপিন্ড',
    title: 'Human Heart & Circulation',
    bnTitle: 'হৃদপিন্ড ও দ্বৈত রক্ত সঞ্চালন',
    formula: 'CO = HR × Stroke Volume',
    render: () => <HeartSim />,
  },
  {
    id: 'blood-vessels',
    subject: 'Biology',
    topicBn: 'জীববিজ্ঞান · রক্তনালী',
    title: 'Arteries, Veins & Capillaries',
    bnTitle: 'ধমনি, শিরা ও কৈশিক জালিকা',
    formula: 'Artery · Vein (Valve) · Capillary',
    render: () => <BloodVesselsSim />,
  },
  {
    id: 'photosynthesis',
    subject: 'Biology',
    topicBn: 'জীববিজ্ঞান · উদ্ভিদবিজ্ঞান',
    title: 'Photosynthesis Process Lab',
    bnTitle: 'সালোকসংশ্লেষণ প্রক্রিয়া',
    formula: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂',
    render: () => <PhotosynthesisSim />,
  },
  {
    id: 'bone-marrow',
    subject: 'Biology',
    topicBn: 'জীববিজ্ঞান · অস্থিমজ্জা',
    title: 'Bone Marrow & Blood Cells',
    bnTitle: 'অস্থিমজ্জা ও রক্তকণিকা উৎপাদন',
    formula: 'RBC · WBC · Platelets',
    render: () => <BoneMarrowSim />,
  },
  {
    id: 'human-spine',
    subject: 'Biology',
    topicBn: 'জীববিজ্ঞান · মেরুদন্ড',
    title: 'Spine & Vertebral Column',
    bnTitle: 'মেরুদন্ড ও ৩৩টি কশেরুকা',
    formula: 'C7 · T12 · L5 · S5 · Co4',
    render: () => <SpineSim />,
  },
];

export const BUILTIN_SIM_META = SIM_CATALOG.map(
  ({ id, subject, topicBn, title, bnTitle, formula }) => ({
    id,
    subject,
    topicBn,
    title,
    bnTitle,
    formula,
  })
);

const SUBJECT_FILTERS: Array<{ id: SubjectFilter; label: string }> = [
  { id: 'All', label: `All (${SIM_CATALOG.length})` },
  { id: 'Physics', label: 'পদার্থবিজ্ঞান (10)' },
  { id: 'Chemistry', label: 'রসায়ন (5)' },
  { id: 'Biology', label: 'জীববিজ্ঞান (6)' },
];

function SlideDiagram({ type }: { type: PresentationSlide['diagram'] }) {
  if (type === 'light') {
    return (
      <svg
        viewBox="0 0 360 200"
        className="w-full h-44 rounded-lg bg-[#0B1220] physics-grid-dark"
        aria-label="Light reflection and refraction diagram"
      >
        <line x1="30" y1="100" x2="330" y2="100" stroke="#94A3B8" strokeWidth="1.5" />
        <line x1="180" y1="20" x2="180" y2="180" stroke="#FFFFFF" strokeOpacity="0.4" strokeDasharray="4 4" />
        <line x1="75" y1="30" x2="180" y2="100" stroke="#D99A26" strokeWidth="2.5" />
        <line x1="180" y1="100" x2="285" y2="30" stroke="#D99A26" strokeOpacity="0.55" strokeWidth="1.8" strokeDasharray="5 3" />
        <line x1="180" y1="100" x2="245" y2="175" stroke="#38BDF8" strokeWidth="2.5" />
        <text x="66" y="25" fill="#FDE68A" fontSize="11" fontFamily="monospace">Incident Ray</text>
        <text x="236" y="25" fill="#FDE68A" fontSize="10" fontFamily="monospace">Reflected</text>
        <text x="218" y="186" fill="#7DD3FC" fontSize="11" fontFamily="monospace">Refracted (n₂ &gt; n₁)</text>
      </svg>
    );
  }

  if (type === 'magnetism') {
    return (
      <svg
        viewBox="0 0 360 200"
        className="w-full h-44 rounded-lg bg-[#0B1220] physics-grid-dark"
        aria-label="Magnetic field lines diagram"
      >
        <ellipse cx="180" cy="100" rx="115" ry="62" fill="none" stroke="#38BDF8" strokeOpacity="0.5" strokeWidth="1.4" />
        <ellipse cx="180" cy="100" rx="90" ry="40" fill="none" stroke="#D99A26" strokeOpacity="0.75" strokeWidth="1.5" />
        <rect x="120" y="84" width="60" height="32" rx="4" fill="#DC2626" />
        <rect x="180" y="84" width="60" height="32" rx="4" fill="#2563EB" />
        <text x="145" y="105" fill="#FFFFFF" fontSize="14" fontWeight="bold" fontFamily="monospace">N</text>
        <text x="206" y="105" fill="#FFFFFF" fontSize="14" fontWeight="bold" fontFamily="monospace">S</text>
        <text x="158" y="31" fill="#7DD3FC" fontSize="10" fontFamily="monospace">N → S Field Lines</text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 360 200"
      className="w-full h-44 rounded-lg bg-[#0B1220] physics-grid-dark"
      aria-label="Quantum photon wave-particle diagram"
    >
      <circle cx="240" cy="100" r="64" fill="none" stroke="#38BDF8" strokeOpacity="0.4" strokeDasharray="3 4" />
      <circle cx="240" cy="100" r="42" fill="none" stroke="#D99A26" strokeOpacity="0.65" />
      <circle cx="240" cy="100" r="10" fill="#D99A26" />
      <circle cx="282" cy="100" r="5" fill="#38BDF8" />
      <path d="M25 76 Q 45 52 65 76 T 105 76 T 145 76 T 185 76" fill="none" stroke="#FDE68A" strokeWidth="2.5" />
      <polygon points="183,70 194,76 183,82" fill="#FDE68A" />
      <text x="34" y="54" fill="#FDE68A" fontSize="11" fontFamily="monospace">Photon: E = hf</text>
      <text x="200" y="182" fill="#7DD3FC" fontSize="10" fontFamily="monospace">Quantized Levels (n=1,2,3)</text>
    </svg>
  );
}

interface PresentationPageProps {
  presentations: PresentationItem[];
  pinnedIds?: string[];
}

export function PresentationPage({
  presentations,
  pinnedIds = [],
}: PresentationPageProps) {
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('All');
  const [selectedSimId, setSelectedSimId] = useState<string | null>(null);

  // Slide deck modal state (supports theory decks & future Admin HTML decks)
  const [activeDeck, setActiveDeck] = useState<PresentationItem | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);

  const pinnedSet = new Set(pinnedIds);

  const visibleSims = (
    subjectFilter === 'All'
      ? SIM_CATALOG
      : SIM_CATALOG.filter((item) => item.subject === subjectFilter)
  )
    .slice()
    .sort((a, b) => Number(pinnedSet.has(b.id)) - Number(pinnedSet.has(a.id)));

  const sortedPresentations = [...presentations].sort((a, b) => {
    const aPin = a.pinned || pinnedSet.has(a.id) ? 1 : 0;
    const bPin = b.pinned || pinnedSet.has(b.id) ? 1 : 0;
    if (aPin !== bPin) return bPin - aPin;
    return (b.createdAtMs || 0) - (a.createdAtMs || 0);
  });

  const selectedSim = selectedSimId
    ? SIM_CATALOG.find((item) => item.id === selectedSimId) || null
    : null;

  const activeSlide =
    activeDeck?.slides && activeDeck.slides[slideIndex]
      ? activeDeck.slides[slideIndex]
      : null;

  // Focused simulation view when user clicks any card
  if (selectedSim) {
    return (
      <div className="pb-16">
        <section className="border-b border-[#E2E6EC] bg-white">
          <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedSimId(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to All Presentations
            </button>
            <p className="font-bn text-xs sm:text-sm font-medium text-[#A66E12]">
              {selectedSim.topicBn}
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-8">
          {selectedSim.id === 'projectile-motion' ? (
            <div className="-mx-4 sm:-mx-6 lg:-mx-8">
              <ProjectileLab />
            </div>
          ) : (
            selectedSim.render()
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="pb-16">
      {/* Header */}
      <section className="border-b border-[#E2E6EC] bg-white physics-grid">
        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#A66E12]">
              More · Interactive Science Presentations · {SITE_INFO.shortName}
            </p>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B1220]">
              Presentations
            </h1>
            <p className="mt-3 font-bn text-base leading-relaxed text-[#475569]">
              পদার্থবিজ্ঞান, রসায়ন ও জীববিজ্ঞানের যেকোনো বিষয়ের ওপর ক্লিক করে সরাসরি ইন্টারেক্টিভ সিমুলেশন ব্যবহার করো।
            </p>
          </div>
        </div>
      </section>

      {/* Card-First Catalog Grid (No forced 1/10 stage) */}
      <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-8 space-y-8">
        <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[#E2E6EC]/60 p-1">
          {SUBJECT_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSubjectFilter(f.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                subjectFilter === f.id
                  ? 'bg-white text-[#0B1220] shadow-xs'
                  : 'text-[#475569] hover:text-[#0B1220]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSims.map((sim) => {
            const isPinned = pinnedSet.has(sim.id);
            return (
              <button
                key={sim.id}
                type="button"
                onClick={() => {
                  setSelectedSimId(sim.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`group rounded-xl border bg-white p-6 text-left transition-all hover:border-[#0B1220]/40 hover:-translate-y-0.5 flex flex-col justify-between gap-5 ${
                  isPinned ? 'border-[#D99A26]/70 bg-[#FDF6E7]/25' : 'border-[#E2E6EC]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bn font-semibold text-[#A66E12] inline-flex items-center gap-1.5">
                      {isPinned && <Pin className="h-3.5 w-3.5 fill-[#D99A26] text-[#A66E12]" />}
                      {sim.topicBn}
                    </span>
                    <span className="text-[#64748B] group-hover:text-[#0B1220]">
                      {isPinned ? 'Pinned' : 'Open'}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#0B1220] leading-snug group-hover:text-[#A66E12] transition-colors">
                    {sim.title}
                  </h2>
                  <p className="font-bn text-xs text-[#475569]">{sim.bnTitle}</p>
                </div>
                <div className="flex items-center justify-between border-t border-[#E2E6EC] pt-3.5 text-xs">
                  <span className="font-mono-num text-[#0B1220]">
                    {sim.formula}
                  </span>
                  <PlayCircle className="h-4.5 w-4.5 shrink-0 text-[#94A3B8] group-hover:text-[#0B1220] transition-colors" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Concept Slide Decks (Light, Magnetism, Quantum) */}
      <section className="mx-auto max-w-[1440px] px-4 pt-16 sm:px-6 lg:px-8 space-y-6">
        <div className="border-t border-[#E2E6EC] pt-12">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220]">
            Concept Slide Decks
          </h2>
          <p className="mt-1 font-bn text-sm text-[#475569]">
            আলো, চুম্বক ও কোয়ান্টাম বিষয়ক সংক্ষিপ্ত থিওরি স্লাইড প্রেজেন্টেশনসমূহ।
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {sortedPresentations.map((item) => {
            const isPinned = Boolean(item.pinned || pinnedSet.has(item.id));
            const isValidLink =
              item.source === 'link' &&
              item.externalUrl &&
              isSafeHttpUrl(item.externalUrl);

            if (isValidLink) {
              return (
                <a
                  key={item.id}
                  href={item.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group rounded-xl border bg-white p-6 text-left transition-all hover:border-[#0B1220]/30 hover:-translate-y-0.5 flex flex-col justify-between gap-4 ${
                    isPinned ? 'border-[#D99A26]/70 bg-[#FDF6E7]/25' : 'border-[#E2E6EC]'
                  }`}
                >
                  <div className="space-y-2">
                    <p className="text-xs text-[#64748B] flex items-center gap-1.5">
                      {isPinned && <Pin className="h-3.5 w-3.5 fill-[#D99A26] text-[#A66E12]" />}
                      <span>{item.topicBn}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.level}</span>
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
                      External Link
                    </span>
                    <span className="inline-flex items-center gap-1 group-hover:text-[#A66E12]">
                      Open Link
                      <ExternalLink className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </a>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveDeck(item);
                  setSlideIndex(0);
                }}
                className={`group rounded-xl border bg-white p-6 text-left transition-all hover:border-[#0B1220]/30 hover:-translate-y-0.5 flex flex-col justify-between gap-4 ${
                  isPinned ? 'border-[#D99A26]/70 bg-[#FDF6E7]/25' : 'border-[#E2E6EC]'
                }`}
              >
                <div className="space-y-2">
                  <p className="text-xs text-[#64748B] flex items-center gap-1.5">
                    {isPinned && <Pin className="h-3.5 w-3.5 fill-[#D99A26] text-[#A66E12]" />}
                    <span>{item.topicBn}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.level}</span>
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
                    {item.source === 'html-upload'
                      ? 'HTML Deck'
                      : `${item.slides?.length || 0} slides`}
                  </span>
                  <span className="inline-flex items-center gap-1 group-hover:text-[#A66E12]">
                    Open Slides
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Slide / Admin HTML Presentation Viewer Modal */}
      {activeDeck && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={activeDeck.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveDeck(null);
          }}
        >
          <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl bg-white shadow-2xl border border-[#E2E6EC] overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E6EC] px-6 py-4 shrink-0">
              <div>
                <p className="text-xs text-[#64748B]">
                  {activeDeck.topicBn} · {activeDeck.level}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#0B1220]">
                  {activeDeck.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveDeck(null)}
                aria-label="Close presentation"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {activeDeck.source === 'html-upload' && activeDeck.htmlContent ? (
              <div className="p-4 flex-1 min-h-[420px]">
                <iframe
                  title={activeDeck.title}
                  sandbox="allow-scripts"
                  srcDoc={activeDeck.htmlContent}
                  className="w-full h-[460px] rounded-lg border border-[#E2E6EC] bg-white"
                />
              </div>
            ) : activeSlide ? (
              <div className="overflow-y-auto p-6 space-y-5">
                <SlideDiagram type={activeSlide.diagram} />

                <div className="space-y-1.5">
                  <p className="font-mono-num text-xs font-semibold text-[#A66E12]">
                    Slide {slideIndex + 1} of {activeDeck.slides!.length}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#0B1220]">
                    {activeSlide.heading}
                  </h3>
                  <p className="font-bn text-sm font-medium text-[#475569]">
                    {activeSlide.bnSubheading}
                  </p>
                </div>

                <ul className="space-y-2.5">
                  {activeSlide.points.map((pt, idx) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2.5 font-bn text-[15px] leading-relaxed text-[#0F172A]"
                    >
                      <span className="font-mono-num text-xs font-semibold text-[#A66E12] mt-1 shrink-0">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>

                {activeSlide.equation && (
                  <div className="rounded-lg border border-[#D99A26]/35 bg-[#FDF6E7] px-4 py-3 text-center">
                    <p className="font-mono-num text-base font-semibold text-[#0B1220]">
                      {activeSlide.equation}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-[#E2E6EC] pt-4">
                  <button
                    type="button"
                    disabled={slideIndex === 0}
                    onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EC] px-4 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB] disabled:opacity-40"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={slideIndex >= activeDeck.slides!.length - 1}
                    onClick={() =>
                      setSlideIndex((i) =>
                        Math.min(activeDeck.slides!.length - 1, i + 1)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1220] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-40"
                  >
                    Next Slide
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
