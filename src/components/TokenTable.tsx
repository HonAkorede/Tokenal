import { useState, useMemo } from 'react';
import {
  BarChart2,
  TrendingUp,
  TrendingDown,
  Search,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Download,
  History,
  Clock,
} from 'lucide-react';
import TokenSparkline from './TokenSparkline';
import type { TokenHolding, TokenHistoryEntry } from '../types';
import { formatUsd, formatNumber, formatPercent, shortenAddress } from '../utils/format';
import { explorerToken } from '../utils/explorer';
import clsx from 'clsx';

type SortKey = 'usdValue' | 'priceChange24h' | 'usdPrice' | 'balance';
type SortDir  = 'asc' | 'desc';
type Tab      = 'current' | 'past';

interface Props {
  holdings:       TokenHolding[];
  historyMap?:    Map<string, TokenHistoryEntry>;
  pastEntries?:   TokenHistoryEntry[];
  onTokenClick?:  (entry: TokenHistoryEntry, holding: TokenHolding) => void;
  onPastSelect?:  (entry: TokenHistoryEntry) => void;
}

// ── Shared logo ──────────────────────────────────────────────────────────────
function TokenLogo({ logo, symbol, size = 8 }: { logo?: string; symbol: string; size?: number }) {
  const [err, setErr] = useState(false);
  const hash   = symbol.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const colors = ['bg-blue-500','bg-violet-500','bg-emerald-500','bg-amber-500','bg-pink-500','bg-cyan-500'];
  const dim    = `w-${size} h-${size}`;
  if (logo && !err) {
    return <img src={logo} alt={symbol} className={`${dim} rounded-full object-cover bg-surface-700`} onError={() => setErr(true)} />;
  }
  return (
    <div className={`${dim} rounded-full ${colors[hash % colors.length]} flex items-center justify-center text-xs font-bold text-white`}>
      {symbol.slice(0, 2).toUpperCase()}
    </div>
  );
}

function SortIcon({ dir }: { dir: SortDir | null }) {
  if (!dir) return <ChevronDown size={12} className="text-slate-600" />;
  return dir === 'desc' ? <ChevronDown size={12} className="text-brand-400" /> : <ChevronUp size={12} className="text-brand-400" />;
}

function exportCsv(holdings: TokenHolding[]) {
  const header = 'Symbol,Name,Chain,Price (USD),24h %,Balance,Value (USD),Allocation %';
  const total  = holdings.reduce((s, h) => s + h.usdValue, 0);
  const rows   = holdings.map((h) => {
    const pct = total > 0 ? ((h.usdValue / total) * 100).toFixed(2) : '0';
    return [h.symbol, h.name, h.chain, h.usdPrice, h.priceChange24h.toFixed(2), h.balance, h.usdValue, pct].join(',');
  });
  const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
  const a    = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'tokenal_holdings.csv' });
  a.click(); URL.revokeObjectURL(a.href);
}

function HoldBadge({ days }: { days: number }) {
  const color =
    days > 365 ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
    days > 30  ? 'text-blue-400   bg-blue-500/10   border-blue-500/20'     :
    days > 7   ? 'text-amber-400  bg-amber-500/10  border-amber-500/20'    :
                 'text-slate-400  bg-white/5        border-white/10';

  const label =
    days === 0  ? '< 1d'                                              :
    days > 365  ? `${Math.floor(days/365)}y ${Math.floor((days%365)/30)}mo` :
    days > 30   ? `${Math.floor(days/30)}mo`                          :
    `${days}d`;

  return (
    <span className={clsx('text-[10px] font-medium px-1.5 py-0.5 rounded-full border inline-flex items-center gap-0.5', color)}>
      <Clock size={8} /> {label}
    </span>
  );
}

