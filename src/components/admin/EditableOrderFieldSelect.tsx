import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';

const CUSTOM_SENTINEL = '__yc_custom_value__';

interface EditableOrderFieldSelectProps {
  value: string;
  options: string[];
  onChange: (nextValue: string) => void;
  ariaLabel: string;
  customPlaceholder?: string;
  customOptionLabel?: string;
  selectClassName?: string;
  chevronClassName?: string;
  disabled?: boolean;
}

export const EditableOrderFieldSelect: React.FC<EditableOrderFieldSelectProps> = ({
  value,
  options,
  onChange,
  ariaLabel,
  customPlaceholder = 'Ketik nilai kustom...',
  customOptionLabel = '✎ Tulis Kustom...',
  selectClassName = '',
  chevronClassName = 'text-[#0F1B3D]',
  disabled = false,
}) => {
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isCustomMode) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isCustomMode]);

  const normalizedOptions = Array.from(
    new Set(options.map((opt) => opt.trim()).filter(Boolean))
  );
  const cleanValue = value.trim();
  const hasCurrentValueInOptions = cleanValue ? normalizedOptions.includes(cleanValue) : true;

  const commitCustomValue = () => {
    const cleaned = draft
      .replace(/[\u0000-\u001F\u007F<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60);
    if (cleaned && cleaned !== cleanValue) {
      onChange(cleaned);
    }
    setIsCustomMode(false);
    setDraft('');
  };

  if (isCustomMode) {
    return (
      <div className="flex items-center gap-1 min-w-[130px]">
        <input
          ref={inputRef}
          type="text"
          value={draft}
          maxLength={60}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitCustomValue();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setIsCustomMode(false);
              setDraft('');
            }
          }}
          placeholder={customPlaceholder}
          aria-label={`${ariaLabel} (kustom)`}
          className="w-full h-7 px-2 rounded-md text-[11px] font-medium border border-[#2352C4] bg-white text-[#0F1B3D] focus:outline-none focus:ring-2 focus:ring-[#2352C4]/20"
        />
        <button
          type="button"
          onClick={commitCustomValue}
          className="h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-md bg-[#2352C4] text-white hover:bg-[#192D73] cursor-pointer"
          title="Simpan"
          aria-label="Simpan nilai kustom"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setIsCustomMode(false);
            setDraft('');
          }}
          className="h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-md border border-[#DCE5F4] bg-white text-[#52607D] hover:text-[#0F1B3D] cursor-pointer"
          title="Batal"
          aria-label="Batal"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <select
        value={cleanValue || normalizedOptions[0] || ''}
        disabled={disabled}
        onChange={(e) => {
          const next = e.target.value;
          if (next === CUSTOM_SENTINEL) {
            setDraft(cleanValue);
            setIsCustomMode(true);
            return;
          }
          onChange(next);
        }}
        aria-label={ariaLabel}
        className={selectClassName}
      >
        {normalizedOptions.map((opt) => (
          <option key={opt} value={opt} className="bg-white text-[#0F1B3D]">
            {opt}
          </option>
        ))}
        {cleanValue && !hasCurrentValueInOptions && (
          <option value={cleanValue} className="bg-white text-[#0F1B3D]">
            {cleanValue}
          </option>
        )}
        <option value={CUSTOM_SENTINEL} className="bg-[#EEF3FB] text-[#2352C4] font-semibold">
          {customOptionLabel}
        </option>
      </select>
      <ChevronDown
        className={`w-3 h-3 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-75 ${chevronClassName}`}
      />
    </div>
  );
};
