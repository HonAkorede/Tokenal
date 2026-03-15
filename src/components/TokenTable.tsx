import { useState, useMemo } from 'react';
import {
  BarChart2,
  TrendingUp,
  TrendingDown,
  Search,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { TokenHolding } from '../types';
import { formatUsd, formatNumber, formatPercent, shortenAddress } from '../utils/format';
import clsx from 'clsx';

type SortKey = 'usdValue' | 'priceChange24h' | 'usdPrice' | 'balance';
type SortDir = 'asc' | 'desc';

interface Props {
  holdings: TokenHolding[];
}

function TokenLogo({ logo, symbol }: { logo?: string; symbol: string }) {
  const [err, setErr] = useState(false);
  if (logo && !err) {
    return (
      <img
        src={logo}
        alt={symbol}
        className="w-8 h-8 rounded-full object-cover bg-surface-700"
        onError={() => setErr(true)}
      />
    );
  }
  const hash = symbol.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const colors = ['bg-blue-500', 'bg-violet-500', 'bg-emerald-500', 'bg-amber-500', 'bg-pink-500', 'bg-cyan-500'];
  const bg = colors[hash % colors.length];
  return (
    <div className={`w-8 h-8 rounded-full ${bg} flex items-center justify-center text-xs font-bold text-white`}>
      {symbol.slice(0, 2).toUpperCase()}
    </div>
  );
}

function SortIcon({ dir }: { dir: SortDir | null }) {
  if (!dir) return <ChevronDown size={12} className="text-slate-600" />;
  return dir === 'desc' ? <ChevronDown size={12} className="text-brand-400" /> : <ChevronUp size={12} className="text-brand-400" />;
}

export default function TokenTable({ holdings }: Props) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('usdValue');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return holdings
      .filter(
        (h) =>
          h.symbol.toLowerCase().includes(q) ||
          h.name.toLowerCase().includes(q) ||
          h.address.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const av = a[sortKey] as number;
        const bv = b[sortKey] as number;
        return sortDir === 'desc' ? bv - av : av - bv;
      });
  }, [holdings, search, sortKey, sortDir]);

  const totalValue = holdings.reduce((s, h) => s + h.usdValue, 0);

  function ColHeader({
    label,
    sk,
    align = 'right',
  }: {
    label: string;
    sk: SortKey;
    align?: 'left' | 'right';
  }) {
    return (
      <th
        className={clsx(
          'text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 px-4 cursor-pointer select-none hover:text-slate-300 transition-colors',
          align === 'right' ? 'text-right' : 'text-left'
        )}
        onClick={() => toggleSort(sk)}
      >
        <span className="inline-flex items-center gap-1">
          {label}
          <SortIcon dir={sortKey === sk ? sortDir : null} />
        </span>
      </th>
    );
  }

  return (
    <div className="glass rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <BarChart2 size={16} className="text-brand-400" />
          <h3 className="text-sm font-semibold text-slate-200">
            Token Holdings
          </h3>
          <span className="text-xs text-slate-500 bg-white/5 px-2 py-0.5 rounded-full">
            {holdings.length}
          </span>
        </div>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tokens..."
            className="bg-surface-700/50 border border-white/5 text-sm text-slate-200 placeholder-slate-600 pl-8 pr-3 py-1.5 rounded-lg outline-none focus:border-brand-500/50 w-44 transition-all"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              <th className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 px-4">
                Token
              </th>
              <ColHeader label="Price" sk="usdPrice" />
              <ColHeader label="24h" sk="priceChange24h" />
              <ColHeader label="Balance" sk="balance" />
              <ColHeader label="Value" sk="usdValue" />
              <th className="text-right text-xs font-semibold uppercase tracking-wider text-slate-500 py-3 px-4">
                Allocation
              </th>
              <th className="py-3 px-4" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((token, i) => {
              const pct = totalValue > 0 ? (token.usdValue / totalValue) * 100 : 0;
              const positive = token.priceChange24h >= 0;
              return (
                <tr
                  key={`${token.address}-${i}`}
                  className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors group"
                >
                  {/* Token info */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <TokenLogo logo={token.logo} symbol={token.symbol} />
                      <div>
                        <div className="font-semibold text-sm text-white">{token.symbol}</div>
                        <div className="text-xs text-slate-500 truncate max-w-[120px]">{token.name}</div>
                      </div>
                    </div>
                  </td>
                  {/* Price */}
                  <td className="text-right px-4 py-3 text-sm text-slate-200 font-mono">
                    {formatUsd(token.usdPrice)}
                  </td>
                  {/* 24h */}
                  <td className="text-right px-4 py-3">
                    <span className={positive ? 'tag-gain' : 'tag-loss'}>
                      {positive ? (
                        <TrendingUp size={10} className="inline mr-0.5" />
                      ) : (
                        <TrendingDown size={10} className="inline mr-0.5" />
                      )}
                      {formatPercent(token.priceChange24h)}
                    </span>
                  </td>
                  {/* Balance */}
                  <td className="text-right px-4 py-3 text-sm text-slate-400 font-mono">
                    {formatNumber(parseFloat(token.balance))}
                    <span className="text-slate-600 ml-1">{token.symbol}</span>
                  </td>
                  {/* Value */}
                  <td className="text-right px-4 py-3 text-sm font-semibold text-white">
                    {formatUsd(token.usdValue)}
                  </td>
                  {/* Allocation bar */}
                  <td className="text-right px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-20 h-1.5 bg-surface-600 rounded-full overflow-hidden hidden sm:block">
                        <div
                          className="h-full bg-brand-500 rounded-full"
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-500 w-10 text-right">
                        {pct.toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  {/* Link */}
                  <td className="px-3 py-3">
                    <a
                      href={`https://etherscan.io/token/${token.address}`}
                      target="_blank"
                      rel="noopener noreferrer"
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
    </div>
  );
}
