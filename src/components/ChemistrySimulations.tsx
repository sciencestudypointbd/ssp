import { useEffect, useState } from 'react';
import { SimLayout, SimSlider } from './InteractiveSimulations';

/* ── 1. Boyle's Law & Gas Compression ── */
export function BoylesLawSim() {
  const [volume, setVolume] = useState(50); // L (scaled visual)
  const [tempK, setTempK] = useState(300); // K

  // Ideal gas with nR = 0.25 => P = nRT / V
  const pressure = (0.25 * tempK) / volume;
  const pistonY = 48 + ((100 - volume) / 80) * 145;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const interval = Math.max(25, Math.round(90 - (tempK - 200) / 5));
    const id = window.setInterval(() => setTick((t) => t + 1), interval);
    return () => window.clearInterval(id);
  }, [tempK]);

  return (
    <SimLayout
      title="Boyle’s Law & Gas Pressure"
      subtitle="Compress the cylinder or change gas temperature to observe how pressure and particle collisions respond."
      bnHint="আয়তন ও তাপমাত্রা বদলে গ্যাসের চাপ দেখো"
      formulaBarLeft="P₁V₁ = P₂V₂ (at constant T) · PV = nRT"
      formulaBarRight={`P = ${pressure.toFixed(2)} atm`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          {/* Cylinder */}
          <rect
            x="190"
            y="40"
            width="180"
            height="205"
            rx="6"
            fill="#FFFFFF"
            stroke="#0B1220"
            strokeWidth="3"
          />
          {/* Gas chamber fill */}
          <rect
            x="192"
            y={pistonY}
            width="176"
            height={243 - pistonY}
            fill="#DBEAFE"
            fillOpacity={Math.min(0.85, 0.22 + pressure / 5)}
          />
          {/* Moving piston head */}
          <rect x="184" y={pistonY - 14} width="192" height="14" rx="3" fill="#0B1220" />
          <line x1="280" y1="8" x2="280" y2={pistonY - 14} stroke="#475569" strokeWidth="8" />
          {/* Gas particles */}
          {Array.from({ length: 14 }).map((_, i) => {
            const chamberH = Math.max(24, 232 - pistonY);
            const x = 204 + ((i * 37 + tick * (i % 3 + 2)) % 150);
            const y = pistonY + 10 + ((i * 29 + tick * (i % 2 + 2)) % Math.max(12, chamberH - 16));
            return <circle key={i} cx={x} cy={y} r="4.5" fill="#D99A26" stroke="#0B1220" strokeWidth="0.8" />;
          })}
          {/* Pressure gauge indicator */}
          <text x="400" y="120" fill="#475569" fontSize="12" fontFamily="monospace">
            P = {pressure.toFixed(2)} atm
          </text>
          <text x="400" y="142" fill="#475569" fontSize="12" fontFamily="monospace">
            V = {volume} L
          </text>
          <text x="400" y="164" fill="#475569" fontSize="12" fontFamily="monospace">
            T = {tempK} K
          </text>
          <text x="280" y="266" textAnchor="middle" fill="#475569" fontSize="11" fontFamily="monospace">
            PV = {(pressure * volume).toFixed(1)} L·atm
          </text>
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="gas-v"
            label="Gas Volume (V)"
            value={volume}
            valueDisplay={`${volume} L`}
            min={20}
            max={100}
            minLabel="20 L (High P)"
            maxLabel="100 L (Low P)"
            accent="gold"
            onChange={setVolume}
          />
          <SimSlider
            id="gas-t"
            label="Temperature (T)"
            value={tempK}
            valueDisplay={`${tempK} K (${tempK - 273}°C)`}
            min={200}
            max={500}
            step={10}
            minLabel="200 K"
            maxLabel="500 K"
            onChange={setTempK}
          />
        </>
      }
      readouts={[
        { label: 'Gas Pressure (P)', value: `${pressure.toFixed(2)} atm` },
        { label: 'Volume (V)', value: `${volume} L` },
        { label: 'PV Product', value: `${(pressure * volume).toFixed(1)} L·atm`, muted: true },
        { label: 'Temperature (T)', value: `${tempK} K`, muted: true },
      ]}
      noteBn="স্থির তাপমাত্রায় গ্যাসের আয়তন কমালে অণুগুলোর সংঘর্ষ বেড়ে যায়, তাই চাপ (P) ব্যস্তানুপাতে বৃদ্ধি পায়।"
    />
  );
}

