import { ArrowLeftRight } from 'lucide-react';
import { useState } from 'react';

type BaseKey = 'dec' | 'bin' | 'oct' | 'hex';

const BASE_META: { key: BaseKey; label: string; radix: number; placeholder: string }[] = [
  { key: 'dec', label: 'Decimal (Base 10)', radix: 10, placeholder: 'e.g. 42' },
  { key: 'bin', label: 'Binary (Base 2)', radix: 2, placeholder: 'e.g. 101010' },
  { key: 'oct', label: 'Octal (Base 8)', radix: 8, placeholder: 'e.g. 52' },
  { key: 'hex', label: 'Hexadecimal (Base 16)', radix: 16, placeholder: 'e.g. 2A' },
];

const VALIDATORS: Record<BaseKey, RegExp> = {
  dec: /^[0-9]*$/,
  bin: /^[01]*$/,
  oct: /^[0-7]*$/,
  hex: /^[0-9a-fA-F]*$/,
};

export function NumberConverter() {
  const [sourceBase, setSourceBase] = useState<BaseKey>('dec');
  const [rawInput, setRawInput] = useState('42');
  const [error, setError] = useState<string | null>(null);

  const handleInput = (value: string, base: BaseKey) => {
    const trimmed = value.trim();
    if (trimmed === '') {
      setRawInput('');
      setError(null);
      return;
    }
    if (!VALIDATORS[base].test(trimmed)) {
      const radix = BASE_META.find((b) => b.key === base)!.radix;
      setError(`Enter valid Base ${radix} digits only.`);
      return;
    }
    setError(null);
    setRawInput(trimmed.toUpperCase());
  };

  const handleBaseChange = (nextBase: BaseKey) => {
    if (rawInput) {
      const currentRadix = BASE_META.find((b) => b.key === sourceBase)!.radix;
      const nextRadix = BASE_META.find((b) => b.key === nextBase)!.radix;
      const parsed = parseInt(rawInput, currentRadix);
      if (!Number.isNaN(parsed)) {
        setRawInput(parsed.toString(nextRadix).toUpperCase());
      }
    }
    setSourceBase(nextBase);
    setError(null);
  };

  const numericValue =
    rawInput === ''
      ? null
      : parseInt(rawInput, BASE_META.find((b) => b.key === sourceBase)!.radix);

  const isSafe = numericValue !== null && !Number.isNaN(numericValue) && numericValue <= Number.MAX_SAFE_INTEGER;

  return (
    <div className="rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-[#E2E6EC]">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#A66E12]">
            Interactive ICT Tool · HSC &amp; Undergraduate
          </p>
          <h3 className="mt-1 font-display text-2xl font-semibold text-[#0B1220]">
            Number System Converter
          </h3>
        </div>
        <p className="font-bn text-sm text-[#475569]">
          দশমিক, বাইনারি, অক্টাল ও হেক্সাডেসিমাল রূপান্তর
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium text-[#475569]">Input Base</p>
            <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#F1F5F9] p-1">
              {BASE_META.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleBaseChange(item.key)}
                  className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    sourceBase === item.key
                      ? 'bg-white text-[#0B1220] shadow-xs'
                      : 'text-[#475569] hover:text-[#0B1220]'
                  }`}
                >
                  {item.label.split(' ')[0]} ({item.radix})
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="converter-input"
              className="mb-2 block text-sm font-medium text-[#0B1220]"
            >
              Enter {BASE_META.find((b) => b.key === sourceBase)?.label}
            </label>
            <div className="relative">
              <input
                id="converter-input"
                type="text"
                inputMode={sourceBase === 'hex' ? 'text' : 'numeric'}
                value={rawInput}
                onChange={(e) => handleInput(e.target.value, sourceBase)}
                placeholder={BASE_META.find((b) => b.key === sourceBase)?.placeholder}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 pr-10 font-mono-num text-base text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
              />
              <ArrowLeftRight className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            </div>
            {error && (
              <p className="mt-1.5 text-xs font-medium text-red-700">{error}</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {BASE_META.map((item) => {
            const output = isSafe
              ? numericValue!.toString(item.radix).toUpperCase()
              : '—';
            const isSource = item.key === sourceBase;
            return (
              <div
                key={item.key}
                className={`rounded-lg border p-4 ${
                  isSource
                    ? 'border-[#D99A26]/60 bg-[#FDF6E7]/50'
                    : 'border-[#E2E6EC] bg-[#F8F9FB]'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-[#475569]">
                  <span>{item.label}</span>
                  {isSource && <span className="font-medium text-[#A66E12]">Input</span>}
                </div>
                <p className="mt-2 break-all font-mono-num text-xl font-semibold text-[#0B1220]">
                  {output}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
