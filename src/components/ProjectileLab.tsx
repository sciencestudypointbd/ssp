import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

const G = 9.81;

export function ProjectileLab() {
  const [velocity, setVelocity] = useState(24);
  const [angle, setAngle] = useState(45);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number | null>(null);

  const metrics = useMemo(() => {
    const rad = (angle * Math.PI) / 180;
    const vx = velocity * Math.cos(rad);
    const vy = velocity * Math.sin(rad);
    const totalTime = (2 * vy) / G;
    const maxHeight = (vy * vy) / (2 * G);
    const range = (velocity * velocity * Math.sin(2 * rad)) / G;
    return { vx, vy, totalTime, maxHeight, range };
  }, [velocity, angle]);

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastRef.current === null) {
        lastRef.current = now;
      }
      const dt = (now - lastRef.current) / 1000;
      lastRef.current = now;

      setElapsed((prev) => {
        const next = prev + dt;
        if (next >= metrics.totalTime) {
          setIsPlaying(false);
          return metrics.totalTime;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, metrics.totalTime]);

  const handleParamChange = (setter: (v: number) => void, value: number) => {
    setIsPlaying(false);
    setElapsed(0);
    setter(value);
  };

  const handlePlayToggle = () => {
    if (elapsed >= metrics.totalTime) {
      setElapsed(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setElapsed(0);
  };

  // Fixed world coordinate bounds so comparing angles visually makes instant sense
  const worldMaxX = 110; // meters
  const worldMaxY = 55; // meters
  const svgW = 640;
  const svgH = 290;
  const padL = 48;
  const padR = 24;
  const padT = 24;
  const padB = 38;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const toX = (x: number) => padL + (x / worldMaxX) * plotW;
  const toY = (y: number) => padT + plotH - (y / worldMaxY) * plotH;

  const pathPoints = useMemo(() => {
    const steps = 60;
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * metrics.totalTime;
      const x = metrics.vx * t;
      const y = Math.max(0, metrics.vy * t - 0.5 * G * t * t);
      pts.push(`${toX(x).toFixed(1)},${toY(y).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [metrics]);

  const currentX = metrics.vx * elapsed;
  const currentY = Math.max(0, metrics.vy * elapsed - 0.5 * G * elapsed * elapsed);
  const peakX = metrics.range / 2;

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#A66E12]">
            Interactive Concept Lab · HSC &amp; SSC Physics
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0B1220] text-balance">
            Visualize Projectile Motion
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">
            Adjust launch speed and angle to see how range, peak height, and flight time respond in real time—no memorization required.
          </p>
        </div>
        <p className="font-bn text-sm text-[#475569]">
          প্রাসের গতি বুঝতে বেগ ও কোণ পরিবর্তন করে দেখো
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
        {/* Left: SVG Plot Stage */}
        <div className="lg:col-span-8 rounded-xl border border-[#E2E6EC] bg-white p-4 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2E6EC]/70 text-xs text-[#475569]">
            <span className="font-mono-num">
              R = (v₀² sin 2θ) / g · g = 9.81 m/s²
            </span>
            <span className="font-mono-num text-[#0B1220]">
              t = {elapsed.toFixed(2)} s / {metrics.totalTime.toFixed(2)} s
            </span>
          </div>

          <div className="mt-4 w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="h-auto w-full"
              role="img"
              aria-label="Interactive projectile motion trajectory graph"
            >
              {/* Grid lines */}
              {[0, 20, 40, 60, 80, 100].map((gx) => (
                <g key={`gx-${gx}`}>
                  <line
                    x1={toX(gx)}
                    y1={padT}
                    x2={toX(gx)}
                    y2={padT + plotH}
                    stroke="#E2E6EC"
                    strokeDasharray="3 4"
                  />
                  <text
                    x={toX(gx)}
                    y={padT + plotH + 18}
                    textAnchor="middle"
                    fill="#64748B"
                    fontSize="11"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {gx}m
                  </text>
                </g>
              ))}
              {[0, 10, 20, 30, 40, 50].map((gy) => (
                <g key={`gy-${gy}`}>
                  <line
                    x1={padL}
                    y1={toY(gy)}
                    x2={padL + plotW}
                    y2={toY(gy)}
                    stroke="#E2E6EC"
                    strokeDasharray={gy === 0 ? undefined : '3 4'}
                  />
                  <text
                    x={padL - 10}
                    y={toY(gy) + 4}
                    textAnchor="end"
                    fill="#64748B"
                    fontSize="11"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {gy}
                  </text>
                </g>
              ))}

              {/* Axes */}
              <line
                x1={padL}
                y1={padT}
                x2={padL}
                y2={padT + plotH}
                stroke="#334155"
                strokeWidth="1.5"
              />
              <line
                x1={padL}
                y1={padT + plotH}
                x2={padL + plotW}
                y2={padT + plotH}
                stroke="#334155"
                strokeWidth="1.5"
              />

              {/* Peak height guide */}
              <line
                x1={toX(peakX)}
                y1={toY(0)}
                x2={toX(peakX)}
                y2={toY(metrics.maxHeight)}
                stroke="#D99A26"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={toX(peakX)}
                y={Math.max(padT + 10, toY(metrics.maxHeight) - 8)}
                textAnchor="middle"
                fill="#A66E12"
                fontSize="11"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                H = {metrics.maxHeight.toFixed(1)}m
              </text>

              {/* Full trajectory curve */}
              <polyline
                fill="none"
                stroke="#0B1220"
                strokeWidth="2.5"
                strokeLinecap="round"
                points={pathPoints}
              />

              {/* Launch angle indicator arc */}
              <line
                x1={toX(0)}
                y1={toY(0)}
                x2={toX(0) + Math.cos((angle * Math.PI) / 180) * 44}
                y2={toY(0) - Math.sin((angle * Math.PI) / 180) * 44}
                stroke="#D99A26"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Moving projectile marker */}
              <circle
                cx={toX(Math.min(worldMaxX, currentX))}
                cy={toY(Math.min(worldMaxY, currentY))}
                r="7"
                fill="#D99A26"
                stroke="#0B1220"
                strokeWidth="2"
              />
              {/* Landing range marker */}
              {metrics.range <= worldMaxX && (
                <circle
                  cx={toX(metrics.range)}
                  cy={toY(0)}
                  r="4"
                  fill="#0B1220"
                />
              )}

              {/* Axis labels */}
              <text
                x={padL + plotW / 2}
                y={svgH - 4}
                textAnchor="middle"
                fill="#475569"
                fontSize="11"
              >
                Horizontal Range x (meters)
              </text>
              <text
                x={14}
                y={padT + plotH / 2}
                textAnchor="middle"
                fill="#475569"
                fontSize="11"
                transform={`rotate(-90 14 ${padT + plotH / 2})`}
              >
                Height y (m)
              </text>
            </svg>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E6EC]/70">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePlayToggle}
                className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B] transition-colors"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    {elapsed >= metrics.totalTime && elapsed > 0
                      ? 'Replay'
                      : 'Launch'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-md border border-[#E2E6EC] bg-white px-4 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB] transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>
            <p className="font-bn text-xs text-[#475569]">
              {angle === 45
                ? '৪৫° কোণে আনুভূমিক পাল্লা (Range) সর্বোচ্চ হয়।'
                : 'পরীক্ষা করে দেখো: ৪৫° কোণে আনুভূমিক পাল্লা সর্বোচ্চ হবে।'}
            </p>
          </div>
        </div>

        {/* Right: Controls & Readouts */}
        <div className="lg:col-span-4 rounded-xl border border-[#E2E6EC] bg-white p-6 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label
                  htmlFor="velocity-slider"
                  className="text-sm font-medium text-[#0B1220]"
                >
                  Initial Velocity (v₀)
                </label>
                <span className="font-mono-num text-sm font-semibold text-[#0B1220]">
                  {velocity} m/s
                </span>
              </div>
              <input
                id="velocity-slider"
                type="range"
                min={10}
                max={32}
                step={1}
                value={velocity}
                onChange={(e) =>
                  handleParamChange(setVelocity, Number(e.target.value))
                }
                className="w-full accent-[#0B1220] cursor-pointer"
              />
              <div className="mt-1 flex justify-between text-[11px] text-[#64748B] font-mono-num">
                <span>10 m/s</span>
                <span>32 m/s</span>
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label
                  htmlFor="angle-slider"
                  className="text-sm font-medium text-[#0B1220]"
                >
                  Launch Angle (θ)
                </label>
                <span className="font-mono-num text-sm font-semibold text-[#0B1220]">
                  {angle}°
                </span>
              </div>
              <input
                id="angle-slider"
                type="range"
                min={15}
                max={75}
                step={1}
                value={angle}
                onChange={(e) =>
                  handleParamChange(setAngle, Number(e.target.value))
                }
                className="w-full accent-[#D99A26] cursor-pointer"
              />
              <div className="mt-1 flex justify-between text-[11px] text-[#64748B] font-mono-num">
                <span>15°</span>
                <span>45° (Max R)</span>
                <span>75°</span>
              </div>
            </div>
          </div>

          <div className="border-t border-[#E2E6EC] pt-5 space-y-3">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-[#475569]">Horizontal Range (R)</span>
              <span className="font-mono-num font-semibold text-[#0B1220]">
                {metrics.range.toFixed(2)} m
              </span>
            </div>
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-[#475569]">Maximum Height (H)</span>
              <span className="font-mono-num font-semibold text-[#0B1220]">
                {metrics.maxHeight.toFixed(2)} m
              </span>
            </div>
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-[#475569]">Total Flight Time (T)</span>
              <span className="font-mono-num font-semibold text-[#0B1220]">
                {metrics.totalTime.toFixed(2)} s
              </span>
            </div>
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-[#475569]">Horizontal Component (vₓ)</span>
              <span className="font-mono-num text-[#475569]">
                {metrics.vx.toFixed(2)} m/s
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