/* ── 2. pH Scale & Acid-Base Indicator ── */
function getPhColor(ph: number): string {
  if (ph <= 2) return '#DC2626';
  if (ph <= 4) return '#F97316';
  if (ph <= 5.5) return '#F59E0B';
  if (ph <= 6.5) return '#EAB308';
  if (ph <= 7.5) return '#22C55E';
  if (ph <= 9) return '#14B8A6';
  if (ph <= 11) return '#0EA5E9';
  return '#4F46E5';
}

function getPhLabel(ph: number): string {
  if (ph < 3) return 'Strong Acid (তীব্র এসিড)';
  if (ph < 6.5) return 'Weak Acid (দুর্বল এসিড)';
  if (ph <= 7.5) return 'Neutral (নিরপেক্ষ)';
  if (ph <= 11) return 'Weak Base (দুর্বল ক্ষার)';
  return 'Strong Base (তীব্র ক্ষার)';
}

export function PhScaleSim() {
  const [ph, setPh] = useState(7.0);
  const color = getPhColor(ph);
  const pOH = 14 - ph;

  return (
    <SimLayout
      title="pH Scale & Acid-Base Indicator"
      subtitle="Slide along the pH scale to inspect solution color, litmus behavior, and hydrogen vs hydroxide concentrations."
      bnHint="pH মান বদলে দ্রবণের অম্লত্ব ও ক্ষারত্ব দেখো"
      formulaBarLeft="pH = −log₁₀[H⁺] · pH + pOH = 14"
      formulaBarRight={`pH = ${ph.toFixed(1)}`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          {/* Spectrum Bar */}
          {Array.from({ length: 15 }).map((_, i) => (
            <rect
              key={i}
              x={55 + i * 30}
              y={32}
              width={29}
              height={26}
              rx="3"
              fill={getPhColor(i)}
            />
          ))}
          {Array.from({ length: 15 }).map((_, i) => (
            <text
              key={`lbl-${i}`}
              x={69 + i * 30}
              y={74}
              textAnchor="middle"
              fill="#475569"
              fontSize="10"
              fontFamily="monospace"
            >
              {i}
            </text>
          ))}
          {/* Pointer triangle */}
          <polygon
            points={`${69 + ph * 30},28 ${63 + ph * 30},16 ${75 + ph * 30},16`}
            fill="#0B1220"
          />
          {/* Beaker */}
          <path
            d="M210,108 L210,230 Q210,242 222,242 L338,242 Q350,242 350,230 L350,108"
            fill="#FFFFFF"
            stroke="#0B1220"
            strokeWidth="3"
          />
          {/* Liquid */}
          <path
            d="M213,152 L213,229 Q213,239 223,239 L337,239 Q347,239 347,229 L347,152 Z"
            fill={color}
            fillOpacity="0.85"
          />
          {/* Litmus strip */}
          <rect
            x="270"
            y="96"
            width="20"
            height="92"
            rx="2"
            fill={ph < 6.5 ? '#EF4444' : ph > 7.5 ? '#2563EB' : '#F1F5F9'}
            stroke="#0B1220"
            strokeWidth="1.2"
          />
          <text x="280" y="210" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700" fontFamily="monospace">
            pH {ph.toFixed(1)}
          </text>
          <text x="280" y="266" textAnchor="middle" fill="#0B1220" fontSize="12" fontWeight="600">
            {getPhLabel(ph)}
          </text>
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="ph-val"
            label="Solution pH"
            value={ph}
            valueDisplay={ph.toFixed(1)}
            min={0}
            max={14}
            step={0.5}
            minLabel="0 (Acid)"
            midLabel="7 (Water)"
            maxLabel="14 (Base)"
            accent="gold"
            onChange={setPh}
          />
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Lemon (2.0)', val: 2 },
              { label: 'Water (7.0)', val: 7 },
              { label: 'Soap (10.0)', val: 10 },
              { label: 'NaOH (13.0)', val: 13 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setPh(p.val)}
                className="rounded-md border border-[#E2E6EC] bg-[#F8F9FB] px-2.5 py-1.5 text-xs font-medium text-[#0B1220] hover:border-[#0B1220]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </>
      }
      readouts={[
        { label: 'Classification', value: ph < 7 ? 'Acidic' : ph > 7 ? 'Basic' : 'Neutral' },
        { label: '[H⁺] Concentration', value: `10⁻${ph.toFixed(1)} M` },
        { label: '[OH⁻] Concentration', value: `10⁻${pOH.toFixed(1)} M`, muted: true },
        { label: 'Litmus Strip', value: ph < 6.5 ? 'Red' : ph > 7.5 ? 'Blue' : 'Unchanged', muted: true },
      ]}
      noteBn="pH ৭-এর কম হলে দ্রবণ অম্লীয় (H⁺ বেশি), ৭ হলে নিরপেক্ষ এবং ৭-এর বেশি হলে ক্ষারীয় (OH⁻ বেশি)।"
    />
  );
}

