import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import type { TokenHolding } from '../types';
import { formatUsd } from '../utils/format';

interface Props {
  holdings: TokenHolding[];
}

const BAR_COLORS = [
  '#3b6bff', '#5b8bff', '#7a9fff', '#8b5cf6', '#a78bfa',
  '#34d399', '#10b981', '#f59e0b', '#f97316', '#ef4444',
];

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as TokenHolding;
  return (
    <div className="bg-surface-700 border border-white/10 rounded-xl px-4 py-3 shadow-xl">
      <p className="text-sm font-bold text-white mb-1">{d.symbol}</p>
      <p className="text-xs text-slate-400">{d.name}</p>
      <p className="text-sm font-semibold text-brand-400 mt-1">{formatUsd(d.usdValue)}</p>
    </div>
  );
}

export default function TopHoldingsChart({ holdings }: Props) {
  const top10 = holdings
    .filter((h) => h.usdValue > 0)
    .slice(0, 10);

  if (top10.length === 0) return null;

  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="text-sm font-semibold text-slate-200 mb-4">
        Top 10 Holdings by Value
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart
          data={top10}
          layout="vertical"
          margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(255,255,255,0.04)"
            horizontal={false}
          />
          <XAxis
            type="number"
            tick={{ fontSize: 10, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatUsd(v, true)}
          />
          <YAxis
            type="category"
            dataKey="symbol"
            tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
          <Bar dataKey="usdValue" radius={[0, 6, 6, 0]} maxBarSize={22}>
            {top10.map((_, i) => (
              <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
