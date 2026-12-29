import { Pause, Play, RotateCcw } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';

/* ── Shared Frame, Slider & Readout Components matching ProjectileLab ── */

interface SimLayoutProps {
  title: string;
  subtitle: string;
  bnHint: string;
  formulaBarLeft: string;
  formulaBarRight: string;
  stage: ReactNode;
  controls: ReactNode;
  readouts: Array<{ label: string; value: string; muted?: boolean }>;
  footerActions?: ReactNode;
  noteBn: string;
}

export function SimLayout({
  title,
  subtitle,
  bnHint,
  formulaBarLeft,
  formulaBarRight,
  stage,
  controls,
  readouts,
  footerActions,
  noteBn,
}: SimLayoutProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B1220]">
            {title}
          </h2>
          <p className="mt-1.5 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
            {subtitle}
          </p>
        </div>
        <p className="font-bn text-xs sm:text-sm text-[#475569] shrink-0">
          {bnHint}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Left Interactive Stage */}
        <div className="lg:col-span-8 rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-[#475569]">
            <span>{formulaBarLeft}</span>
            <span className="text-[#0B1220] font-medium">{formulaBarRight}</span>
          </div>

          <div className="w-full overflow-hidden rounded-xl border border-[#F1F5F9] bg-[#F8F9FB]">
            {stage}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E6EC]">
            <div className="flex items-center gap-2.5">{footerActions}</div>
            <p className="font-bn text-xs sm:text-[13px] text-[#475569]">
              {noteBn}
            </p>
          </div>
        </div>

        {/* Right Controls & Readout Deck */}
        <div className="lg:col-span-4 rounded-2xl border border-[#E2E6EC] bg-white p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">{controls}</div>

          <div className="border-t border-[#E2E6EC] pt-5 space-y-3">
            {readouts.map((r) => (
              <div
                key={r.label}
                className="flex items-baseline justify-between gap-3 text-sm"
              >
                <span className="text-[#475569]">{r.label}</span>
                <span
                  className={`font-mono-num font-semibold text-right ${
                    r.muted ? 'text-[#475569] font-medium' : 'text-[#0B1220]'
                  }`}
                >
                  {r.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SimSlider({
  id,
  label,
  value,
  valueDisplay,
  min,
  max,
  step = 1,
  minLabel,
  midLabel,
  maxLabel,
  accent = 'navy',
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  valueDisplay: string;
  min: number;
  max: number;
  step?: number;
  minLabel: string;
  midLabel?: string;
  maxLabel: string;
  accent?: 'navy' | 'gold';
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-sm">
        <label htmlFor={id} className="font-semibold text-[#0B1220]">
          {label}
        </label>
        <span className="font-mono-num font-semibold text-[#0B1220]">
          {valueDisplay}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`w-full h-2 rounded-lg appearance-none cursor-pointer bg-[#E2E6EC] ${
          accent === 'gold' ? 'accent-[#D99A26]' : 'accent-[#0B1220]'
        }`}
      />
      <div className="flex items-center justify-between text-[11px] font-mono-num text-[#64748B]">
        <span>{minLabel}</span>
        {midLabel && <span>{midLabel}</span>}
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}

function wavelengthToRgb(nm: number): string {
  if (nm < 380) return '#7C3AED';
  if (nm < 440) return '#6366F1';
  if (nm < 490) return '#0EA5E9';
  if (nm < 510) return '#14B8A6';
  if (nm < 580) return '#22C55E';
  if (nm < 620) return '#F59E0B';
  if (nm <= 750) return '#EF4444';
  return '#991B1B';
}

/* ── 1. Snell's Law & Total Internal Reflection (Light) ── */
export function SnellsLawSim() {
  const [theta1, setTheta1] = useState(35);
  const [n1, setN1] = useState(1.0);
  const [n2, setN2] = useState(1.5);

  const rad1 = (theta1 * Math.PI) / 180;
  const sin2 = (n1 * Math.sin(rad1)) / n2;
  const isTIR = Math.abs(sin2) > 1;
  const rad2 = isTIR ? 0 : Math.asin(sin2);
  const theta2 = isTIR ? null : (rad2 * 180) / Math.PI;
  const criticalAngle =
    n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : null;

  const cx = 280;
  const cy = 140;
  const rayLen = 125;

  const inX = cx - rayLen * Math.sin(rad1);
  const inY = cy - rayLen * Math.cos(rad1);
  const refX = cx + rayLen * Math.sin(rad1);
  const refY = cy - rayLen * Math.cos(rad1);
  const trX = cx + rayLen * Math.sin(rad2);
  const trY = cy + rayLen * Math.cos(rad2);

  return (
    <SimLayout
      title="Refraction & Snell’s Law"
      subtitle="Change the incident angle and refractive indices to observe beam bending and total internal reflection."
      bnHint="আলোর প্রতিসরণ ও পূর্ণ অভ্যন্তরীণ প্রতিফলন দেখো"
      formulaBarLeft="n₁ sin θ₁ = n₂ sin θ₂"
      formulaBarRight={
        isTIR
          ? 'TOTAL INTERNAL REFLECTION'
          : `θ₂ = ${theta2!.toFixed(1)}°`
      }
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height={cy} fill="#F8FAFC" />
          <rect
            x="0"
            y={cy}
            width="560"
            height={280 - cy}
            fill={n2 > n1 ? '#E0F2FE' : '#FEF3C7'}
            fillOpacity="0.45"
          />
          <line x1="0" y1={cy} x2="560" y2={cy} stroke="#334155" strokeWidth="1.5" />
          <line
            x1={cx}
            y1="12"
            x2={cx}
            y2="268"
            stroke="#94A3B8"
            strokeDasharray="4 4"
            strokeWidth="1.2"
          />
          {/* Incident Ray */}
          <line x1={inX} y1={inY} x2={cx} y2={cy} stroke="#D99A26" strokeWidth="3" />
          <circle cx={inX} cy={inY} r="4.5" fill="#D99A26" />
          {/* Reflected Ray */}
          <line
            x1={cx}
            y1={cy}
            x2={refX}
            y2={refY}
            stroke={isTIR ? '#D99A26' : '#94A3B8'}
            strokeWidth={isTIR ? 3 : 1.5}
            strokeDasharray={isTIR ? undefined : '5 4'}
          />
          {/* Refracted Ray */}
          {!isTIR && (
            <line
              x1={cx}
              y1={cy}
              x2={trX}
              y2={trY}
              stroke="#0B1220"
              strokeWidth="3"
            />
          )}
          <circle cx={cx} cy={cy} r="5" fill="#0B1220" />
          <text x="18" y="28" fill="#475569" fontSize="12" fontFamily="monospace">
            Medium 1 (n₁ = {n1.toFixed(2)})
          </text>
          <text x="18" y="260" fill="#475569" fontSize="12" fontFamily="monospace">
            Medium 2 (n₂ = {n2.toFixed(2)})
          </text>
          <text x={cx + 8} y="24" fill="#64748B" fontSize="11" fontFamily="monospace">
            Normal
          </text>
          {isTIR && (
            <text
              x="280"
              y="222"
              textAnchor="middle"
              fill="#B45309"
              fontSize="13"
              fontWeight="600"
              fontFamily="monospace"
            >
              No Refracted Ray — θ₁ &gt; Critical Angle (θc)
            </text>
          )}
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="snell-angle"
            label="Incident Angle (θ₁)"
            value={theta1}
            valueDisplay={`${theta1}°`}
            min={0}
            max={85}
            minLabel="0°"
            midLabel="45°"
            maxLabel="85°"
            accent="gold"
            onChange={setTheta1}
          />
          <SimSlider
            id="snell-n1"
            label="Medium 1 Index (n₁)"
            value={n1}
            valueDisplay={n1.toFixed(2)}
            min={1.0}
            max={2.0}
            step={0.05}
            minLabel="1.0 (Air)"
            midLabel="1.5 (Glass)"
            maxLabel="2.0"
            onChange={setN1}
          />
          <SimSlider
            id="snell-n2"
            label="Medium 2 Index (n₂)"
            value={n2}
            valueDisplay={n2.toFixed(2)}
            min={1.0}
            max={2.4}
            step={0.05}
            minLabel="1.0 (Air)"
            midLabel="1.5"
            maxLabel="2.4 (Diamond)"
            onChange={setN2}
          />
        </>
      }
      readouts={[
        { label: 'Incident Angle (θ₁)', value: `${theta1.toFixed(1)}°` },
        {
          label: 'Refracted Angle (θ₂)',
          value: isTIR ? 'TIR (Reflected)' : `${theta2!.toFixed(1)}°`,
        },
        {
          label: 'Critical Angle (θc)',
          value: criticalAngle ? `${criticalAngle.toFixed(1)}°` : 'None (n₁ ≤ n₂)',
          muted: !criticalAngle,
        },
        {
          label: 'Speed Ratio (v₂ / v₁)',
          value: (n1 / n2).toFixed(2),
          muted: true,
        },
      ]}
      footerActions={
        <button
          type="button"
          onClick={() => {
            setTheta1(50);
            setN1(1.5);
            setN2(1.0);
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
        >
          Try Glass → Air TIR
        </button>
      }
      noteBn="ঘন মাধ্যম (n₁ > n₂) থেকে হালকা মাধ্যমে গেলে সংকট কোণের বেশি আপতনে পূর্ণ অভ্যন্তরীণ প্রতিফলন ঘটে।"
    />
  );
}

/* ── 2. Convex Lens Image Formation (Light) ── */
export function ConvexLensSim() {
  const [u, setU] = useState(32); // cm
  const [f, setF] = useState(14); // cm

  const isAtFocus = Math.abs(u - f) < 0.8;
  const v = isAtFocus ? Infinity : (f * u) / (u - f);
  const m = isAtFocus ? Infinity : -v / u;
  const isReal = !isAtFocus && v > 0;
  const power = 100 / f;

  const cx = 280;
  const cy = 145;
  const scale = 3.8; // px per cm
  const objH = 44;

  const objX = cx - u * scale;
  const clampedV = isAtFocus
    ? 180
    : Math.max(-240, Math.min(240, v * scale));
  const imgX = cx + clampedV;
  const clampedImgH = isAtFocus
    ? 95
    : Math.max(-92, Math.min(92, m * objH));

  return (
    <SimLayout
      title="Convex Lens Ray Diagram"
      subtitle="Move the object relative to the focal length to inspect real, inverted, virtual, and magnified images."
      bnHint="বস্তুর দূরত্ব ও ফোকাস দূরত্ব বদলে বিম্ব দেখো"
      formulaBarLeft="1/f = 1/u + 1/v · m = -v/u"
      formulaBarRight={`P = +${power.toFixed(2)} D`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <line x1="12" y1={cy} x2="548" y2={cy} stroke="#94A3B8" strokeWidth="1.2" />
          {/* Convex lens body */}
          <ellipse
            cx={cx}
            cy={cy}
            rx="10"
            ry="105"
            fill="#DBEAFE"
            fillOpacity="0.65"
            stroke="#0B1220"
            strokeWidth="1.5"
          />
          {/* Focal markers */}
          {[
            { x: cx - f * scale, label: 'F' },
            { x: cx + f * scale, label: 'F′' },
            { x: cx - 2 * f * scale, label: '2F' },
            { x: cx + 2 * f * scale, label: '2F′' },
          ].map((pt) => (
            <g key={pt.label}>
              <circle cx={pt.x} cy={cy} r="3" fill="#64748B" />
              <text
                x={pt.x}
                y={cy + 16}
                textAnchor="middle"
                fill="#475569"
                fontSize="11"
                fontFamily="monospace"
              >
                {pt.label}
              </text>
            </g>
          ))}
          {/* Object arrow */}
          <line
            x1={objX}
            y1={cy}
            x2={objX}
            y2={cy - objH}
            stroke="#0B1220"
            strokeWidth="3"
          />
          <polygon
            points={`${objX},${cy - objH - 6} ${objX - 5},${cy - objH + 4} ${objX + 5},${cy - objH + 4}`}
            fill="#0B1220"
          />
          <text
            x={objX}
            y={cy - objH - 12}
            textAnchor="middle"
            fill="#0B1220"
            fontSize="11"
            fontFamily="monospace"
          >
            Object
          </text>
          {/* Principal rays */}
          <line
            x1={objX}
            y1={cy - objH}
            x2={cx}
            y2={cy - objH}
            stroke="#D99A26"
            strokeWidth="1.8"
          />
          {!isAtFocus && (
            <>
              <line
                x1={cx}
                y1={cy - objH}
                x2={imgX}
                y2={cy - clampedImgH}
                stroke="#D99A26"
                strokeWidth="1.8"
                strokeDasharray={isReal ? undefined : '4 3'}
              />
              <line
                x1={objX}
                y1={cy - objH}
                x2={imgX}
                y2={cy - clampedImgH}
                stroke="#0EA5E9"
                strokeWidth="1.8"
                strokeDasharray={isReal ? undefined : '4 3'}
              />
              {/* Image arrow */}
              <line
                x1={imgX}
                y1={cy}
                x2={imgX}
                y2={cy - clampedImgH}
                stroke={isReal ? '#DC2626' : '#7C3AED'}
                strokeWidth="3"
                strokeDasharray={isReal ? undefined : '4 3'}
              />
              <text
                x={imgX}
                y={isReal ? cy - clampedImgH + 18 : cy - clampedImgH - 10}
                textAnchor="middle"
                fill={isReal ? '#DC2626' : '#7C3AED'}
                fontSize="11"
                fontFamily="monospace"
              >
                {isReal ? 'Real Image' : 'Virtual Image'}
              </text>
            </>
          )}
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="lens-u"
            label="Object Distance (u)"
            value={u}
            valueDisplay={`${u} cm`}
            min={6}
            max={60}
            minLabel="6 cm"
            midLabel={`F=${f}cm`}
            maxLabel="60 cm"
            accent="gold"
            onChange={setU}
          />
          <SimSlider
            id="lens-f"
            label="Focal Length (f)"
            value={f}
            valueDisplay={`${f} cm`}
            min={8}
            max={22}
            minLabel="8 cm"
            maxLabel="22 cm"
            onChange={setF}
          />
        </>
      }
      readouts={[
        {
          label: 'Image Distance (v)',
          value: isAtFocus ? '∞ (Infinity)' : `${v.toFixed(1)} cm`,
        },
        {
          label: 'Magnification (m)',
          value: isAtFocus ? '∞' : `${m.toFixed(2)}×`,
        },
        {
          label: 'Image Nature',
          value: isAtFocus
            ? 'At Infinity'
            : isReal
            ? 'Real & Inverted'
            : 'Virtual & Erect',
          muted: true,
        },
        { label: 'Lens Power (P)', value: `+${power.toFixed(2)} D`, muted: true },
      ]}
      footerActions={
        <button
          type="button"
          onClick={() => {
            setU(10);
            setF(16);
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
        >
          Show Magnifying Glass (u &lt; f)
        </button>
      }
      noteBn="বস্তু ফোকাসের ভেতরে (u < f) আনলে উত্তল লেন্স বিবর্ধিত অবাস্তব সোজা বিম্ব তৈরি করে।"
    />
  );
}

/* ── 3. Young's Double-Slit Interference (Light) ── */
export function DoubleSlitSim() {
  const [wavelength, setWavelength] = useState(550); // nm
  const [slitD, setSlitD] = useState(0.5); // mm
  const [screenL, setScreenL] = useState(1.2); // m

  // Fringe width β = λL / d (in mm)
  const betaMm = ((wavelength * 1e-9 * screenL) / (slitD * 1e-3)) * 1000;
  const color = wavelengthToRgb(wavelength);

  // Build intensity curve points across -6 mm to +6 mm
  const points: string[] = [];
  const samples = 140;
  for (let i = 0; i <= samples; i++) {
    const xMm = -6 + (i / samples) * 12;
    const intensity = Math.pow(Math.cos((Math.PI * xMm) / betaMm), 2);
    const px = 40 + (i / samples) * 480;
    const py = 190 - intensity * 125;
    points.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }

  return (
    <SimLayout
      title="Young’s Double-Slit Interference"
      subtitle="Adjust wavelength, slit spacing, and screen distance to visualize fringe spacing and light color."
      bnHint="তরঙ্গদৈর্ঘ্য ও দূরত্ব বদলে ডোরার প্রস্থ দেখো"
      formulaBarLeft="β = (λ · L) / d"
      formulaBarRight={`λ = ${wavelength} nm`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#0B1220" />
          {/* Screen fringe band */}
          {Array.from({ length: 120 }).map((_, idx) => {
            const xMm = -6 + (idx / 120) * 12;
            const intensity = Math.pow(Math.cos((Math.PI * xMm) / betaMm), 2);
            return (
              <rect
                key={idx}
                x={40 + idx * 4}
                y={205}
                width={4.2}
                height={42}
                fill={color}
                fillOpacity={intensity}
              />
            );
          })}
          {/* Intensity axis */}
          <line x1="40" y1="190" x2="520" y2="190" stroke="#475569" strokeWidth="1" />
          <line x1="280" y1="45" x2="280" y2="195" stroke="#475569" strokeDasharray="3 4" />
          <polyline
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            points={points.join(' ')}
          />
          <text x="40" y="28" fill="#CBD5E1" fontSize="11" fontFamily="monospace">
            Relative Intensity I(x) on Screen
          </text>
          <text x="280" y="266" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="monospace">
            Screen Position (−6 mm ← 0 → +6 mm)
          </text>
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="slit-lambda"
            label="Wavelength (λ)"
            value={wavelength}
            valueDisplay={`${wavelength} nm`}
            min={400}
            max={700}
            step={5}
            minLabel="400 (Violet)"
            midLabel="550 (Green)"
            maxLabel="700 (Red)"
            accent="gold"
            onChange={setWavelength}
          />
          <SimSlider
            id="slit-d"
            label="Slit Separation (d)"
            value={slitD}
            valueDisplay={`${slitD.toFixed(2)} mm`}
            min={0.2}
            max={1.0}
            step={0.05}
            minLabel="0.2 mm"
            maxLabel="1.0 mm"
            onChange={setSlitD}
          />
          <SimSlider
            id="slit-L"
            label="Screen Distance (L)"
            value={screenL}
            valueDisplay={`${screenL.toFixed(1)} m`}
            min={0.5}
            max={2.5}
            step={0.1}
            minLabel="0.5 m"
            maxLabel="2.5 m"
            onChange={setScreenL}
          />
        </>
      }
      readouts={[
        { label: 'Fringe Width (β)', value: `${betaMm.toFixed(2)} mm` },
        {
          label: 'Bright Fringes / 12mm',
          value: `${Math.max(1, Math.round(12 / betaMm))}`,
        },
        {
          label: 'Photon Energy (hc/λ)',
          value: `${(1240 / wavelength).toFixed(2)} eV`,
          muted: true,
        },
      ]}
      noteBn="লাল আলোর তরঙ্গদৈর্ঘ্য বেশি হওয়ায় নীলের তুলনায় পর্দায় ডোরার প্রস্থ (β) বেশি চওড়া হয়।"
    />
  );
}

/* ── 4. Lorentz Force on Moving Charge (Magnetism) ── */
export function LorentzForceSim() {
  const [velocity, setVelocity] = useState(5); // ×10^6 m/s
  const [bField, setBField] = useState(1.0); // Tesla
  const [angle, setAngle] = useState(90); // deg
  const [playing, setPlaying] = useState(true);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setPhase((p) => (p + 0.08) % (Math.PI * 2));
    }, 30);
    return () => window.clearInterval(id);
  }, [playing]);

  const q = 1.6e-19;
  const m = 1.67e-27; // proton
  const sinT = Math.sin((angle * Math.PI) / 180);
  const force = q * velocity * 1e6 * bField * sinT; // N
  const radiusCm =
    ((m * velocity * 1e6 * sinT) / (q * bField)) * 100;

  const drawRadius = Math.max(26, Math.min(96, radiusCm * 8.5));
  const cx = 280;
  const cy = 140;
  const px = cx + drawRadius * Math.cos(phase);
  const py = cy + drawRadius * Math.sin(phase);

  return (
    <SimLayout
      title="Lorentz Force & Circular Motion"
      subtitle="Control proton speed, magnetic field strength, and entry angle to observe cyclotron radius and magnetic force."
      bnHint="চৌম্বক ক্ষেত্রে গতিশীল চার্জের বৃত্তাকার পথ দেখো"
      formulaBarLeft="F = qvB sin θ · r = mv⊥ / (qB)"
      formulaBarRight={`B = ${bField.toFixed(1)} T (into screen ⊗)`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          {/* Uniform magnetic field grid crosses */}
          {Array.from({ length: 10 }).map((_, col) =>
            Array.from({ length: 5 }).map((__, row) => (
              <text
                key={`${col}-${row}`}
                x={46 + col * 52}
                y={38 + row * 52}
                fill="#94A3B8"
                fontSize="14"
                textAnchor="middle"
                fontFamily="monospace"
              >
                ×
              </text>
            ))
          )}
          {/* Circular orbit */}
          <circle
            cx={cx}
            cy={cy}
            r={drawRadius}
            fill="none"
            stroke="#0B1220"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          {/* Radius line */}
          <line
            x1={cx}
            y1={cy}
            x2={px}
            y2={py}
            stroke="#D99A26"
            strokeWidth="2"
          />
          <circle cx={cx} cy={cy} r="3" fill="#D99A26" />
          {/* Moving charge */}
          <circle cx={px} cy={py} r="9" fill="#0B1220" />
          <text
            x={px}
            y={py + 4}
            fill="#FFFFFF"
            fontSize="11"
            fontWeight="bold"
            textAnchor="middle"
          >
            +
          </text>
          <text x="16" y="264" fill="#475569" fontSize="11" fontFamily="monospace">
            r ≈ {radiusCm.toFixed(1)} cm (Proton)
          </text>
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="lorentz-v"
            label="Velocity (v)"
            value={velocity}
            valueDisplay={`${velocity} ×10⁶ m/s`}
            min={1}
            max={10}
            step={0.5}
            minLabel="1"
            maxLabel="10"
            onChange={setVelocity}
          />
          <SimSlider
            id="lorentz-b"
            label="Magnetic Field (B)"
            value={bField}
            valueDisplay={`${bField.toFixed(1)} T`}
            min={0.2}
            max={2.0}
            step={0.1}
            minLabel="0.2 T"
            maxLabel="2.0 T"
            accent="gold"
            onChange={setBField}
          />
          <SimSlider
            id="lorentz-a"
            label="Entry Angle (θ)"
            value={angle}
            valueDisplay={`${angle}°`}
            min={15}
            max={90}
            minLabel="15°"
            maxLabel="90° (Max F)"
            onChange={setAngle}
          />
        </>
      }
      readouts={[
        {
          label: 'Magnetic Force (F)',
          value: `${(force * 1e13).toFixed(2)} ×10⁻¹³ N`,
        },
        { label: 'Orbit Radius (r)', value: `${radiusCm.toFixed(2)} cm` },
        {
          label: 'Cyclotron Frequency',
          value: `${((q * bField) / (2 * Math.PI * m) / 1e6).toFixed(1)} MHz`,
          muted: true,
        },
      ]}
      footerActions={
        <>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1220] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E293B]"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => setPhase(0)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </>
      }
      noteBn="চৌম্বক বল গতির দিক ঘুরিয়ে দেয় কিন্তু কণার বেগের মান বা গতিশক্তি পরিবর্তন করে না।"
    />
  );
}

/* ── 5. Faraday's Electromagnetic Induction (Magnetism) ── */
export function FaradayInductionSim() {
  const [turns, setTurns] = useState(80);
  const [deltaFlux, setDeltaFlux] = useState(0.25);
  const [deltaT, setDeltaT] = useState(0.5);
  const [pulse, setPulse] = useState(false);

  const emf = (turns * deltaFlux) / deltaT;
  const maxDeflect = Math.min(58, (emf / 120) * 58);
  const needleAngle = pulse ? maxDeflect : 0;

  useEffect(() => {
    if (!pulse) return;
    const t = window.setTimeout(() => setPulse(false), 1200);
    return () => window.clearTimeout(t);
  }, [pulse]);

  return (
    <SimLayout
      title="Faraday’s Electromagnetic Induction"
      subtitle="Vary coil turns, magnetic flux change, and time interval to see induced EMF and galvanometer deflection."
      bnHint="ফ্লাক্স পরিবর্তনে কত ভোল্ট তৈরি হয় দেখো"
      formulaBarLeft="ε = −N (ΔΦ / Δt)"
      formulaBarRight={`|ε| = ${emf.toFixed(1)} V`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          {/* Moving Bar Magnet */}
          <g
            style={{
              transform: pulse ? 'translateX(85px)' : 'translateX(0px)',
              transition: 'transform 550ms cubic-bezier(0.16,1,0.3,1)',
            }}
          >
            <rect x="52" y="114" width="60" height="36" rx="4" fill="#DC2626" />
            <rect x="112" y="114" width="60" height="36" rx="4" fill="#2563EB" />
            <text x="82" y="137" fill="#FFF" fontSize="14" fontWeight="bold" textAnchor="middle">
              N
            </text>
            <text x="142" y="137" fill="#FFF" fontSize="14" fontWeight="bold" textAnchor="middle">
              S
            </text>
          </g>
          {/* Coil loops */}
          <g>
            {[0, 1, 2, 3, 4].map((i) => (
              <ellipse
                key={i}
                cx={275 + i * 16}
                cy="132"
                rx="10"
                ry="48"
                fill="none"
                stroke="#D99A26"
                strokeWidth="3.5"
              />
            ))}
            <text x="307" y="205" textAnchor="middle" fill="#475569" fontSize="12" fontFamily="monospace">
              N = {turns} Turns
            </text>
          </g>
          {/* Connecting wires to Galvanometer */}
          <polyline
            points="339,84 460,84 460,108"
            fill="none"
            stroke="#0B1220"
            strokeWidth="2"
          />
          <polyline
            points="339,180 460,180 460,156"
            fill="none"
            stroke="#0B1220"
            strokeWidth="2"
          />
          {/* Galvanometer Dial */}
          <circle cx="460" cy="132" r="46" fill="#FFFFFF" stroke="#0B1220" strokeWidth="2" />
          <path d="M428,142 A36,36 0 0,1 492,142" fill="none" stroke="#CBD5E1" strokeWidth="2" />
          <line
            x1="460"
            y1="148"
            x2="460"
            y2="100"
            stroke={pulse ? '#DC2626' : '#0B1220'}
            strokeWidth="2.5"
            style={{
              transformOrigin: '460px 148px',
              transform: `rotate(${needleAngle}deg)`,
              transition: 'transform 350ms ease',
            }}
          />
          <circle cx="460" cy="148" r="4" fill="#0B1220" />
          <text x="460" y="168" textAnchor="middle" fill="#475569" fontSize="11" fontFamily="monospace">
            Galvanometer
          </text>
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="faraday-n"
            label="Coil Turns (N)"
            value={turns}
            valueDisplay={`${turns}`}
            min={10}
            max={200}
            step={5}
            minLabel="10"
            maxLabel="200"
            onChange={setTurns}
          />
          <SimSlider
            id="faraday-phi"
            label="Flux Change (ΔΦ)"
            value={deltaFlux}
            valueDisplay={`${deltaFlux.toFixed(2)} Wb`}
            min={0.05}
            max={0.5}
            step={0.05}
            minLabel="0.05 Wb"
            maxLabel="0.50 Wb"
            accent="gold"
            onChange={setDeltaFlux}
          />
          <SimSlider
            id="faraday-t"
            label="Time Interval (Δt)"
            value={deltaT}
            valueDisplay={`${deltaT.toFixed(1)} s`}
            min={0.1}
            max={2.0}
            step={0.1}
            minLabel="0.1 s (Fast)"
            maxLabel="2.0 s (Slow)"
            onChange={setDeltaT}
          />
        </>
      }
      readouts={[
        { label: 'Induced EMF (|ε|)', value: `${emf.toFixed(2)} V` },
        {
          label: 'Rate of Flux (ΔΦ/Δt)',
          value: `${(deltaFlux / deltaT).toFixed(2)} Wb/s`,
        },
        {
          label: 'Current (at R=10Ω)',
          value: `${(emf / 10).toFixed(2)} A`,
          muted: true,
        },
      ]}
      footerActions={
        <button
          type="button"
          onClick={() => setPulse(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1220] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E293B]"
        >
          <Play className="h-3.5 w-3.5" />
          Move Magnet into Coil
        </button>
      }
      noteBn="চুম্বক যত দ্রুত (কম Δt) কুণ্ডলীতে প্রবেশ করানো হয়, আবিষ্ট তড়িৎচালক শক্তি তত বেশি হয়।"
    />
  );
}

/* ── 6. Ohm's Law & Series/Parallel Circuit (Electricity) ── */
export function OhmsCircuitSim() {
  const [voltage, setVoltage] = useState(12);
  const [r1, setR1] = useState(6);
  const [r2, setR2] = useState(6);
  const [mode, setMode] = useState<'series' | 'parallel'>('series');

  const rEq = mode === 'series' ? r1 + r2 : (r1 * r2) / (r1 + r2);
  const current = voltage / rEq;
  const power = voltage * current;

  return (
    <SimLayout
      title="Ohm’s Law & Circuit Analysis"
      subtitle="Switch between series and parallel resistors to compare equivalent resistance, current, and dissipated power."
      bnHint="শ্রেণি ও সমান্তরাল সংযোগে প্রবাহের পার্থক্য দেখো"
      formulaBarLeft={
        mode === 'series'
          ? 'Rₛ = R₁ + R₂ · V = I · Rₛ'
          : '1/Rₚ = 1/R₁ + 1/R₂ · I = V / Rₚ'
      }
      formulaBarRight={`I = ${current.toFixed(2)} A`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          {mode === 'series' ? (
            <>
              <rect
                x="110"
                y="70"
                width="340"
                height="140"
                rx="10"
                fill="none"
                stroke="#0B1220"
                strokeWidth="2.5"
              />
              {/* R1 */}
              <rect x="190" y="54" width="68" height="32" rx="4" fill="#FDF6E7" stroke="#D99A26" strokeWidth="2" />
              <text x="224" y="75" textAnchor="middle" fill="#0B1220" fontSize="12" fontWeight="600" fontFamily="monospace">
                R₁={r1}Ω
              </text>
              {/* R2 */}
              <rect x="302" y="54" width="68" height="32" rx="4" fill="#FDF6E7" stroke="#D99A26" strokeWidth="2" />
              <text x="336" y="75" textAnchor="middle" fill="#0B1220" fontSize="12" fontWeight="600" fontFamily="monospace">
                R₂={r2}Ω
              </text>
            </>
          ) : (
            <>
              <rect
                x="110"
                y="70"
                width="340"
                height="140"
                rx="10"
                fill="none"
                stroke="#0B1220"
                strokeWidth="2.5"
              />
              <line x1="190" y1="140" x2="370" y2="140" stroke="#0B1220" strokeWidth="2" />
              <line x1="190" y1="70" x2="190" y2="140" stroke="#0B1220" strokeWidth="2" />
              <line x1="370" y1="70" x2="370" y2="140" stroke="#0B1220" strokeWidth="2" />
              {/* R1 */}
              <rect x="246" y="54" width="68" height="32" rx="4" fill="#FDF6E7" stroke="#D99A26" strokeWidth="2" />
              <text x="280" y="75" textAnchor="middle" fill="#0B1220" fontSize="12" fontWeight="600" fontFamily="monospace">
                R₁={r1}Ω
              </text>
              {/* R2 */}
              <rect x="246" y="124" width="68" height="32" rx="4" fill="#FDF6E7" stroke="#D99A26" strokeWidth="2" />
              <text x="280" y="145" textAnchor="middle" fill="#0B1220" fontSize="12" fontWeight="600" fontFamily="monospace">
                R₂={r2}Ω
              </text>
            </>
          )}
          {/* Battery */}
          <rect x="242" y="194" width="76" height="32" rx="6" fill="#0B1220" />
          <text x="280" y="214" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="monospace">
            {voltage} V DC
          </text>
          <text x="280" y="255" textAnchor="middle" fill="#475569" fontSize="12" fontFamily="monospace">
            Total Current I = {current.toFixed(2)} A · Power P = {power.toFixed(1)} W
          </text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#E2E6EC]/70 p-1">
            {(['series', 'parallel'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-md py-1.5 text-xs font-semibold capitalize transition-colors ${
                  mode === m
                    ? 'bg-white text-[#0B1220] shadow-xs'
                    : 'text-[#475569] hover:text-[#0B1220]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <SimSlider
            id="ohm-v"
            label="Battery Voltage (V)"
            value={voltage}
            valueDisplay={`${voltage} V`}
            min={2}
            max={24}
            minLabel="2 V"
            maxLabel="24 V"
            accent="gold"
            onChange={setVoltage}
          />
          <SimSlider
            id="ohm-r1"
            label="Resistor R₁"
            value={r1}
            valueDisplay={`${r1} Ω`}
            min={2}
            max={20}
            minLabel="2 Ω"
            maxLabel="20 Ω"
            onChange={setR1}
          />
          <SimSlider
            id="ohm-r2"
            label="Resistor R₂"
            value={r2}
            valueDisplay={`${r2} Ω`}
            min={2}
            max={20}
            minLabel="2 Ω"
            maxLabel="20 Ω"
            onChange={setR2}
          />
        </>
      }
      readouts={[
        { label: 'Equivalent Resistance', value: `${rEq.toFixed(2)} Ω` },
        { label: 'Total Current (I)', value: `${current.toFixed(2)} A` },
        { label: 'Power Dissipated (P)', value: `${power.toFixed(1)} W`, muted: true },
      ]}
      noteBn="সমান্তরাল সংযোগে তুল্য রোধ কমে যায়, তাই একই ভোল্টেজে প্রবাহ ও ক্ষমতা বেশি হয়।"
    />
  );
}

/* ── 7. Photoelectric Effect (Quantum) ── */
const METALS = [
  { name: 'Cesium (Cs)', phi: 2.1 },
  { name: 'Sodium (Na)', phi: 2.3 },
  { name: 'Zinc (Zn)', phi: 4.3 },
];

export function PhotoelectricSim() {
  const [wavelength, setWavelength] = useState(400); // nm
  const [metalIdx, setMetalIdx] = useState(0);
  const [intensity, setIntensity] = useState(60);

  const metal = METALS[metalIdx];
  const photonEv = 1240 / wavelength;
  const emits = photonEv > metal.phi;
  const kMax = emits ? photonEv - metal.phi : 0;
  const thresholdNm = 1240 / metal.phi;
  const color = wavelengthToRgb(wavelength);
  const electronCount = emits ? Math.max(1, Math.round(intensity / 20)) : 0;

  return (
    <SimLayout
      title="Photoelectric Effect"
      subtitle="Test how photon wavelength and work function control electron ejection in Einstein’s quantum model."
      bnHint="আলোর তরঙ্গদৈর্ঘ্য ও ধাতু বদলে ইলেকট্রন নির্গমন দেখো"
      formulaBarLeft="Kmax = hf − Φ₀ · E = hc / λ"
      formulaBarRight={emits ? 'ELECTRONS EMITTED' : 'NO EMISSION (E < Φ₀)'}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#0B1220" />
          {/* Metal Plate */}
          <rect x="260" y="50" width="26" height="180" rx="4" fill="#64748B" />
          <text x="273" y="252" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontFamily="monospace">
            {metal.name} (Φ₀={metal.phi} eV)
          </text>
          {/* Collector Plate */}
          <rect x="465" y="65" width="16" height="150" rx="3" fill="#334155" />
          {/* Incoming Photon waves */}
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M${60 + i * 10} ${88 + i * 44} Q ${110} ${74 + i * 44} 160 ${88 + i * 44} T 255 ${88 + i * 44}`}
              fill="none"
              stroke={color}
              strokeWidth="2.5"
              strokeOpacity={0.5 + intensity / 200}
            />
          ))}
          <text x="145" y="56" textAnchor="middle" fill={color} fontSize="12" fontFamily="monospace">
            Photon E = {photonEv.toFixed(2)} eV
          </text>
          {/* Emitted Electrons */}
          {Array.from({ length: electronCount }).map((_, i) => (
            <g key={i}>
              <circle
                cx={330 + ((i * 37) % 105)}
                cy={85 + i * 28}
                r="6"
                fill="#38BDF8"
              />
              <line
                x1={292}
                y1={85 + i * 28}
                x2={322 + ((i * 37) % 105)}
                y2={85 + i * 28}
                stroke="#38BDF8"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
            </g>
          ))}
          {!emits && (
            <text x="380" y="145" textAnchor="middle" fill="#FDE68A" fontSize="12" fontFamily="monospace">
              Need λ &lt; {thresholdNm.toFixed(0)} nm
            </text>
          )}
        </svg>
      }
      controls={
        <>
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-[#0B1220]">Metal Surface</p>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#E2E6EC]/70 p-1">
              {METALS.map((m, idx) => (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => setMetalIdx(idx)}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                    metalIdx === idx
                      ? 'bg-white text-[#0B1220] shadow-xs'
                      : 'text-[#475569] hover:text-[#0B1220]'
                  }`}
                >
                  {m.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
          <SimSlider
            id="photo-lambda"
            label="Light Wavelength (λ)"
            value={wavelength}
            valueDisplay={`${wavelength} nm`}
            min={200}
            max={700}
            step={5}
            minLabel="200 (UV)"
            midLabel="450 (Blue)"
            maxLabel="700 (Red)"
            accent="gold"
            onChange={setWavelength}
          />
          <SimSlider
            id="photo-int"
            label="Intensity"
            value={intensity}
            valueDisplay={`${intensity}%`}
            min={10}
            max={100}
            step={10}
            minLabel="10%"
            maxLabel="100%"
            onChange={setIntensity}
          />
        </>
      }
      readouts={[
        { label: 'Photon Energy (hf)', value: `${photonEv.toFixed(2)} eV` },
        { label: 'Max Kinetic Energy', value: `${kMax.toFixed(2)} eV` },
        { label: 'Stopping Potential (Vs)', value: `${kMax.toFixed(2)} V`, muted: true },
        { label: 'Threshold λ₀', value: `${thresholdNm.toFixed(0)} nm`, muted: true },
      ]}
      noteBn="আলোর তীব্রতা বাড়ালে ইলেকট্রনের সংখ্যা বাড়ে; তবে নির্গমন হতে হলে ফোটনের শক্তি কার্য-অপেক্ষকের চেয়ে বেশি হতে হবে।"
    />
  );
}

/* ── 8. Bohr Hydrogen Atom Transitions (Quantum) ── */
export function BohrAtomSim() {
  const [nInit, setNInit] = useState(3);
  const [nFinal, setNFinal] = useState(2);

  const validFinal = Math.min(nFinal, nInit - 1);
  const eInit = -13.6 / (nInit * nInit);
  const eFinal = -13.6 / (validFinal * validFinal);
  const deltaE = Math.abs(eInit - eFinal);
  const lambdaNm = 1240 / deltaE;
  const color = wavelengthToRgb(lambdaNm);
  const seriesName =
    validFinal === 1
      ? 'Lyman (UV)'
      : validFinal === 2
      ? 'Balmer (Visible)'
      : 'Paschen (IR)';

  const cx = 280;
  const cy = 140;

  return (
    <SimLayout
      title="Bohr Atom & Spectral Transitions"
      subtitle="Select initial and final electron orbits to compute photon energy, wavelength, and spectral series."
      bnHint="ইলেকট্রন লাফ দিলে কোন রঙের আলো বের হয় দেখো"
      formulaBarLeft="Eₙ = −13.6 / n² eV · ΔE = hc / λ"
      formulaBarRight={`${seriesName}`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#0B1220" />
          {[1, 2, 3, 4, 5].map((n) => {
            const r = 20 + n * 21;
            const active = n === nInit || n === validFinal;
            return (
              <g key={n}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke={active ? '#D99A26' : '#334155'}
                  strokeWidth={active ? 2 : 1}
                  strokeDasharray={active ? undefined : '3 4'}
                />
                <text
                  x={cx + r + 4}
                  y={cy + 4}
                  fill={active ? '#FDE68A' : '#64748B'}
                  fontSize="10"
                  fontFamily="monospace"
                >
                  n={n}
                </text>
              </g>
            );
          })}
          {/* Nucleus */}
          <circle cx={cx} cy={cy} r="9" fill="#EF4444" />
          <text x={cx} y={cy + 4} fill="#FFF" fontSize="10" textAnchor="middle" fontWeight="bold">
            +
          </text>
          {/* Transition arrow */}
          <line
            x1={cx}
            y1={cy - (20 + nInit * 21)}
            x2={cx}
            y2={cy - (20 + validFinal * 21) - 4}
            stroke={color}
            strokeWidth="3"
          />
          <circle cx={cx} cy={cy - (20 + validFinal * 21)} r="5" fill="#38BDF8" />
          {/* Emitted Photon */}
          <text x="16" y="30" fill={color} fontSize="12" fontFamily="monospace">
            Emitted λ = {lambdaNm.toFixed(0)} nm
          </text>
          <text x="16" y="50" fill="#CBD5E1" fontSize="11" fontFamily="monospace">
            n = {nInit} → n = {validFinal}
          </text>
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="bohr-ni"
            label="Initial Orbit (nᵢ)"
            value={nInit}
            valueDisplay={`n = ${nInit}`}
            min={2}
            max={5}
            step={1}
            minLabel="2"
            maxLabel="5"
            accent="gold"
            onChange={(val) => {
              setNInit(val);
              if (nFinal >= val) setNFinal(val - 1);
            }}
          />
          <SimSlider
            id="bohr-nf"
            label="Final Orbit (n_f)"
            value={validFinal}
            valueDisplay={`n = ${validFinal}`}
            min={1}
            max={Math.max(1, nInit - 1)}
            step={1}
            minLabel="1 (Lyman)"
            maxLabel={`${Math.max(1, nInit - 1)}`}
            onChange={setNFinal}
          />
        </>
      }
      readouts={[
        { label: 'Energy Released (ΔE)', value: `${deltaE.toFixed(2)} eV` },
        { label: 'Wavelength (λ)', value: `${lambdaNm.toFixed(1)} nm` },
        { label: 'Spectral Series', value: seriesName, muted: true },
        {
          label: 'Initial Energy Eᵢ',
          value: `${eInit.toFixed(2)} eV`,
          muted: true,
        },
      ]}
      noteBn="ইলেকট্রন উচ্চ কক্ষপথ থেকে n=2 এ নামলে দৃশ্যমান বামার (Balmer) বর্ণালি সৃষ্টি হয়।"
    />
  );
}

/* ── 9. Simple Pendulum SHM (Mechanics) ── */
export function SimplePendulumSim() {
  const [length, setLength] = useState(2.0); // m
  const [angleDeg, setAngleDeg] = useState(25); // deg
  const [playing, setPlaying] = useState(true);
  const [time, setTime] = useState(0);

  const g = 9.81;
  const omega = Math.sqrt(g / length);
  const period = 2 * Math.PI * Math.sqrt(length / g);
  const maxSpeed = omega * length * ((angleDeg * Math.PI) / 180);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setTime((t) => t + 0.03);
    }, 30);
    return () => window.clearInterval(id);
  }, [playing]);

  const theta = ((angleDeg * Math.PI) / 180) * Math.cos(omega * time);
  const pxLen = 85 + length * 32;
  const pivotX = 280;
  const pivotY = 26;
  const bobX = pivotX + pxLen * Math.sin(theta);
  const bobY = pivotY + pxLen * Math.cos(theta);

  return (
    <SimLayout
      title="Simple Pendulum & SHM"
      subtitle="Change pendulum length and release angle to observe how oscillation period responds—independent of bob mass."
      bnHint="সুতার দৈর্ঘ্য বদলে দোলনকাল পরিবর্তন দেখো"
      formulaBarLeft="T = 2π √(L / g) · g = 9.81 m/s²"
      formulaBarRight={`t = ${time.toFixed(2)} s`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          <line x1="210" y1={pivotY} x2="350" y2={pivotY} stroke="#0B1220" strokeWidth="4" />
          <line
            x1={pivotX}
            y1={pivotY}
            x2={pivotX}
            y2={pivotY + pxLen + 20}
            stroke="#CBD5E1"
            strokeDasharray="4 4"
          />
          {/* String */}
          <line
            x1={pivotX}
            y1={pivotY}
            x2={bobX}
            y2={bobY}
            stroke="#0B1220"
            strokeWidth="2.5"
          />
          {/* Bob */}
          <circle cx={bobX} cy={bobY} r="14" fill="#D99A26" stroke="#0B1220" strokeWidth="2.5" />
          <text x="16" y="264" fill="#475569" fontSize="12" fontFamily="monospace">
            θ(t) = {((theta * 180) / Math.PI).toFixed(1)}°
          </text>
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="pend-l"
            label="Pendulum Length (L)"
            value={length}
            valueDisplay={`${length.toFixed(1)} m`}
            min={0.5}
            max={3.5}
            step={0.1}
            minLabel="0.5 m"
            midLabel="2.0 m"
            maxLabel="3.5 m"
            accent="gold"
            onChange={setLength}
          />
          <SimSlider
            id="pend-a"
            label="Release Angle (θ₀)"
            value={angleDeg}
            valueDisplay={`${angleDeg}°`}
            min={5}
            max={45}
            minLabel="5°"
            maxLabel="45°"
            onChange={setAngleDeg}
          />
        </>
      }
      readouts={[
        { label: 'Time Period (T)', value: `${period.toFixed(2)} s` },
        { label: 'Frequency (f)', value: `${(1 / period).toFixed(2)} Hz` },
        { label: 'Max Speed (v_max)', value: `${maxSpeed.toFixed(2)} m/s`, muted: true },
        { label: 'Angular Freq (ω)', value: `${omega.toFixed(2)} rad/s`, muted: true },
      ]}
      footerActions={
        <>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1220] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E293B]"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => setTime(0)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </>
      }
      noteBn="সরল দোলকের দোলনকাল ভরের ওপর নির্ভর করে না—শুধু দৈর্ঘ্য (L) ও অভিকর্ষজ ত্বরণের (g) ওপর নির্ভরশীল।"
    />
  );
}
