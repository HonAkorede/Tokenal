import { useState, useRef } from 'react';
import { Search, ArrowRight, X, Clock, Trash2 } from 'lucide-react';
import { isValidAddress, shortenAddress } from '../utils/format';
import clsx from 'clsx';

const EXAMPLE_WALLETS = [
  { label: 'Vitalik.eth',  address: 'vitalik.eth' },
  { label: '0xd8dA…4955', address: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045' },
];

interface Props {
  onSearch:         (address: string) => void;
  loading:          boolean;
  history?:         string[];
  onRemoveHistory?: (q: string) => void;
  onClearHistory?:  () => void;
}

export default function SearchBar({
  onSearch,
  loading,
  history = [],
  onRemoveHistory,
  onClearHistory,
}: Props) {
  const [value, setValue]     = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const valid = isValidAddress(value.trim());

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (valid && !loading) onSearch(value.trim());
  }

  function handleQuickSearch(addr: string) {
    setValue(addr);
    onSearch(addr);
    inputRef.current?.focus();
  }

  function labelFor(q: string) {
    return q.endsWith('.eth') ? q : shortenAddress(q, 4);
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit}>
        <div
          className={clsx(
            'relative flex items-center rounded-2xl border transition-all duration-300',
            'bg-surface-800/70 backdrop-blur-lg',
            focused
              ? 'border-brand-500/60 shadow-[0_0_0_3px_rgba(59,107,255,0.12)]'
              : 'border-white/10 hover:border-white/20'
          )}
        >
          <Search
            size={18}
            className={clsx('ml-4 shrink-0 transition-colors', focused ? 'text-brand-400' : 'text-slate-500')}
          />
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            placeholder="Enter wallet address or ENS name..."
            className="flex-1 bg-transparent px-3 py-4 text-sm text-slate-100 placeholder-slate-600 outline-none font-mono"
            spellCheck={false}
            autoComplete="off"
          />
          {value && (
            <button
              type="button"
              onClick={() => setValue('')}
              className="mr-2 p-1.5 text-slate-600 hover:text-slate-400 rounded-lg hover:bg-white/5 transition-colors"
            >
              <X size={14} />
            </button>
          )}
          <button
            type="submit"
            disabled={!valid || loading}
            className={clsx(
              'mr-2 flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200',
              valid && !loading
                ? 'bg-brand-600 hover:bg-brand-500 text-white active:scale-95'
                : 'bg-surface-700 text-slate-600 cursor-not-allowed'
            )}
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <ArrowRight size={16} />
            )}
            <span className="hidden sm:inline">{loading ? 'Analysing...' : 'Analyse'}</span>
          </button>
        </div>
      </form>

      {/* Pills row: recent history + examples */}
      <div className="flex items-center gap-2 mt-3 justify-center flex-wrap min-h-[28px]">
        {history.length > 0 && (
          <>
            <span className="text-xs text-slate-600 flex items-center gap-1">
              <Clock size={9} /> Recent:
            </span>
            {history.map((q) => (
              <span key={q} className="inline-flex items-center gap-0.5 group">
                <button
                  onClick={() => handleQuickSearch(q)}
                  className="text-xs text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1 rounded-full transition-colors"
                >
                  {labelFor(q)}
                </button>
                {onRemoveHistory && (
                  <button
                    onClick={() => onRemoveHistory(q)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-600 hover:text-red-400 -ml-0.5"
                    title="Remove"
                  >
                    <X size={9} />
                  </button>
                )}
              </span>
            ))}
            {onClearHistory && history.length > 1 && (
              <button
                onClick={onClearHistory}
                className="text-[10px] text-slate-700 hover:text-slate-500 flex items-center gap-0.5 transition-colors"
              >
                <Trash2 size={9} /> clear
              </button>
            )}
            <span className="text-slate-700 text-xs mx-1">·</span>
          </>
        )}
        <span className="text-xs text-slate-600">Try:</span>
        {EXAMPLE_WALLETS.map((ex) => (
          <button
            key={ex.address}
            onClick={() => handleQuickSearch(ex.address)}
            className="text-xs text-brand-400 hover:text-brand-300 bg-brand-600/10 hover:bg-brand-600/20 border border-brand-600/20 px-2.5 py-1 rounded-full transition-colors"
          >
            {ex.label}
          </button>
        ))}
      </div>
    </div>
  );
}
