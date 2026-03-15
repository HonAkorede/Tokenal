import { TrendingUp, TrendingDown } from 'lucide-react';
import type { TokenHolding } from '../types';
import { formatUsd, formatPercent } from '../utils/format';

interface Props {
  holdings: TokenHolding[];
}

function MoverCard({ token, label }: { token: TokenHolding; label: string }) {
  const positive = token.priceChange24h >= 0;
  return (
    <div className="glass rounded-xl p-4 flex items-center gap-3">
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center ${
          positive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
        }`}
      >
        {positive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-slate-500 uppercase tracking-wider mb-0.5">{label}</div>
        <div className="font-semibold text-sm text-white truncate">{token.symbol}</div>
        <div className="text-xs text-slate-500">{formatUsd(token.usdValue)}</div>
      </div>
      <span className={positive ? 'tag-gain' : 'tag-loss'}>
        {formatPercent(token.priceChange24h)}
      </span>
    </div>
  );
}

export default function TopMovers({ holdings }: Props) {
  if (holdings.length < 2) return null;
  const sorted = [...holdings].sort((a, b) => b.priceChange24h - a.priceChange24h);
  const gainer = sorted[0];
  const loser = sorted[sorted.length - 1];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {gainer && <MoverCard token={gainer} label="Top Gainer 24h" />}
      {loser && <MoverCard token={loser} label="Top Loser 24h" />}
    </div>
  );
}
