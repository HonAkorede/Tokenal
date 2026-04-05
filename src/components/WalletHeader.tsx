import { Copy, CheckCheck, RefreshCw, ExternalLink, Star, Share2 } from 'lucide-react';
import { useState } from 'react';
import type { WalletAnalysis } from '../types';
import { shortenAddress, formatUsd, timeAgo } from '../utils/format';
import { explorerAddress } from '../utils/explorer';
import clsx from 'clsx';

interface Props {
  analysis:       WalletAnalysis;
  onRefresh:      () => void;
  loading:        boolean;
  isWatched?:     boolean;
  onToggleWatch?: () => void;
}

export default function WalletHeader({ analysis, onRefresh, loading, isWatched, onToggleWatch }: Props) {
  const [copied,       setCopied]       = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(analysis.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function shareLink() {
    const url = `${window.location.origin}${window.location.pathname}?w=${analysis.ens ?? analysis.address}`;
    navigator.clipboard.writeText(url);
    setSharedCopied(true);
    setTimeout(() => setSharedCopied(false), 2500);
  }

  const addr = analysis.ens ?? shortenAddress(analysis.address, 6);

  return (
    <div className="glass rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        {/* Avatar */}
        <div className="relative shrink-0">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold text-white"
            style={{
              background: `linear-gradient(135deg, hsl(${parseInt(analysis.address.slice(2, 8), 16) % 360},70%,55%), hsl(${parseInt(analysis.address.slice(8, 14), 16) % 360},70%,55%))`,
            }}
          >
            {analysis.address.slice(2, 4).toUpperCase()}
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-white truncate">{addr}</h2>
            <button onClick={copy} className="text-slate-500 hover:text-slate-300 p-1 rounded transition-colors" title="Copy address">
              {copied ? <CheckCheck size={14} className="text-emerald-400" /> : <Copy size={14} />}
            </button>
            <a href={explorerAddress(analysis.chainBreakdown?.[0]?.chain, analysis.address)} target="_blank" rel="noopener noreferrer"
              className="text-slate-500 hover:text-brand-400 p-1 rounded transition-colors">
              <ExternalLink size={14} />
            </a>
            {/* Share link */}
            <button
              onClick={shareLink}
              className="text-slate-500 hover:text-brand-400 p-1 rounded transition-colors"
              title="Copy shareable link"
            >
              {sharedCopied
                ? <CheckCheck size={14} className="text-emerald-400" />
                : <Share2 size={14} />
              }
            </button>
          </div>
          {analysis.ens && (
            <div className="text-xs text-slate-500 font-mono mt-0.5">{shortenAddress(analysis.address, 6)}</div>
          )}
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <span className="text-xs text-slate-500">Updated {timeAgo(analysis.lastUpdated)}</span>
            <span className="text-xs text-slate-600">·</span>
            <span className="text-xs text-slate-500">{analysis.totalTokens} tokens across {analysis.chainBreakdown.length} chains</span>
          </div>
        </div>

        {/* Value + actions */}
        <div className="flex flex-col items-end gap-2">
          <div className="text-2xl font-bold text-white">{formatUsd(analysis.totalValueUsd)}</div>
          <div className="flex items-center gap-2">
            {/* Watchlist star */}
            {onToggleWatch && (
              <button
                onClick={onToggleWatch}
                title={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
                className={clsx(
                  'flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all border',
                  isWatched
                    ? 'text-amber-400 border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20'
                    : 'text-slate-500 hover:text-amber-400 border-white/5 hover:bg-white/5'
                )}
              >
                <Star size={12} fill={isWatched ? 'currentColor' : 'none'} />
                {isWatched ? 'Watching' : 'Watch'}
              </button>
            )}
            <button
              onClick={onRefresh}
              disabled={loading}
              className={clsx(
                'flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 px-3 py-1.5 rounded-lg hover:bg-white/5 transition-all border border-white/5',
                loading && 'opacity-50 cursor-not-allowed'
              )}
            >
              <RefreshCw size={12} className={loading ? 'animate-spin-slow' : ''} />
              Refresh
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
