import { useEffect, useState } from 'react';

interface DobPickerProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
}

const MONTHS = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

function getDaysInMonth(year: string, month: string): number {
  const y = Number(year) || 2000;
  const m = Number(month) || 1;
  return new Date(y, m, 0).getDate();
}

export function DobPicker({ value, onChange, required, className = '' }: DobPickerProps) {
  const currentYear = new Date().getFullYear();
  const years: string[] = [];
  for (let y = currentYear; y >= 1990; y -= 1) {
    years.push(String(y));
  }

  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [day, setDay] = useState('');

  useEffect(() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, d] = value.split('-');
      setYear(y);
      setMonth(m);
      setDay(d);
    } else if (!value) {
      setYear('');
      setMonth('');
      setDay('');
    }
  }, [value]);

  const maxDay = getDaysInMonth(year || '2000', month || '01');
  const days = Array.from({ length: maxDay }, (_, i) => String(i + 1).padStart(2, '0'));

  const emitChange = (nextY: string, nextM: string, nextD: string) => {
    let adjustedD = nextD;
    if (nextY && nextM && nextD) {
      const limit = getDaysInMonth(nextY, nextM);
      if (Number(nextD) > limit) {
        adjustedD = String(limit).padStart(2, '0');
        setDay(adjustedD);
      }
      onChange(`${nextY}-${nextM}-${adjustedD}`);
    } else {
      onChange('');
    }
  };

  return (
    <div className={`grid grid-cols-3 gap-1.5 ${className}`}>
      <select
        aria-label="Birth Day"
        required={required}
        value={day}
        onChange={(e) => {
          const val = e.target.value;
          setDay(val);
          emitChange(year, month, val);
        }}
        className="w-full rounded-md border border-[#CBD5E1] bg-white px-2 py-2 text-xs sm:text-sm text-[#0B192C] focus:border-[#0B192C] focus:outline-none"
      >
        <option value="">Day</option>
        {days.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>

      <select
        aria-label="Birth Month"
        required={required}
        value={month}
        onChange={(e) => {
          const val = e.target.value;
          setMonth(val);
          emitChange(year, val, day);
        }}
        className="w-full rounded-md border border-[#CBD5E1] bg-white px-1.5 py-2 text-xs sm:text-sm text-[#0B192C] focus:border-[#0B192C] focus:outline-none"
      >
        <option value="">Month</option>
        {MONTHS.map((m) => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </select>

      <select
        aria-label="Birth Year"
        required={required}
        value={year}
        onChange={(e) => {
          const val = e.target.value;
          setYear(val);
          emitChange(val, month, day);
        }}
        className="w-full rounded-md border border-[#CBD5E1] bg-white px-2 py-2 text-xs sm:text-sm text-[#0B192C] focus:border-[#0B192C] focus:outline-none"
      >
        <option value="">Year</option>
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
}