/* ── 3. Chemical Bonding Visualizer (Ionic vs Covalent) ── */
export function ChemicalBondSim() {
  const [bondType, setBondType] = useState<'ionic' | 'covalent'>('ionic');
  const [progress, setProgress] = useState(50);

  const shift = (progress / 100) * 58;

  return (
    <SimLayout
      title="Chemical Bonding Visualizer"
      subtitle="Compare electron transfer in ionic NaCl with electron sharing in covalent H₂O step by step."
      bnHint="আয়নিক ও সমযোজী বন্ধন কীভাবে হয় দেখো"
      formulaBarLeft={
        bondType === 'ionic'
          ? 'Na + Cl → Na⁺Cl⁻ (Electron Transfer)'
          : '2H + O → H₂O (Shared Electron Pair)'
      }
      formulaBarRight={`${progress}% Formed`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#0B1220" />
          {bondType === 'ionic' ? (
            <>
              {/* Na atom */}
              <circle cx={190 + shift * 0.25} cy="140" r="56" fill="none" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle cx={190 + shift * 0.25} cy="140" r="24" fill="#0284C7" />
              <text x={190 + shift * 0.25} y="145" textAnchor="middle" fill="#FFF" fontSize="14" fontWeight="700">
                {progress > 75 ? 'Na⁺' : 'Na'}
              </text>
              {/* Cl atom */}
              <circle cx={370 - shift * 0.25} cy="140" r="64" fill="none" stroke="#D99A26" strokeWidth="1.5" />
              <circle cx={370 - shift * 0.25} cy="140" r="26" fill="#B45309" />
              <text x={370 - shift * 0.25} y="145" textAnchor="middle" fill="#FFF" fontSize="14" fontWeight="700">
                {progress > 75 ? 'Cl⁻' : 'Cl'}
              </text>
              {/* Transferred Electron */}
              <circle cx={246 + shift * 1.1} cy="140" r="7" fill="#FDE68A" stroke="#FFF" strokeWidth="1.2" />
              <text x="280" y="246" textAnchor="middle" fill="#CBD5E1" fontSize="12" fontFamily="monospace">
                {progress > 75
                  ? 'Electrostatic Attraction Holds Na⁺ and Cl⁻ Together'
                  : 'Outer e⁻ from Sodium Transfers to Chlorine'}
              </text>
            </>
          ) : (
            <>
              {/* Oxygen */}
              <circle cx="280" cy="140" r="66" fill="none" stroke="#D99A26" strokeWidth="2" />
              <circle cx="280" cy="140" r="28" fill="#B45309" />
              <text x="280" y="145" textAnchor="middle" fill="#FFF" fontSize="16" fontWeight="700">O</text>
              {/* Left H */}
              <circle cx={165 + shift * 0.85} cy="140" r="36" fill="none" stroke="#38BDF8" strokeWidth="2" />
              <circle cx={165 + shift * 0.85} cy="140" r="18" fill="#0284C7" />
              <text x={165 + shift * 0.85} y="145" textAnchor="middle" fill="#FFF" fontSize="13" fontWeight="700">H</text>
              {/* Right H */}
              <circle cx={395 - shift * 0.85} cy="140" r="36" fill="none" stroke="#38BDF8" strokeWidth="2" />
              <circle cx={395 - shift * 0.85} cy="140" r="18" fill="#0284C7" />
              <text x={395 - shift * 0.85} y="145" textAnchor="middle" fill="#FFF" fontSize="13" fontWeight="700">H</text>
              {/* Shared electron pairs */}
              {progress > 65 && (
                <>
                  <circle cx="222" cy="134" r="4.5" fill="#FDE68A" />
                  <circle cx="222" cy="146" r="4.5" fill="#38BDF8" />
                  <circle cx="338" cy="134" r="4.5" fill="#FDE68A" />
                  <circle cx="338" cy="146" r="4.5" fill="#38BDF8" />
                </>
              )}
              <text x="280" y="246" textAnchor="middle" fill="#CBD5E1" fontSize="12" fontFamily="monospace">
                {progress > 65
                  ? 'Shared Electron Pairs Satisfy Octet & Duplet'
                  : 'Hydrogen Atoms Approach Oxygen to Share Electrons'}
              </text>
            </>
          )}
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#E2E6EC]/70 p-1">
            {(['ionic', 'covalent'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setBondType(t)}
                className={`rounded-md py-1.5 text-xs font-semibold capitalize ${
                  bondType === t
                    ? 'bg-white text-[#0B1220] shadow-xs'
                    : 'text-[#475569] hover:text-[#0B1220]'
                }`}
              >
                {t === 'ionic' ? 'Ionic (NaCl)' : 'Covalent (H₂O)'}
              </button>
            ))}
          </div>
          <SimSlider
            id="bond-prog"
            label="Bond Formation Step"
            value={progress}
            valueDisplay={`${progress}%`}
            min={0}
            max={100}
            minLabel="Separate Atoms"
            maxLabel="Bonded Molecule"
            accent="gold"
            onChange={setProgress}
          />
        </>
      }
      readouts={[
        { label: 'Bond Type', value: bondType === 'ionic' ? 'Ionic Bond' : 'Covalent Bond' },
        { label: 'Example Formula', value: bondType === 'ionic' ? 'NaCl' : 'H₂O' },
        { label: 'Mechanism', value: bondType === 'ionic' ? 'e⁻ Transfer' : 'e⁻ Sharing', muted: true },
        { label: 'Melting Point', value: bondType === 'ionic' ? 'High (~801°C)' : 'Low (0°C)', muted: true },
      ]}
      noteBn="ধাতু ও অধাতুর মধ্যে ইলেকট্রন আদান-প্রদানে আয়নিক বন্ধন এবং অধাতু-অধাতুতে শেয়ারের মাধ্যমে সমযোজী বন্ধন হয়।"
    />
  );
}

