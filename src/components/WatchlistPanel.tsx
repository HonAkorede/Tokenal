import { Star, Trash2, ExternalLink, X } from 'lucide-react';
import type { WatchlistItem } from '../hooks/useWatchlist';
import { formatUsd } from '../utils/format';
import { explorerAddress } from '../utils/explorer';

interface Props {
  watchlist: WatchlistItem[];
  onSelect: (address: string) => void;
  onRemove: (address: string) => void;
  onClose: () => void;
}

export default function WatchlistPanel({ watchlist, onSelect, onRemove, onClose }: Props) {
  return (
    <div className="absolute right-0 top-10 w-80 bg-surface-800 border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden animate-slide-up">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <Star size={14} className="text-amber-400" fill="currentColor" />
          <span className="text-sm font-semibold text-white">Watchlist</span>
          <span className="text-xs text-slate-500 bg-white/5 px-1.5 py-0.5 rounded-full">{watchlist.length}</span>
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors">
          <X size={14} />
        </button>
      </div>

      {watchlist.length === 0 ? (
        <div className="py-8 text-center">
          <Star size={24} className="text-slate-700 mx-auto mb-2" />
          <p className="text-xs text-slate-600">No wallets saved yet.</p>
          <p className="text-xs text-slate-700 mt-1">Click ☆ on any wallet to save it.</p>
        </div>
      ) : (
        <ul className="divide-y divide-white/[0.04] max-h-72 overflow-y-auto">
          {watchlist.map((item) => (
            <li key={item.address} className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.03] group">
              {/* Colour avatar */}
              <div
                className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold text-white"
                style={{
                  background: `linear-gradient(135deg, hsl(${parseInt(item.address.slice(2, 6), 16) % 360},65%,55%), hsl(${parseInt(item.address.slice(6, 10), 16) % 360},65%,55%))`,
                }}
              >
                {item.address.slice(2, 4).toUpperCase()}
              </div>

              {/* Info */}
              <button
                className="flex-1 min-w-0 text-left"
                onClick={() => { onSelect(item.address); onClose(); }}
              >
                <div className="text-sm font-medium text-white truncate">{item.label}</div>
                <div className="text-xs text-slate-500">{formatUsd(item.totalValueUsd, true)}</div>
              </button>

              {/* Actions */}
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <a
                  href={explorerAddress(undefined, item.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-600 hover:text-brand-400 p-1 rounded transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink size={12} />
                </a>
                <button
                  onClick={() => onRemove(item.address)}
                  className="text-slate-600 hover:text-red-400 p-1 rounded transition-colors"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
