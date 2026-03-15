import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { ChainBreakdown } from '../types';
import { formatUsd, formatPercent } from '../utils/format';

interface Props {
  data: ChainBreakdown[];
  total: number;
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as ChainBreakdown & { pct: number };
  return (
    <div className="bg-surface-700 border border-white/10 rounded-xl px-4 py-3 shadow-xl">
      <p className="text-sm font-semibold text-white mb-1">{d.chain}</p>
      <p className="text-xs text-slate-400">{formatUsd(d.valueUsd)}</p>
      <p className="text-xs text-slate-500">{d.tokenCount} tokens · {formatPercent(d.pct, false)}</p>
    </div>
  );
}

export default function ChainBreakdownChart({ data, total }: Props) {
  if (!data.length) return null;

  const enriched = data.map((d) => ({
    ...d,
    pct: total > 0 ? (d.valueUsd / total) * 100 : 0,
  }));

  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="text-sm font-semibold text-slate-200 mb-4">Chain Distribution</h3>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie
            data={enriched}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={3}
            dataKey="valueUsd"
            nameKey="chain"
          >
            {enriched.map((entry, i) => (
              <Cell key={i} fill={entry.color} stroke="transparent" />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            formatter={(val) => <span className="text-xs text-slate-400">{val}</span>}
            iconType="circle"
            iconSize={8}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
