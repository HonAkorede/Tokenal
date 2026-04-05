import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ExternalLink, Filter } from 'lucide-react';
import type { TokenTransaction } from '../types';
import { formatTimestamp, shortenAddress } from '../utils/format';
import { explorerTx } from '../utils/explorer';
import clsx from 'clsx';

interface Props {
  transactions: TokenTransaction[];
}

type Filter = 'all' | 'buy' | 'sell';

export default function TransactionFeed({ transactions }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

  const filtered = transactions.filter((t) => filter === 'all' || t.type === filter);
  const paginated = filtered.slice(0, page * PER_PAGE);
  const hasMore = paginated.length < filtered.length;

  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <Filter size={15} className="text-brand-400" />
          <h3 className="text-sm font-semibold text-slate-200">Recent Transactions</h3>
          <span className="text-xs text-slate-500 bg-white/5 px-2 py-0.5 rounded-full">
            {filtered.length}
          </span>
        </div>
        <div className="flex items-center gap-1 bg-surface-700/50 rounded-lg p-1">
          {(['all', 'buy', 'sell'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => { setFilter(f); setPage(1); }}
              className={clsx(
                'text-xs font-medium px-3 py-1 rounded-md capitalize transition-all',
                filter === f
                  ? 'bg-brand-600 text-white shadow'
                  : 'text-slate-500 hover:text-slate-300'
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-white/[0.03]">
        {paginated.map((tx) => (
          <div key={tx.hash} className="flex items-center gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors group">
            {/* Type icon */}
            <div
              className={clsx(
                'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                tx.type === 'buy'
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-red-500/15 text-red-400'
              )}
            >
              {tx.type === 'buy' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
            </div>

            {/* Token + addresses */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">{tx.tokenSymbol}</span>
                <span
                  className={clsx(
                    'text-xs font-medium capitalize',
                    tx.type === 'buy' ? 'text-emerald-400' : 'text-red-400'
                  )}
                >
                  {tx.type}
                </span>
              </div>
              <div className="text-xs text-slate-600 font-mono truncate">
                {shortenAddress(tx.from)} → {shortenAddress(tx.to)}
              </div>
            </div>

            {/* Value + chain */}
            <div className="text-right shrink-0">
              <div className="text-sm font-semibold text-white">
                {parseFloat(parseFloat(tx.value).toFixed(6)).toLocaleString()} {tx.tokenSymbol}
              </div>
              <div className="text-xs text-slate-600 flex items-center justify-end gap-1.5">
                {tx.chain && <span className="text-slate-500">{tx.chain}</span>}
                <span>·</span>
                {formatTimestamp(tx.timestamp)}
              </div>
            </div>

            {/* Link */}
            <a
              href={explorerTx(tx.chain, tx.hash)}
              target="_blank"
              rel="noopener noreferrer"
              className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-600 hover:text-brand-400 p-1.5 rounded-lg hover:bg-white/5 shrink-0"
            >
              <ExternalLink size={13} />
            </a>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-10 text-slate-600 text-sm">No transactions found.</div>
        )}
      </div>

      {hasMore && (
        <div className="px-5 py-3 border-t border-white/5">
          <button
            onClick={() => setPage((p) => p + 1)}
            className="w-full text-sm text-slate-500 hover:text-slate-300 py-2 rounded-lg hover:bg-white/5 transition-colors"
          >
            Load more
          </button>
        </div>
      )}
    </div>
  );
}