/* ── 4. Reaction Rate & Activation Energy ── */
export function ReactionRateSim() {
  const [tempC, setTempC] = useState(40);
  const [conc, setConc] = useState(1.5);
  const [catalyst, setCatalyst] = useState(false);

  const ea = catalyst ? 45 : 75; // kJ/mol
  const rateFactor = conc * Math.exp((tempC - 25) / 25) * (catalyst ? 2.4 : 1.0);
  const peakY = catalyst ? 120 : 62;

  return (
    <SimLayout
      title="Reaction Rate & Catalyst Effect"
      subtitle="Increase temperature, reactant concentration, or add a catalyst to lower activation energy and speed up collisions."
      bnHint="তাপমাত্রা ও প্রভাবক কীভাবে বিক্রিয়ার হার বাড়ায় দেখো"
      formulaBarLeft="Rate ∝ [Conc] · e^(−Ea / RT)"
      formulaBarRight={`Ea = ${ea} kJ/mol`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          {/* Axes */}
          <line x1="65" y1="230" x2="510" y2="230" stroke="#334155" strokeWidth="1.5" />
          <line x1="65" y1="28" x2="65" y2="230" stroke="#334155" strokeWidth="1.5" />
          {/* Uncatalyzed curve */}
          <path
            d="M80,175 C160,175 180,62 280,62 C380,62 390,202 490,202"
            fill="none"
            stroke="#94A3B8"
            strokeWidth="2.5"
            strokeDasharray="6 4"
          />
          {/* Active curve */}
          <path
            d={`M80,175 C160,175 180,${peakY} 280,${peakY} C380,${peakY} 390,202 490,202`}
            fill="none"
            stroke={catalyst ? '#D99A26' : '#0B1220'}
            strokeWidth="3.2"
          />
          {/* Ea arrow */}
          <line x1="280" y1="175" x2="280" y2={peakY + 4} stroke="#DC2626" strokeWidth="2" />
          <text x="292" y={(175 + peakY) / 2} fill="#DC2626" fontSize="12" fontWeight="600" fontFamily="monospace">
            Ea = {ea} kJ
          </text>
          <text x="90" y="166" fill="#0B1220" fontSize="11" fontFamily="monospace">Reactants</text>
          <text x="415" y="194" fill="#0B1220" fontSize="11" fontFamily="monospace">Products</text>
          <text x="285" y="258" textAnchor="middle" fill="#475569" fontSize="11" fontFamily="monospace">
            Reaction Coordinate (Progress →)
          </text>
        </svg>
      }
      controls={
        <>
          <SimSlider
            id="rxn-t"
            label="Temperature"
            value={tempC}
            valueDisplay={`${tempC} °C`}
            min={15}
            max={95}
            minLabel="15°C"
            maxLabel="95°C"
            accent="gold"
            onChange={setTempC}
          />
          <SimSlider
            id="rxn-c"
            label="Concentration"
            value={conc}
            valueDisplay={`${conc.toFixed(1)} M`}
            min={0.5}
            max={3.0}
            step={0.1}
            minLabel="0.5 M"
            maxLabel="3.0 M"
            onChange={setConc}
          />
          <button
            type="button"
            onClick={() => setCatalyst((c) => !c)}
            className={`w-full rounded-md px-4 py-2.5 text-sm font-medium border transition-colors ${
              catalyst
                ? 'bg-[#0B1220] text-white border-[#0B1220]'
                : 'bg-white text-[#0B1220] border-[#CBD5E1] hover:bg-[#F8F9FB]'
            }`}
          >
            {catalyst ? 'Catalyst Active (ON)' : 'Add Catalyst (OFF)'}
          </button>
        </>
      }
      readouts={[
        { label: 'Relative Rate', value: `${rateFactor.toFixed(2)}×` },
        { label: 'Activation Energy (Ea)', value: `${ea} kJ/mol` },
        { label: 'Catalyst State', value: catalyst ? 'Present (Lower Ea)' : 'None', muted: true },
      ]}
      noteBn="প্রভাবক (Catalyst) নিজে ব্যয়িত না হয়ে সক্রিয়ণ শক্তির (Ea) পাহাড় নিচু করে দেয়, ফলে বিক্রিয়া দ্রুত হয়।"
    />
  );
}

