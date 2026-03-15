import type { ReactNode } from 'react';
import clsx from 'clsx';

interface Props {
  label: string;
  value: string;
  sub?: string;
  icon?: ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  highlight?: boolean;
}

export default function StatCard({ label, value, sub, icon, trend, highlight }: Props) {
  return (
    <div
      className={clsx(
        'stat-card rounded-2xl transition-all duration-200',
        highlight && 'border-brand-600/30 bg-brand-900/20'
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">{label}</span>
        {icon && (
          <span className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-slate-400">
            {icon}
          </span>
        )}
      </div>
      <div
        className={clsx(
          'text-2xl font-bold tracking-tight',
          trend === 'up' ? 'text-emerald-400' : trend === 'down' ? 'text-red-400' : 'text-white'
        )}
      >
        {value}
      </div>
      {sub && <div className="text-xs text-slate-500 mt-0.5">{sub}</div>}
    </div>
  );
}
