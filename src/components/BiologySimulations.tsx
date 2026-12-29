import { useEffect, useState } from 'react';
import { SimLayout, SimSlider } from './InteractiveSimulations';

/* ── 1. Human Kidney & Nephron Filtration (বৃক্ক / কিডনি) ── */
export function KidneySim() {
  const [hydration, setHydration] = useState(65); // %
  const [bp, setBp] = useState(120); // mmHg
  const [activePart, setActivePart] = useState<'cortex' | 'medulla' | 'pelvis' | 'nephron'>('nephron');

  const gfr = Math.round(90 + (bp - 100) * 0.65); // mL/min
  const urineVol = (0.6 + (hydration / 100) * 2.1).toFixed(1);
  const partInfo: Record<typeof activePart, { title: string; bn: string }> = {
    cortex: { title: 'Renal Cortex (কর্টেক্স)', bn: 'বাইরের এই স্তরে প্রায় ১০ লাখ নেফ্রনের গ্লোমেরুলাস ও বোম্যান্স ক্যাপসুল অবস্থান করে।' },
    medulla: { title: 'Renal Medulla (মেডুলা)', bn: 'পিরামিড আকৃতির এই অংশে হেনলির লুপ ও সংগ্রাহক নালিকা থাকে যা পানি পুনঃশোষণ করে।' },
    pelvis: { title: 'Renal Pelvis (পেলভিস)', bn: 'ছাঁকনকৃত মূত্র এখানে জমা হয়ে ইউরেটারের মাধ্যমে মূত্রথলিতে যায়।' },
    nephron: { title: 'Nephron Unit (নেফ্রন)', bn: 'বৃক্কের গঠনগত ও কার্যগত একক; রক্ত ছেঁকে ইউরিয়া ও অতিরিক্ত লবণ আলাদা করে।' },
  };

  return (
    <SimLayout
      title="Human Kidney & Nephron Filtration"
      subtitle="Explore kidney anatomy and adjust blood pressure or hydration to see glomerular filtration rate and urine output."
      bnHint="বৃক্কের অংশ নির্বাচন করো এবং পানি ও রক্তচাপ বদলাও"
      formulaBarLeft="Renal Artery → Glomerulus → Bowman’s Capsule"
      formulaBarRight={`GFR ≈ ${gfr} mL/min`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          {/* Kidney outer shape */}
          <path
            d="M175,55 C95,55 85,225 175,225 C220,225 230,175 210,148 C200,136 220,120 225,100 C230,70 205,55 175,55 Z"
            fill={activePart === 'cortex' ? '#FCA5A5' : '#DC2626'}
            fillOpacity="0.88"
            stroke="#7F1D1D"
            strokeWidth="3"
          />
          {/* Medulla region */}
          <path
            d="M168,82 C125,85 118,198 168,198 C196,198 200,165 186,142 C180,130 198,108 192,90 Z"
            fill={activePart === 'medulla' ? '#FDE68A' : '#B91C1C'}
            stroke="#991B1B"
            strokeWidth="1.5"
          />
          {/* Pelvis & Ureter */}
          <path
            d="M190,126 L232,126 C248,126 254,142 254,175 L254,250"
            fill="none"
            stroke={activePart === 'pelvis' ? '#D99A26' : '#FDE68A'}
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* Renal Artery & Vein */}
          <line x1="205" y1="115" x2="295" y2="115" stroke="#EF4444" strokeWidth="8" />
          <line x1="205" y1="150" x2="295" y2="150" stroke="#2563EB" strokeWidth="8" />
          {/* Zoomed Nephron Schematic */}
          <rect x="320" y="38" width="215" height="205" rx="12" fill="#FFFFFF" stroke="#E2E6EC" strokeWidth="1.5" />
          <text x="427" y="60" textAnchor="middle" fill="#0B1220" fontSize="11" fontWeight="600" fontFamily="monospace">
            Nephron Zoom
          </text>
          <circle cx="385" cy="112" r="24" fill={activePart === 'nephron' ? '#FEF3C7' : '#FEE2E2'} stroke="#DC2626" strokeWidth="2.5" />
          <text x="385" y="116" textAnchor="middle" fill="#7F1D1D" fontSize="9" fontWeight="600">Glomerulus</text>
          <path
            d="M408,112 C450,112 435,195 462,195 C490,195 480,110 505,110 L505,215"
            fill="none"
            stroke="#D99A26"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <text x="427" y="230" textAnchor="middle" fill="#475569" fontSize="10" fontFamily="monospace">
            Urine ≈ {urineVol} L / day
          </text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-1.5">
            {(['nephron', 'cortex', 'medulla', 'pelvis'] as const).map((part) => (
              <button
                key={part}
                type="button"
                onClick={() => setActivePart(part)}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium capitalize ${
                  activePart === part
                    ? 'bg-[#0B1220] text-white border-[#0B1220]'
                    : 'bg-white text-[#0B1220] border-[#CBD5E1]'
                }`}
              >
                {part}
              </button>
            ))}
          </div>
          <SimSlider
            id="kid-hyd"
            label="Water Intake (পানি পান)"
            value={hydration}
            valueDisplay={`${hydration}%`}
            min={15}
            max={100}
            minLabel="Low"
            maxLabel="High"
            accent="gold"
            onChange={setHydration}
          />
          <SimSlider
            id="kid-bp"
            label="Blood Pressure (mmHg)"
            value={bp}
            valueDisplay={`${bp} mmHg`}
            min={85}
            max={160}
            minLabel="85"
            maxLabel="160"
            onChange={setBp}
          />
          <p className="rounded-lg bg-[#F8F9FB] border border-[#E2E6EC] p-3 font-bn text-xs leading-relaxed text-[#334155]">
            <strong className="text-[#0B1220]">{partInfo[activePart].title}:</strong>{' '}
            {partInfo[activePart].bn}
          </p>
        </>
      }
      readouts={[
        { label: 'Filtration Rate (GFR)', value: `${gfr} mL/min` },
        { label: 'Daily Urine Output', value: `${urineVol} L/day` },
        {
          label: 'Urine Concentration',
          value: hydration < 40 ? 'Concentrated (Dark)' : hydration < 75 ? 'Normal' : 'Dilute (Clear)',
          muted: true,
        },
      ]}
      noteBn="পানি কম পান করলে হেনলির লুপে বেশি পানি পুনঃশোষিত হয়, তাই মূত্রের পরিমাণ কমে ও গাঢ় হয়।"
    />
  );
}

/* ── 2. Human Heart & Circulation (হৃদপিন্ড) ── */
export function HeartSim() {
  const [bpm, setBpm] = useState(72);
  const [flowMode, setFlowMode] = useState<'both' | 'oxygenated' | 'deoxygenated'>('both');
  const [beat, setBeat] = useState(false);

  useEffect(() => {
    const ms = Math.round(60000 / bpm);
    const id = window.setInterval(() => {
      setBeat(true);
      window.setTimeout(() => setBeat(false), 180);
    }, ms);
    return () => window.clearInterval(id);
  }, [bpm]);

  const strokeVol = 70; // mL
  const cardiacOutput = ((bpm * strokeVol) / 1000).toFixed(2);

  return (
    <SimLayout
      title="Human Heart & Double Circulation"
      subtitle="Adjust heart rate (BPM) to observe live heartbeat pacing, cardiac output, and oxygenated vs deoxygenated chambers."
      bnHint="হৃদস্পন্দনের গতি (BPM) বদলে রক্ত সঞ্চালন দেখো"
      formulaBarLeft="Cardiac Output = Heart Rate × Stroke Volume (70 mL)"
      formulaBarRight={`${bpm} BPM · ${cardiacOutput} L/min`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#0B1220" />
          <g
            style={{
              transformOrigin: '280px 145px',
              transform: beat ? 'scale(1.06)' : 'scale(1)',
              transition: 'transform 140ms ease-out',
            }}
          >
            {/* Right Atrium & Ventricle (Deoxygenated Blue) */}
            <rect
              x="195"
              y="72"
              width="82"
              height="68"
              rx="18"
              fill="#2563EB"
              fillOpacity={flowMode === 'oxygenated' ? 0.25 : 0.9}
              stroke="#93C5FD"
              strokeWidth="2"
            />
            <rect
              x="195"
              y="146"
              width="82"
              height="82"
              rx="22"
              fill="#1D4ED8"
              fillOpacity={flowMode === 'oxygenated' ? 0.25 : 0.9}
              stroke="#93C5FD"
              strokeWidth="2"
            />
            {/* Left Atrium & Ventricle (Oxygenated Red) */}
            <rect
              x="283"
              y="72"
              width="82"
              height="68"
              rx="18"
              fill="#DC2626"
              fillOpacity={flowMode === 'deoxygenated' ? 0.25 : 0.9}
              stroke="#FCA5A5"
              strokeWidth="2"
            />
            <rect
              x="283"
              y="146"
              width="82"
              height="82"
              rx="22"
              fill="#B91C1C"
              fillOpacity={flowMode === 'deoxygenated' ? 0.25 : 0.9}
              stroke="#FCA5A5"
              strokeWidth="2"
            />
            {/* Aorta & Vena Cava labels */}
            <text x="236" y="109" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="600">ডান অলিন্দ</text>
            <text x="236" y="191" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="600">ডান নিলয়</text>
            <text x="324" y="109" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="600">বাম অলিন্দ</text>
            <text x="324" y="191" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="600">বাম নিলয়</text>
          </g>
          {/* Legend labels */}
          <text x="30" y="92" fill="#93C5FD" fontSize="11" fontFamily="monospace">
            ← CO₂-rich Blood
          </text>
          <text x="30" y="110" fill="#94A3B8" fontSize="10" fontFamily="monospace">
            (মহাশিরা → ফুসফুস)
          </text>
          <text x="392" y="92" fill="#FCA5A5" fontSize="11" fontFamily="monospace">
            O₂-rich Blood →
          </text>
          <text x="392" y="110" fill="#94A3B8" fontSize="10" fontFamily="monospace">
            (ফুসফুস → মহাধমনি)
          </text>
          <text x="280" y="258" textAnchor="middle" fill="#FDE68A" fontSize="12" fontFamily="monospace">
            Cardiac Output: {cardiacOutput} L/min
          </text>
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="heart-bpm"
            label="Heart Rate (BPM)"
            value={bpm}
            valueDisplay={`${bpm} BPM`}
            min={50}
            max={150}
            minLabel="50 (Rest)"
            midLabel="72 (Normal)"
            maxLabel="150 (Sprint)"
            accent="gold"
            onChange={setBpm}
          />
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#E2E6EC]/70 p-1">
            {([
              { id: 'both', label: 'Both' },
              { id: 'oxygenated', label: 'O₂ (লাল)' },
              { id: 'deoxygenated', label: 'CO₂ (নীল)' },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setFlowMode(m.id)}
                className={`rounded-md py-1.5 text-[11px] font-medium ${
                  flowMode === m.id
                    ? 'bg-white text-[#0B1220] shadow-xs'
                    : 'text-[#475569]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </>
      }
      readouts={[
        { label: 'Heart Rate', value: `${bpm} BPM` },
        { label: 'Cardiac Output', value: `${cardiacOutput} L/min` },
        { label: 'Stroke Volume', value: `${strokeVol} mL/beat`, muted: true },
        { label: 'Total Chambers', value: '4 (2 Atria, 2 Ventricles)', muted: true },
      ]}
      noteBn="বাম নিলয়ের প্রাচীর সবচেয়ে পুরু, কারণ এটি মহাধমনির মাধ্যমে সারা দেহে অক্সিজেনযুক্ত রক্ত পাম্প করে।"
    />
  );
}

/* ── 3. Arteries, Veins & Capillaries (শিরা ও ধমনি) ── */
export function BloodVesselsSim() {
  const [selected, setSelected] = useState<'artery' | 'vein' | 'capillary'>('artery');

  const details = {
    artery: {
      title: 'Artery (ধমনি)',
      wall: 'Thick muscular & elastic wall',
      valve: 'No valves (except heart base)',
      pressure: 'High pressure (away from heart)',
      bn: 'ধমনি হৃদপিন্ড থেকে সারা দেহে রক্ত নিয়ে যায়; এর প্রাচীর পুরু ও স্থিতিস্থাপক এবং ভেতরে কোনো কপাটিকা থাকে না।',
    },
    vein: {
      title: 'Vein (শিরা)',
      wall: 'Thin wall & wider lumen',
      valve: 'One-way valves present',
      pressure: 'Low pressure (toward heart)',
      bn: 'শিরা দেহ থেকে হৃদপিন্ডে রক্ত ফিরিয়ে আনে; রক্তের উল্টো প্রবাহ ঠেকাতে শিরার ভেতরে কপাটিকা (Valve) থাকে।',
    },
    capillary: {
      title: 'Capillary (কৈশিক জালিকা)',
      wall: 'Single-cell thick endothelium',
      valve: 'No valves',
      pressure: 'Very low (exchange zone)',
      bn: 'ধমনি ও শিরার সংযোগস্থলে অতিসূক্ষ্ম জালিকা; এর পাতলা প্রাচীর দিয়ে O₂, CO₂ ও পুষ্টি উপাদান বিনিময় হয়।',
    },
  };

  return (
    <SimLayout
      title="Arteries, Veins & Capillaries"
      subtitle="Compare cross-sections, wall thickness, lumen width, and valves across the three blood vessel types."
      bnHint="ধমনি, শিরা ও কৈশিক জালিকার গঠনগত পার্থক্য দেখো"
      formulaBarLeft="Heart → Artery → Capillary → Vein → Heart"
      formulaBarRight={details[selected].title}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          {/* Artery */}
          <g onClick={() => setSelected('artery')} className="cursor-pointer">
            <circle
              cx="115"
              cy="132"
              r="58"
              fill="#DC2626"
              fillOpacity={selected === 'artery' ? 0.95 : 0.45}
              stroke="#7F1D1D"
              strokeWidth="3"
            />
            <circle cx="115" cy="132" r="24" fill="#FEE2E2" />
            <text x="115" y="218" textAnchor="middle" fill="#0B1220" fontSize="13" fontWeight="600">
              Artery (ধমনি)
            </text>
            <text x="115" y="236" textAnchor="middle" fill="#475569" fontSize="10" fontFamily="monospace">
              Thick Wall
            </text>
          </g>
          {/* Vein */}
          <g onClick={() => setSelected('vein')} className="cursor-pointer">
            <circle
              cx="285"
              cy="132"
              r="58"
              fill="#2563EB"
              fillOpacity={selected === 'vein' ? 0.95 : 0.45}
              stroke="#1E3A8A"
              strokeWidth="2"
            />
            <circle cx="285" cy="132" r="44" fill="#DBEAFE" />
            <path d="M250,132 Q285,112 320,132" fill="none" stroke="#1E3A8A" strokeWidth="2.5" />
            <text x="285" y="218" textAnchor="middle" fill="#0B1220" fontSize="13" fontWeight="600">
              Vein (শিরা)
            </text>
            <text x="285" y="236" textAnchor="middle" fill="#475569" fontSize="10" fontFamily="monospace">
              Wide Lumen + Valve
            </text>
          </g>
          {/* Capillary */}
          <g onClick={() => setSelected('capillary')} className="cursor-pointer">
            <circle
              cx="450"
              cy="132"
              r="28"
              fill="#D99A26"
              fillOpacity={selected === 'capillary' ? 0.95 : 0.45}
              stroke="#92400E"
              strokeWidth="1.5"
            />
            <circle cx="450" cy="132" r="22" fill="#FEF3C7" />
            <text x="450" y="218" textAnchor="middle" fill="#0B1220" fontSize="13" fontWeight="600">
              Capillary (কৈশিক)
            </text>
            <text x="450" y="236" textAnchor="middle" fill="#475569" fontSize="10" fontFamily="monospace">
              1-Cell Thick Wall
            </text>
          </g>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#E2E6EC]/70 p-1">
            {(['artery', 'vein', 'capillary'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setSelected(v)}
                className={`rounded-md py-1.5 text-xs font-medium capitalize ${
                  selected === v
                    ? 'bg-white text-[#0B1220] shadow-xs'
                    : 'text-[#475569]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <p className="rounded-lg bg-[#F8F9FB] border border-[#E2E6EC] p-3.5 font-bn text-xs leading-relaxed text-[#334155]">
            {details[selected].bn}
          </p>
        </>
      }
      readouts={[
        { label: 'Wall Structure', value: details[selected].wall },
        { label: 'Valves', value: details[selected].valve, muted: true },
        { label: 'Blood Pressure', value: details[selected].pressure, muted: true },
      ]}
      noteBn="ব্যতিক্রম: ফুসফুসীয় ধমনি CO₂-যুক্ত রক্ত এবং ফুসফুসীয় শিরা O₂-যুক্ত রক্ত পরিবহন করে।"
    />
  );
}

/* ── 4. Photosynthesis Process (সালোকসংশ্লেষণ) ── */
export function PhotosynthesisSim() {
  const [light, setLight] = useState(70);
  const [co2, setCo2] = useState(400);
  const [temp, setTemp] = useState(28);

  const tempFactor = Math.max(0.15, 1 - Math.abs(temp - 30) / 28);
  const rate = Math.round(((light / 100) * Math.min(1, co2 / 500) * tempFactor) * 100);
  const bubbles = Math.max(1, Math.round(rate / 12));

  return (
    <SimLayout
      title="Photosynthesis Process Lab"
      subtitle="Adjust sunlight intensity, CO₂ concentration, and temperature to track oxygen bubbles and glucose production."
      bnHint="আলো ও CO₂ বদলে সালোকসংশ্লেষণের হার দেখো"
      formulaBarLeft="6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂"
      formulaBarRight={`Rate = ${rate}%`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#ECFDF5" />
          {/* Sun */}
          <circle cx="88" cy="68" r={22 + light * 0.14} fill="#F59E0B" fillOpacity={0.35 + light / 180} />
          <circle cx="88" cy="68" r="22" fill="#F59E0B" />
          <line x1="115" y1="84" x2="225" y2="132" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="5 4" />
          {/* Leaf */}
          <path
            d="M175,180 C190,95 340,75 410,145 C365,215 245,230 175,180 Z"
            fill="#16A34A"
            stroke="#14532D"
            strokeWidth="3"
          />
          <path d="M180,178 Q290,152 400,147" fill="none" stroke="#86EFAC" strokeWidth="2.5" />
          {/* O2 Bubbles */}
          {Array.from({ length: bubbles }).map((_, i) => (
            <circle
              key={i}
              cx={260 + i * 18}
              cy={96 - ((i * 15) % 42)}
              r="7"
              fill="#38BDF8"
              fillOpacity="0.8"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          ))}
          <text x="320" y="42" textAnchor="middle" fill="#0369A1" fontSize="11" fontWeight="600" fontFamily="monospace">
            O₂ Release ({bubbles} bubbles)
          </text>
          <text x="120" y="218" fill="#14532D" fontSize="11" fontFamily="monospace">
            H₂O (শিকড়) + CO₂ (পত্ররন্ধ্র)
          </text>
          <text x="418" y="218" textAnchor="middle" fill="#92400E" fontSize="11" fontWeight="600" fontFamily="monospace">
            Glucose (C₆H₁₂O₆)
          </text>
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="pho-light"
            label="Light Intensity (আলো)"
            value={light}
            valueDisplay={`${light}%`}
            min={5}
            max={100}
            minLabel="5%"
            maxLabel="100%"
            accent="gold"
            onChange={setLight}
          />
          <SimSlider
            id="pho-co2"
            label="CO₂ Concentration"
            value={co2}
            valueDisplay={`${co2} ppm`}
            min={100}
            max={900}
            step={50}
            minLabel="100 ppm"
            maxLabel="900 ppm"
            onChange={setCo2}
          />
          <SimSlider
            id="pho-temp"
            label="Temperature"
            value={temp}
            valueDisplay={`${temp} °C`}
            min={5}
            max={48}
            minLabel="5°C"
            midLabel="30°C (Opt)"
            maxLabel="48°C"
            onChange={setTemp}
          />
        </>
      }
      readouts={[
        { label: 'Photosynthesis Rate', value: `${rate}%` },
        { label: 'O₂ Bubble Output', value: `${bubbles} / sec` },
        {
          label: 'Optimal Zone',
          value: temp >= 25 && temp <= 35 ? 'Active (25–35°C)' : 'Sub-optimal Temp',
          muted: true,
        },
      ]}
      noteBn="পাতার ক্লোরোপ্লাস্টে সূর্যালোক ও ক্লোরোফিলের সহায়তায় CO₂ এবং পানি থেকে গ্লুকোজ ও অক্সিজেন উৎপন্ন হয়।"
    />
  );
}

/* ── 5. Bone Marrow & Blood Cells (অস্থিমজ্জা) ── */
export function BoneMarrowSim() {
  const [cell, setCell] = useState<'rbc' | 'wbc' | 'platelet'>('rbc');

  const cellInfo = {
    rbc: {
      name: 'Red Blood Cell (লোহিত রক্তকণিকা)',
      count: '4.5–5.5 million / µL',
      life: '120 days',
      role: 'হিমোগ্লোবিনের মাধ্যমে ফুসফুস থেকে সারা দেহে অক্সিজেন পরিবহন করে।',
    },
    wbc: {
      name: 'White Blood Cell (শ্বেত রক্তকণিকা)',
      count: '4,500–11,000 / µL',
      life: 'Days to years',
      role: 'জীবাণু ধ্বংস করে এবং দেহের রোগ প্রতিরোধ ক্ষমতা (Immunity) গড়ে তোলে।',
    },
    platelet: {
      name: 'Platelets (অনুচক্রিকা)',
      count: '150,000–450,000 / µL',
      life: '7–10 days',
      role: 'কেটে যাওয়া স্থানে রক্ত জমাট বাঁধিয়ে রক্তপাত বন্ধ করে।',
    },
  };

  return (
    <SimLayout
      title="Bone Marrow & Blood Cell Production"
      subtitle="Inspect the cross-section of a long bone (femur) showing red and yellow marrow and the three blood cell types produced."
      bnHint="লাল অস্থিমজ্জা থেকে কীভাবে রক্তকণিকা তৈরি হয় দেখো"
      formulaBarLeft="Hematopoiesis · Red Bone Marrow (Spongy Bone)"
      formulaBarRight={cell.toUpperCase()}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          {/* Femur Bone Cross-section */}
          <rect x="115" y="45" width="90" height="190" rx="34" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="3" />
          {/* Red Marrow (top spongy) */}
          <ellipse cx="160" cy="82" rx="30" ry="26" fill="#DC2626" fillOpacity="0.88" />
          {/* Yellow Marrow (shaft) */}
          <rect x="142" y="114" width="36" height="90" rx="12" fill="#FACC15" fillOpacity="0.85" />
          <text x="160" y="256" textAnchor="middle" fill="#475569" fontSize="11" fontFamily="monospace">
            Long Bone (Femur)
          </text>
          {/* Labels */}
          <text x="220" y="86" fill="#B91C1C" fontSize="11" fontWeight="600">← লাল অস্থিমজ্জা (Red)</text>
          <text x="220" y="160" fill="#A16207" fontSize="11" fontWeight="600">← হলুদ অস্থিমজ্জা (Yellow)</text>
          {/* Zoomed Blood Cell preview */}
          <rect x="370" y="48" width="160" height="184" rx="12" fill="#FFFFFF" stroke="#E2E6EC" strokeWidth="1.5" />
          {cell === 'rbc' && (
            <>
              <circle cx="450" cy="128" r="36" fill="#DC2626" />
              <circle cx="450" cy="128" r="14" fill="#991B1B" />
              <text x="450" y="198" textAnchor="middle" fill="#0B1220" fontSize="12" fontWeight="600">RBC (লোহিত)</text>
            </>
          )}
          {cell === 'wbc' && (
            <>
              <circle cx="450" cy="128" r="38" fill="#E0F2FE" stroke="#0284C7" strokeWidth="3" />
              <circle cx="440" cy="122" r="12" fill="#1D4ED8" />
              <circle cx="462" cy="134" r="10" fill="#1D4ED8" />
              <text x="450" y="198" textAnchor="middle" fill="#0B1220" fontSize="12" fontWeight="600">WBC (শ্বেত)</text>
            </>
          )}
          {cell === 'platelet' && (
            <>
              <polygon points="430,115 452,102 465,126 440,142" fill="#D99A26" />
              <polygon points="458,142 478,132 486,154 464,160" fill="#F59E0B" />
              <polygon points="418,136 436,144 432,162 414,154" fill="#B45309" />
              <text x="450" y="198" textAnchor="middle" fill="#0B1220" fontSize="12" fontWeight="600">Platelets (অনুচক্রিকা)</text>
            </>
          )}
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#E2E6EC]/70 p-1">
            {([
              { id: 'rbc', label: 'RBC' },
              { id: 'wbc', label: 'WBC' },
              { id: 'platelet', label: 'Platelet' },
            ] as const).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCell(c.id)}
                className={`rounded-md py-1.5 text-xs font-semibold ${
                  cell === c.id ? 'bg-white text-[#0B1220] shadow-xs' : 'text-[#475569]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          <p className="rounded-lg bg-[#F8F9FB] border border-[#E2E6EC] p-3.5 font-bn text-xs leading-relaxed text-[#334155]">
            <strong className="text-[#0B1220]">{cellInfo[cell].name}:</strong>{' '}
            {cellInfo[cell].role}
          </p>
        </>
      }
      readouts={[
        { label: 'Normal Count', value: cellInfo[cell].count },
        { label: 'Lifespan', value: cellInfo[cell].life, muted: true },
        { label: 'Origin', value: 'Red Bone Marrow', muted: true },
      ]}
      noteBn="বড় হাড়ের স্পঞ্জি অংশে থাকা লাল অস্থিমজ্জা থেকে সব ধরনের রক্তকণিকা উৎপন্ন হয়; হলুদ অস্থিমজ্জা মূলত চর্বি সঞ্চয় করে।"
    />
  );
}

/* ── 6. Vertebral Column / Spine (মেরুদন্ড) ── */
const SPINE_REGIONS = [
  { id: 'cervical', label: 'Cervical (গ্রীবাদেশীয়)', count: '7 (C1–C7)', y: 36, h: 38, color: '#0284C7', desc: 'মাথা ও ঘাড়কে ধারণ করে এবং ঘাড় ঘোরানোর নমনীয়তা দেয়।' },
  { id: 'thoracic', label: 'Thoracic (বক্ষদেশীয়)', count: '12 (T1–T12)', y: 78, h: 66, color: '#D99A26', desc: 'পাঁজরের (Ribs) সাথে যুক্ত হয়ে হৃদপিন্ড ও ফুসফুসকে সুরক্ষা দেয়।' },
  { id: 'lumbar', label: 'Lumbar (কটিদেশীয়)', count: '5 (L1–L5)', y: 148, h: 46, color: '#16A34A', desc: 'সবচেয়ে বড় ও মজবুত কশেরুকা; শরীরের প্রধান ওজন বহন করে।' },
  { id: 'sacral', label: 'Sacral (শ্রেণিদেশীয়)', count: '5 fused (1 bone)', y: 198, h: 34, color: '#7C3AED', desc: 'শ্রোণিচক্রের (Pelvis) সাথে মেরুদন্ডকে দৃঢ়ভাবে সংযুক্ত রাখে।' },
  { id: 'coccyx', label: 'Coccyx (পুচ্ছদেশীয়)', count: '4 fused (1 bone)', y: 235, h: 20, color: '#64748B', desc: 'মেরুদন্ডের নিচের অবশেষ অংশ বা টেইলবোন।' },
] as const;

export function SpineSim() {
  const [regionId, setRegionId] = useState<(typeof SPINE_REGIONS)[number]['id']>('lumbar');
  const active = SPINE_REGIONS.find((r) => r.id === regionId)!;

  return (
    <SimLayout
      title="Human Spine & Vertebral Column"
      subtitle="Select each anatomical region to explore the 33 vertebrae (26 adult bone segments), curves, and protective role."
      bnHint="মেরুদন্ডের প্রতিটি অঞ্চলের কশেরুকা সংখ্যা দেখো"
      formulaBarLeft="Total: 33 Vertebrae (26 Adult Bones)"
      formulaBarRight={active.count}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          {/* Spine column regions */}
          {SPINE_REGIONS.map((reg) => {
            const isActive = reg.id === regionId;
            return (
              <g
                key={reg.id}
                onClick={() => setRegionId(reg.id)}
                className="cursor-pointer"
              >
                <rect
                  x={isActive ? 172 : 182}
                  y={reg.y}
                  width={isActive ? 56 : 36}
                  height={reg.h - 3}
                  rx="8"
                  fill={reg.color}
                  fillOpacity={isActive ? 1 : 0.45}
                  stroke="#0B1220"
                  strokeWidth={isActive ? 2.5 : 1}
                />
                <line
                  x1={isActive ? 228 : 218}
                  y1={reg.y + reg.h / 2}
                  x2={275}
                  y2={reg.y + reg.h / 2}
                  stroke={isActive ? '#0B1220' : '#CBD5E1'}
                  strokeWidth={isActive ? 2 : 1}
                />
                <text
                  x="285"
                  y={reg.y + reg.h / 2 + 4}
                  fill={isActive ? '#0B1220' : '#64748B'}
                  fontSize={isActive ? '13' : '11'}
                  fontWeight={isActive ? '700' : '500'}
                >
                  {reg.label} · {reg.count}
                </text>
              </g>
            );
          })}
        </svg>
      }
      controls={
        <>
          <div className="space-y-1.5">
            {SPINE_REGIONS.map((reg) => (
              <button
                key={reg.id}
                type="button"
                onClick={() => setRegionId(reg.id)}
                className={`w-full flex items-center justify-between rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                  regionId === reg.id
                    ? 'bg-[#0B1220] text-white border-[#0B1220]'
                    : 'bg-white text-[#0B1220] border-[#E2E6EC] hover:bg-[#F8F9FB]'
                }`}
              >
                <span>{reg.label}</span>
                <span className="font-mono-num opacity-80">{reg.count}</span>
              </button>
            ))}
          </div>
          <p className="rounded-lg bg-[#F8F9FB] border border-[#E2E6EC] p-3 font-bn text-xs leading-relaxed text-[#334155]">
            {active.desc}
          </p>
        </>
      }
      readouts={[
        { label: 'Selected Region', value: active.id.toUpperCase() },
        { label: 'Vertebrae Count', value: active.count },
        { label: 'Adult Total Bones', value: '26 (from 33)', muted: true },
        { label: 'Core Function', value: 'Spinal Cord Protection', muted: true },
      ]}
      noteBn="মেরুদন্ডের ভেতরে থাকা সুষুম্নাকাণ্ড (Spinal Cord) মস্তিষ্ক ও সারা দেহের স্নায়ুবিক যোগাযোগ রক্ষা করে।"
    />
  );
}
