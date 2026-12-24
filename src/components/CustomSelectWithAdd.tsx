import { useState, type KeyboardEvent } from 'react';
import { Check, Plus, X } from 'lucide-react';

interface CustomSelectWithAddProps {
  value: string;
  onChange: (nextVal: string) => void;
  options: string[];
  onAddOption: (newOpt: string) => void;
  includeAllOption?: boolean;
  allLabel?: string;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  size?: 'sm' | 'md';
}

export function CustomSelectWithAdd({
  value,
  onChange,
  options,
  onAddOption,
  includeAllOption = false,
  allLabel = 'All',
  placeholder = 'New option...',
  ariaLabel = 'Select option',
  className = '',
  size = 'md',
}: CustomSelectWithAddProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  const pad = size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm';
  const btnPad = size === 'sm' ? 'p-1.5' : 'p-2';

  function commitAdd() {
    const cleaned = draft.trim();
    if (!cleaned) {
      setAdding(false);
      return;
    }
    const exists = options.some((o) => o.toLowerCase() === cleaned.toLowerCase());
    if (!exists) {
      onAddOption(cleaned);
    }
    onChange(exists ? options.find((o) => o.toLowerCase() === cleaned.toLowerCase()) || cleaned : cleaned);
    setDraft('');
    setAdding(false);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitAdd();
    } else if (e.key === 'Escape') {
      setAdding(false);
      setDraft('');
    }
  }

  if (adding) {
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        <input
          type="text"
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={`Add new ${ariaLabel}`}
          className={`flex-1 min-w-[90px] ${pad} rounded-xl border border-indigo-400 dark:border-indigo-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30`}
        />
        <button
          type="button"
          onClick={commitAdd}
          title="Save option"
          aria-label="Save option"
          className={`${btnPad} rounded-xl bg-[#4B45A8] hover:bg-[#3F3A94] text-white transition-colors cursor-pointer shrink-0`}
        >
          <Check className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setAdding(false);
            setDraft('');
          }}
          title="Cancel"
          aria-label="Cancel"
          className={`${btnPad} rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  const normalizedOptions =
    value && value !== 'All' && !options.includes(value) ? [value, ...options] : options;

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`flex-1 min-w-0 ${pad} rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 transition-colors`}
      >
        {includeAllOption && <option value="All">{allLabel}</option>}
        {normalizedOptions.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => setAdding(true)}
        title={`Add new ${ariaLabel.toLowerCase()}`}
        aria-label={`Add new ${ariaLabel.toLowerCase()}`}
        className={`${btnPad} rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#4B45A8] dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors cursor-pointer shrink-0`}
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
