import { useState } from 'react';
import { Star } from 'lucide-react';
import Logo from './Logo';
import WatchlistPanel from './WatchlistPanel';
import type { WatchlistItem } from '../hooks/useWatchlist';

interface Props {
  watchlist:         WatchlistItem[];
  onSelectWatchlist: (address: string) => void;
  onRemoveWatchlist: (address: string) => void;
}

export default function Navbar({ watchlist, onSelectWatchlist, onRemoveWatchlist }: Props) {
  const [showWatchlist, setShowWatchlist] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-surface-900/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
        <div className="flex items-center gap-2.5">
          <Logo size={28} />
          <span className="font-bold text-lg tracking-tight text-white">
            Token<span className="text-gradient">al</span>
          </span>
        </div>

        <nav className="hidden sm:flex items-center gap-1">
          <a href="https://docs.moralis.io" target="_blank" rel="noopener noreferrer"
            className="text-xs text-slate-500 hover:text-slate-300 px-3 py-1.5 rounded-lg hover:bg-white/5 transition-colors">
            Powered by Moralis
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-slow" />
            Live
          </span>

          {/* Watchlist */}
          <div className="relative">
            <button
              onClick={() => setShowWatchlist((v) => !v)}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-amber-400 px-3 py-1.5 rounded-lg hover:bg-white/5 transition-all border border-white/5"
            >
              <Star size={13} fill={watchlist.length > 0 ? 'currentColor' : 'none'} className={watchlist.length > 0 ? 'text-amber-400' : ''} />
              <span className="hidden sm:inline">Watchlist</span>
              {watchlist.length > 0 && (
                <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded-full font-medium">
                  {watchlist.length}
                </span>
              )}
            </button>
            {showWatchlist && (
              <WatchlistPanel
                watchlist={watchlist}
                onSelect={onSelectWatchlist}
                onRemove={onRemoveWatchlist}
                onClose={() => setShowWatchlist(false)}
              />
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