// ── Past holdings tab ─────────────────────────────────────────────────────────
function PastTab({
  entries,
  onSelect,
}: {
  entries: TokenHistoryEntry[];
  onSelect?: (e: TokenHistoryEntry) => void;
}) {
  const [search,  setSearch]  = useState('');
  const [showAll, setShowAll] = useState(false);

  const exited = useMemo(() => {
    const q = search.toLowerCase();
    return entries
      .filter((e) => e.status === 'exited')
      .filter((e) => !q || e.symbol.toLowerCase().includes(q) || e.name.toLowerCase().includes(q));
  }, [entries, search]);

  const visible = showAll ? exited : exited.slice(0, 10);

  return (
    <>
      {/* Search */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/5">
        <span className="text-xs text-slate-500">{exited.length} exited position{exited.length !== 1 ? 's' : ''}</span>
        <div className="relative">
          <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter..."
            className="bg-surface-700/50 border border-white/5 text-sm text-slate-200 placeholder-slate-600 pl-8 pr-3 py-1.5 rounded-lg outline-none focus:border-brand-500/50 w-36 transition-all"
          />
        </div>
      </div>

      {exited.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 gap-2 text-center px-6">
          <History size={28} className="text-slate-700 mb-1" />
          <p className="text-sm text-slate-500 font-medium">No exited positions found</p>
          <p className="text-xs text-slate-600 max-w-xs leading-relaxed">
            Past tokens that were fully sold appear here. Try analysing a wallet with more transaction history.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.03]">
          {visible.map((entry, i) => {
            const pnl      = entry.totalSoldUsd - entry.totalBoughtUsd;
            const pnlPos   = pnl >= 0;
            const hasPnl   = entry.totalSoldUsd > 0 && entry.totalBoughtUsd > 0;

            return (
              <div
                key={entry.tokenAddress + i}
                onClick={() => onSelect?.(entry)}
                className="flex items-center gap-3 px-5 py-3 hover:bg-white/[0.02] cursor-pointer transition-colors group"
              >
                <TokenLogo logo={entry.logo} symbol={entry.symbol} size={7} />

                {/* Name + hold badge */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{entry.symbol}</span>
                    <HoldBadge days={entry.holdDays} />
                  </div>
                  <div className="text-xs text-slate-600 truncate">{entry.name}</div>
                </div>

                {/* Date range */}
                <div className="hidden sm:block text-right text-xs text-slate-500 flex-shrink-0 w-28">
                  <div>{new Date(entry.firstBuy).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'2-digit' })}</div>
                  <div className="text-slate-600">→ {new Date(entry.lastActivity).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'2-digit' })}</div>
                </div>

                {/* Buys/sells */}
                <div className="hidden sm:flex flex-col items-center gap-0.5 flex-shrink-0 w-14 text-center">
                  <span className="text-xs text-blue-400">{entry.buyCount}b</span>
                  <span className="text-xs text-emerald-400">{entry.sellCount}s</span>
                </div>

                {/* P&L */}
                <div className="text-right flex-shrink-0 w-20">
                  {hasPnl ? (
                    <span className={clsx('text-sm font-semibold flex items-center justify-end gap-0.5', pnlPos ? 'text-emerald-400' : 'text-red-400')}>
                      {pnlPos ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {pnlPos ? '+' : ''}{formatUsd(pnl, true)}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-600">—</span>
                  )}
                </div>

                <span className="text-slate-700 group-hover:text-slate-400 transition-colors">›</span>
              </div>
            );
          })}
        </div>
      )}

      {exited.length > 10 && (
        <div className="px-5 py-3 border-t border-white/5 text-center">
          <button onClick={() => setShowAll(v => !v)} className="text-xs text-brand-400 hover:text-brand-300 transition-colors">
            {showAll ? 'Show less' : `Show all ${exited.length} past tokens`}
          </button>
        </div>
      )}
    </>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function TokenTable({ holdings, historyMap, pastEntries = [], onTokenClick, onPastSelect }: Props) {
  const [tab,     setTab]     = useState<Tab>('current');
  const [search,  setSearch]  = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('usdValue');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortKey(key); setSortDir('desc'); }
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return holdings
      .filter(h => h.symbol.toLowerCase().includes(q) || h.name.toLowerCase().includes(q) || h.address.toLowerCase().includes(q))
      .sort((a, b) => {
        const av = a[sortKey] as number, bv = b[sortKey] as number;
        return sortDir === 'desc' ? bv - av : av - bv;
      });
  }, [holdings, search, sortKey, sortDir]);

  const totalValue  = holdings.reduce((s, h) => s + h.usdValue, 0);
  const pastExited  = pastEntries.filter(e => e.status === 'exited').length;

  function ColHeader({ label, sk, align = 'right' }: { label: string; sk: SortKey; align?: 'left' | 'right' }) {
    return (
      <th
        className={clsx('text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 px-4 cursor-pointer select-none hover:text-slate-300 transition-colors', align === 'right' ? 'text-right' : 'text-left')}
        onClick={() => toggleSort(sk)}
      >
        <span className="inline-flex items-center gap-1">{label}<SortIcon dir={sortKey === sk ? sortDir : null} /></span>
      </th>
    );
  }

  return (
    <div className="glass rounded-2xl overflow-hidden">

      {/* ── Header with tabs ── */}
      <div className="flex items-center justify-between px-5 pt-4 pb-0 border-b border-white/5">
        {/* Tabs */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setTab('current')}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-t-lg transition-all border-b-2 -mb-px',
              tab === 'current'
                ? 'text-white border-brand-500'
                : 'text-slate-500 border-transparent hover:text-slate-300'
            )}
          >
            <BarChart2 size={14} />
            Current
            <span className={clsx('text-xs px-1.5 py-0.5 rounded-full', tab === 'current' ? 'bg-brand-500/20 text-brand-300' : 'bg-white/5 text-slate-500')}>
              {holdings.length}
            </span>
          </button>

          <button
            onClick={() => setTab('past')}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-t-lg transition-all border-b-2 -mb-px',
              tab === 'past'
                ? 'text-white border-brand-500'
                : 'text-slate-500 border-transparent hover:text-slate-300'
            )}
          >
            <History size={14} />
            Previously Held
            {pastExited > 0 && (
              <span className={clsx('text-xs px-1.5 py-0.5 rounded-full', tab === 'past' ? 'bg-brand-500/20 text-brand-300' : 'bg-white/5 text-slate-500')}>
                {pastExited}
              </span>
            )}
          </button>
        </div>

        {/* Actions (only for current tab) */}
        {tab === 'current' && (
          <div className="flex items-center gap-2 pb-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter tokens..."
                className="bg-surface-700/50 border border-white/5 text-sm text-slate-200 placeholder-slate-600 pl-8 pr-3 py-1.5 rounded-lg outline-none focus:border-brand-500/50 w-40 transition-all"
              />
            </div>
            <button
              onClick={() => exportCsv(filtered)}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 px-3 py-1.5 rounded-lg hover:bg-white/5 border border-white/5 transition-all"
              title="Export as CSV"
            >
              <Download size={12} />
              <span className="hidden sm:inline">CSV</span>
            </button>
          </div>
        )}
      </div>

      {/* ── Current holdings tab ── */}
      {tab === 'current' && (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 px-4">Token</th>
                <ColHeader label="Price"   sk="usdPrice" />
                <ColHeader label="24h"     sk="priceChange24h" />
                <th className="text-right text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 px-2 hidden md:table-cell">7d</th>
                <ColHeader label="Balance" sk="balance" />
                <ColHeader label="Value"   sk="usdValue" />
                <th className="text-right text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 px-4">Allocation</th>
                <th className="py-3 px-4" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((token, i) => {
                const pct       = totalValue > 0 ? (token.usdValue / totalValue) * 100 : 0;
                const positive  = token.priceChange24h >= 0;
                const histEntry = historyMap?.get(token.address.toLowerCase());
                const clickable = !!(histEntry && onTokenClick);
                return (
                  <tr
                    key={`${token.address}-${i}`}
                    onClick={() => clickable && onTokenClick!(histEntry!, token)}
                    className={clsx('border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors group', clickable && 'cursor-pointer')}
                  >
                    {/* Token */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <TokenLogo logo={token.logo} symbol={token.symbol} />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-sm text-white">{token.symbol}</span>
                            {histEntry && (
                              <span className="text-[9px] text-brand-400 bg-brand-500/10 border border-brand-500/20 px-1.5 py-0.5 rounded-full font-medium">
                                {histEntry.holdDays > 0 ? `${histEntry.holdDays}d` : 'new'}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 truncate max-w-[120px]">{token.name}</div>
                        </div>
                      </div>
                    </td>
                    {/* Price */}
                    <td className="text-right px-4 py-3 text-sm text-slate-200 font-mono">{formatUsd(token.usdPrice)}</td>
                    {/* 24h */}
                    <td className="text-right px-4 py-3">
                      {token.usdPrice > 0 ? (
                        <span className={positive ? 'tag-gain' : 'tag-loss'}>
                          {positive ? <TrendingUp size={10} className="inline mr-0.5" /> : <TrendingDown size={10} className="inline mr-0.5" />}
                          {formatPercent(token.priceChange24h)}
                        </span>
                      ) : <span className="text-slate-700 text-xs">—</span>}
                    </td>
                    {/* Sparkline */}
                    <td className="px-2 py-3 hidden md:table-cell">
                      {token.usdPrice > 0 && <TokenSparkline change={token.priceChange24h} />}
                    </td>
                    {/* Balance */}
                    <td className="text-right px-4 py-3 text-sm text-slate-400 font-mono">
                      {formatNumber(parseFloat(token.balance))}
                      <span className="text-slate-600 ml-1">{token.symbol}</span>
                    </td>
                    {/* Value */}
                    <td className="text-right px-4 py-3 text-sm font-semibold text-white">
                      {token.usdValue > 0 ? formatUsd(token.usdValue) : <span className="text-slate-600 text-xs">No price</span>}
                    </td>
                    {/* Allocation */}
                    <td className="text-right px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-20 h-1.5 bg-surface-600 rounded-full overflow-hidden hidden sm:block">
                          <div className="h-full bg-brand-500 rounded-full" style={{ width: `${Math.min(pct, 100)}%` }} />
                        </div>
                        <span className="text-xs text-slate-500 w-10 text-right">{pct.toFixed(1)}%</span>
                      </div>
                    </td>
                    {/* Etherscan */}
                    <td className="px-3 py-3">
                      <a
                        href={explorerToken(token.chain, token.address)}
                        target="_blank" rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-500 hover:text-brand-400 p-1.5 rounded-lg hover:bg-white/5"
                        title={shortenAddress(token.address)}
                      >
                        <ExternalLink size={13} />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-slate-600 text-sm">No tokens match your search.</div>
          )}
        </div>
      )}

      {/* ── Previously held tab ── */}
      {tab === 'past' && (
        <PastTab entries={pastEntries} onSelect={onPastSelect} />
      )}
    </div>
  );
}
