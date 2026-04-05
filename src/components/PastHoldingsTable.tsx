import { useState } from 'react';
import { History, TrendingUp, TrendingDown, Clock } from 'lucide-react';
import type { TokenHistoryEntry } from '../types';
import { formatUsd } from '../utils/format';
import clsx from 'clsx';

interface Props {
  entries: TokenHistoryEntry[];
  onSelect: (entry: TokenHistoryEntry) => void;
}

function TokenLogo({ logo, symbol }: { logo?: string; symbol: string }) {
  const hash = symbol.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const colors = ['bg-blue-500', 'bg-violet-500', 'bg-emerald-500', 'bg-amber-500', 'bg-pink-500', 'bg-cyan-500'];
  if (logo) {
    return (
      <img src={logo} alt={symbol}
        className="w-7 h-7 rounded-full object-cover bg-surface-700"
        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
      />
    );
  }
  return (
    <div className={`w-7 h-7 rounded-full ${colors[hash % colors.length]} flex items-center justify-center text-xs font-bold text-white`}>
      {symbol.slice(0, 2).toUpperCase()}
    </div>
  );
}

function HoldBadge({ days }: { days: number }) {
  const color =
    days > 365 ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
    days > 30  ? 'text-blue-400 bg-blue-500/10 border-blue-500/20' :
    days > 7   ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' :
                 'text-slate-400 bg-white/5 border-white/10';

  const label =
    days === 0       ? '< 1 day' :
    days > 365       ? `${Math.floor(days / 365)}y ${Math.floor((days % 365) / 30)}mo` :
    days > 30        ? `${Math.floor(days / 30)}mo ${days % 30}d` :
    `${days}d`;

  return (
    <span className={clsx('text-xs font-medium px-2 py-0.5 rounded-full border inline-flex items-center gap-1', color)}>
      <Clock size={9} />
      {label}
    </span>
  );
}

export default function PastHoldingsTable({ entries, onSelect }: Props) {
  const [showAll, setShowAll] = useState(false);
  const exited = entries.filter((e) => e.status === 'exited');

  if (exited.length === 0) {
    return (
      <div className="glass rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <History size={16} className="text-slate-400" />
            <h3 className="text-sm font-semibold text-slate-200">Previously Held</h3>
            <span className="text-xs text-slate-500 bg-white/5 px-2 py-0.5 rounded-full">0</span>
          </div>
          <p className="text-xs text-slate-600">Tokens bought &amp; fully exited</p>
        </div>
        <div className="flex flex-col items-center justify-center py-10 gap-2 text-center px-6">
          <History size={28} className="text-slate-700 mb-1" />
          <p className="text-sm text-slate-500 font-medium">No exited positions found</p>
          <p className="text-xs text-slate-600 max-w-xs leading-relaxed">
            This shows tokens that were bought and fully sold. Based on the recent {entries.length > 0 ? entries.length : '—'} transaction history, all tokens are still held — or no sell activity was detected.
          </p>
        </div>
      </div>
    );
  }

  const visible = showAll ? exited : exited.slice(0, 8);

  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <History size={16} className="text-slate-400" />
          <h3 className="text-sm font-semibold text-slate-200">Previously Held</h3>
          <span className="text-xs text-slate-500 bg-white/5 px-2 py-0.5 rounded-full">{exited.length}</span>
        </div>
        <p className="text-xs text-slate-600">Tokens bought & fully exited</p>
      </div>

      <div className="divide-y divide-white/[0.03]">
        {visible.map((entry, i) => {
          const pnl = entry.totalSoldUsd - entry.totalBoughtUsd;
          const pnlPositive = pnl >= 0;
          const hasPnl = entry.totalSoldUsd > 0 && entry.totalBoughtUsd > 0;

          return (
            <div
              key={entry.tokenAddress + i}
              onClick={() => onSelect(entry)}
              className="flex items-center gap-3 px-5 py-3 hover:bg-white/[0.02] cursor-pointer transition-colors group"
            >
              <TokenLogo logo={entry.logo} symbol={entry.symbol} />

              {/* Name */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">{entry.symbol}</span>
                  <HoldBadge days={entry.holdDays} />
                </div>
                <div className="text-xs text-slate-600 mt-0.5 truncate">{entry.name}</div>
              </div>

              {/* Dates */}
              <div className="hidden sm:block text-right text-xs text-slate-500 flex-shrink-0">
                <div>{new Date(entry.firstBuy).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</div>
                <div className="text-slate-600">→ {new Date(entry.lastActivity).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</div>
              </div>

              {/* Trades */}
              <div className="hidden sm:flex flex-col items-center gap-0.5 flex-shrink-0 w-16">
                <span className="text-xs text-blue-400">{entry.buyCount} buys</span>
                <span className="text-xs text-emerald-400">{entry.sellCount} sells</span>
              </div>

              {/* P&L */}
              <div className="text-right flex-shrink-0 w-24">
                {hasPnl ? (
                  <div className={clsx('flex items-center justify-end gap-1 text-sm font-semibold', pnlPositive ? 'text-emerald-400' : 'text-red-400')}>
                    {pnlPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                    {pnlPositive ? '+' : ''}{formatUsd(pnl, true)}
                  </div>
                ) : (
                  <span className="text-xs text-slate-600">No price data</span>
                )}
              </div>

              {/* Arrow */}
              <span className="text-slate-700 group-hover:text-slate-400 transition-colors text-lg leading-none">›</span>
            </div>
          );
        })}
      </div>

      {exited.length > 8 && (
        <div className="px-5 py-3 border-t border-white/5 text-center">
          <button
            onClick={() => setShowAll((v) => !v)}
            className="text-xs text-brand-400 hover:text-brand-300 transition-colors"
          >
            {showAll ? 'Show less' : `Show all ${exited.length} past tokens`}
          </button>
        </div>
      )}
    </div>
  );
}
