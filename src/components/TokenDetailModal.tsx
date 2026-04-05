import { useEffect } from 'react';
import {
  X,
  TrendingUp,
  TrendingDown,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Calendar,
  ExternalLink,
  Activity,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { TokenHistoryEntry, TokenHolding } from '../types';
import { formatUsd, formatTimestamp } from '../utils/format';
import { explorerTx } from '../utils/explorer';
import clsx from 'clsx';

interface Props {
  entry: TokenHistoryEntry | null;
  holding?: TokenHolding;        // if currently held, pass current holding data
  onClose: () => void;
}

function TokenLogo({ logo, symbol }: { logo?: string; symbol: string }) {
  const hash = symbol.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const colors = ['bg-blue-500', 'bg-violet-500', 'bg-emerald-500', 'bg-amber-500', 'bg-pink-500', 'bg-cyan-500'];
  if (logo) {
    return (
      <img
        src={logo}
        alt={symbol}
        className="w-14 h-14 rounded-full object-cover ring-2 ring-white/10"
        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
      />
    );
  }
  return (
    <div className={`w-14 h-14 rounded-full ${colors[hash % colors.length]} flex items-center justify-center text-lg font-bold text-white ring-2 ring-white/10`}>
      {symbol.slice(0, 2).toUpperCase()}
    </div>
  );
}

function StatPill({
  icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  accent?: 'green' | 'red' | 'blue' | 'none';
}) {
  const accentClass = {
    green: 'text-emerald-400',
    red:   'text-red-400',
    blue:  'text-brand-400',
    none:  'text-white',
  }[accent ?? 'none'];
  return (
    <div className="bg-white/[0.04] rounded-xl px-4 py-3 flex flex-col gap-1">
      <div className="flex items-center gap-1.5 text-slate-500 text-xs">
        {icon}
        {label}
      </div>
      <div className={clsx('text-base font-bold', accentClass)}>{value}</div>
      {sub && <div className="text-xs text-slate-600">{sub}</div>}
    </div>
  );
}

function holdDurationLabel(days: number, status: 'holding' | 'exited'): string {
  if (days === 0) return status === 'holding' ? 'Holding since today' : 'Held < 1 day';
  const years  = Math.floor(days / 365);
  const months = Math.floor((days % 365) / 30);
  const rem    = days % 30;

  const parts: string[] = [];
  if (years)  parts.push(`${years}y`);
  if (months) parts.push(`${months}mo`);
  if (rem && !years) parts.push(`${rem}d`);

  const dur = parts.join(' ');
  return status === 'holding' ? `Holding for ${dur}` : `Held for ${dur}`;
}

function buildChartData(entry: TokenHistoryEntry) {
  // Cumulative USD volume over time
  let running = 0;
  return entry.transactions.map((tx) => {
    running += tx.type === 'buy' ? tx.valueUsd : -(tx.valueUsd ?? 0);
    return {
      date: new Date(tx.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      net: parseFloat(running.toFixed(2)),
      type: tx.type,
    };
  });
}

export default function TokenDetailModal({ entry, holding, onClose }: Props) {
  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  if (!entry) return null;

  const isHolding  = entry.status === 'holding';
  const chartData  = buildChartData(entry);
  const pnlEst     = entry.totalSoldUsd - entry.totalBoughtUsd;
  const pnlPositive = pnlEst >= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      {/* Panel */}
      <div className="relative w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto bg-surface-800 rounded-t-3xl sm:rounded-2xl border border-white/10 shadow-2xl animate-slide-up">

        {/* Drag handle (mobile) */}
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between p-5 pb-4">
          <div className="flex items-center gap-4">
            <TokenLogo logo={entry.logo} symbol={entry.symbol} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white">{entry.symbol}</h2>
                <span
                  className={clsx(
                    'text-xs font-semibold px-2.5 py-0.5 rounded-full',
                    isHolding
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                      : 'bg-slate-500/15 text-slate-400 border border-slate-500/20'
                  )}
                >
                  {isHolding ? '● Holding' : '○ Exited'}
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-0.5">{entry.name}</p>

              {/* Hold duration badge */}
              <div className="flex items-center gap-1.5 mt-2">
                <Clock size={12} className="text-brand-400" />
                <span className="text-sm font-medium text-brand-300">
                  {holdDurationLabel(entry.holdDays, entry.status)}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-white hover:bg-white/10 p-2 rounded-xl transition-all"
          >
            <X size={18} />
          </button>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 pb-4">
          <StatPill
            icon={<Calendar size={11} />}
            label="First Buy"
            value={new Date(entry.firstBuy).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            accent="none"
          />
          <StatPill
            icon={<Activity size={11} />}
            label="Last Activity"
            value={new Date(entry.lastActivity).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            accent="none"
          />
          <StatPill
            icon={<ArrowDownLeft size={11} />}
            label="Total Bought"
            value={entry.totalBoughtUsd > 0 ? formatUsd(entry.totalBoughtUsd, true) : '—'}
            sub={`${entry.buyCount} buys`}
            accent="blue"
          />
          <StatPill
            icon={<ArrowUpRight size={11} />}
            label="Total Sold"
            value={entry.totalSoldUsd > 0 ? formatUsd(entry.totalSoldUsd, true) : '—'}
            sub={`${entry.sellCount} sells`}
            accent={entry.totalSoldUsd > 0 ? 'green' : 'none'}
          />
        </div>

        {/* Current value if holding */}
        {isHolding && holding && (
          <div className="mx-5 mb-4 bg-brand-500/10 border border-brand-500/20 rounded-xl px-4 py-3 flex items-center justify-between">
            <span className="text-sm text-brand-300 font-medium">Current Value</span>
            <div className="text-right">
              <div className="text-lg font-bold text-white">{formatUsd(holding.usdValue)}</div>
              <div className="text-xs text-slate-500">{parseFloat(holding.balance).toLocaleString()} {holding.symbol}</div>
            </div>
          </div>
        )}

        {/* Estimated P&L (only if has sells) */}
        {entry.totalSoldUsd > 0 && (
          <div className={clsx(
            'mx-5 mb-4 rounded-xl px-4 py-3 flex items-center justify-between border',
            pnlPositive
              ? 'bg-emerald-500/10 border-emerald-500/20'
              : 'bg-red-500/10 border-red-500/20'
          )}>
            <div>
              <span className="text-sm font-medium text-slate-300">Estimated Realized P&L</span>
              <p className="text-xs text-slate-600 mt-0.5">Sell proceeds minus buy cost</p>
            </div>
            <div className={clsx('text-lg font-bold flex items-center gap-1', pnlPositive ? 'text-emerald-400' : 'text-red-400')}>
              {pnlPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
              {pnlPositive ? '+' : ''}{formatUsd(pnlEst, true)}
            </div>
          </div>
        )}

        {/* Cumulative net chart */}
        {chartData.length > 1 && (
          <div className="mx-5 mb-4">
            <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wider">Cumulative Net Position (USD)</p>
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#3b6bff" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b6bff" stopOpacity={0}   />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#475569' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatUsd(v, true)} width={48} />
                  <Tooltip
                    contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, fontSize: 12 }}
                    labelStyle={{ color: '#94a3b8' }}
                    formatter={(v: any) => [formatUsd(Number(v)), 'Net position']}
                  />
                  <Area type="monotone" dataKey="net" stroke="#3b6bff" strokeWidth={2} fill="url(#netGrad)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Transaction timeline */}
        <div className="px-5 pb-5">
          <p className="text-xs text-slate-500 mb-3 font-medium uppercase tracking-wider">
            Transaction Timeline
          </p>
          <div className="space-y-0">
            {entry.transactions.slice().reverse().map((tx, i) => {
              const isBuy = tx.type === 'buy';
              return (
                <div
                  key={tx.hash + i}
                  className="flex items-start gap-3 py-2.5 border-b border-white/[0.04] last:border-0 group"
                >
                  {/* Icon */}
                  <div className={clsx(
                    'mt-0.5 flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center',
                    isBuy ? 'bg-blue-500/15' : 'bg-emerald-500/15'
                  )}>
                    {isBuy
                      ? <ArrowDownLeft size={13} className="text-blue-400" />
                      : <ArrowUpRight  size={13} className="text-emerald-400" />
                    }
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={clsx('text-sm font-semibold', isBuy ? 'text-blue-300' : 'text-emerald-300')}>
                        {isBuy ? 'Buy' : 'Sell'}
                      </span>
                      <span className="text-xs text-slate-500 flex-shrink-0">
                        {formatTimestamp(tx.timestamp)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="text-xs text-slate-500 font-mono truncate">{tx.hash.slice(0, 10)}…{tx.hash.slice(-6)}</span>
                      <span className="text-sm font-medium text-white ml-2 flex-shrink-0">
                        {tx.valueUsd > 0 ? formatUsd(tx.valueUsd) : <span className="text-slate-600 text-xs">—</span>}
                      </span>
                    </div>
                  </div>

                  {/* External link */}
                  <a
                    href={explorerTx(tx.chain, tx.hash)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-600 hover:text-brand-400 mt-1 flex-shrink-0"
                  >
                    <ExternalLink size={12} />
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