/* ── 5. Acid-Base Titration Curve ── */
export function TitrationCurveSim() {
  const [volBase, setVolBase] = useState(25); // mL NaOH added to 25 mL 0.1M HCl

  const calcPh = (v: number) => {
    if (v < 25) {
      const hConc = ((25 - v) * 0.1) / (25 + v);
      return Math.max(1.0, -Math.log10(Math.max(hConc, 1e-7)));
    }
    if (v === 25) return 7.0;
    const ohConc = ((v - 25) * 0.1) / (25 + v);
    return Math.min(13.0, 14 + Math.log10(Math.max(ohConc, 1e-7)));
  };

  const currentPh = calcPh(volBase);
  const isPink = currentPh >= 8.2;

  const curvePoints: string[] = [];
  for (let v = 0; v <= 50; v += 0.5) {
    const px = 65 + (v / 50) * 425;
    const py = 225 - (calcPh(v) / 14) * 185;
    curvePoints.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }

  const markerX = 65 + (volBase / 50) * 425;
  const markerY = 225 - (currentPh / 14) * 185;

  return (
    <SimLayout
      title="Acid-Base Titration Curve"
      subtitle="Add 0.1 M NaOH to 25 mL HCl and track the sharp jump at the equivalence point and phenolphthalein color shift."
      bnHint="ক্ষার যোগ করে প্রশমন বিন্দু (pH 7) খুঁজে বের করো"
      formulaBarLeft="HCl + NaOH → NaCl + H₂O · V₁S₁ = V₂S₂"
      formulaBarRight={`pH = ${currentPh.toFixed(2)}`}
      stage={
        <svg viewBox="0 0 560 280" className="w-full h-[270px] sm:h-[290px]">
          <rect x="0" y="0" width="560" height="280" fill="#F8FAFC" />
          {/* Grid */}
          <line x1="65" y1="225" x2="495" y2="225" stroke="#334155" strokeWidth="1.5" />
          <line x1="65" y1="35" x2="65" y2="225" stroke="#334155" strokeWidth="1.5" />
          {/* Equivalence guide */}
          <line x1={65 + 212.5} y1="35" x2={65 + 212.5} y2="225" stroke="#D99A26" strokeDasharray="4 4" />
          <line x1="65" y1={225 - (7 / 14) * 185} x2="495" y2={225 - (7 / 14) * 185} stroke="#CBD5E1" strokeDasharray="4 4" />
          {/* Curve */}
          <polyline fill="none" stroke="#0B1220" strokeWidth="2.8" points={curvePoints.join(' ')} />
          {/* Active Point */}
          <circle cx={markerX} cy={markerY} r="7" fill={isPink ? '#EC4899' : '#0284C7'} stroke="#FFFFFF" strokeWidth="2" />
          {/* Mini flask indicator badge */}
          <circle cx="430" cy="80" r="26" fill={isPink ? '#F9A8D4' : '#E0F2FE'} stroke="#0B1220" strokeWidth="2" />
          <text x="430" y="84" textAnchor="middle" fill="#0B1220" fontSize="9" fontWeight="600" fontFamily="monospace">
            {isPink ? 'PINK' : 'CLEAR'}
          </text>
          <text x="280" y="256" textAnchor="middle" fill="#475569" fontSize="11" fontFamily="monospace">
            Added NaOH Volume (mL) · Equivalence at 25 mL
          </text>
        </svg>
      }
      controls={
        <SimSlider
          id="tit-vol"
          label="Added Base (0.1M NaOH)"
          value={volBase}
          valueDisplay={`${volBase.toFixed(1)} mL`}
          min={0}
          max={50}
          step={0.5}
          minLabel="0 mL"
          midLabel="25 mL (Eq)"
          maxLabel="50 mL"
          accent="gold"
          onChange={setVolBase}
        />
      }
      readouts={[
        { label: 'Current Solution pH', value: currentPh.toFixed(2) },
        { label: 'Equivalence Volume', value: '25.0 mL', muted: true },
        {
          label: 'Phenolphthalein Color',
          value: isPink ? 'Light Pink / Magenta' : 'Colorless',
          muted: true,
        },
        {
          label: 'Stage',
          value:
            volBase < 25
              ? 'Excess Acid'
              : volBase === 25
              ? 'Equivalence Point'
              : 'Excess Base',
        },
      ]}
      noteBn="তীব্র এসিড ও তীব্র ক্ষারের টাইট্রেশনে ২৫ mL বিন্দুতে (তুল্যাংক বিন্দু) pH হঠাৎ করে ৪ থেকে ১০-এ লাফ দেয়।"
    />
  );
}
