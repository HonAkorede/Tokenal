import { useState, useCallback, useMemo, useEffect, lazy, Suspense } from 'react';
import Navbar          from './components/Navbar';
import SearchBar       from './components/SearchBar';
import WalletHeader    from './components/WalletHeader';
import StatCard        from './components/StatCard';
import TopMovers       from './components/TopMovers';
import LoadingSkeleton from './components/LoadingSkeleton';
import ErrorBanner     from './components/ErrorBanner';
import Logo            from './components/Logo';

// Lazy-load heavy chart/table components for faster first paint
const PortfolioChart      = lazy(() => import('./components/PortfolioChart'));
const ChainBreakdownChart = lazy(() => import('./components/ChainBreakdownChart'));
const TopHoldingsChart    = lazy(() => import('./components/TopHoldingsChart'));
const TokenTable          = lazy(() => import('./components/TokenTable'));
const TransactionFeed     = lazy(() => import('./components/TransactionFeed'));
const TokenDetailModal    = lazy(() => import('./components/TokenDetailModal'));

import { analyzeWallet }       from './services/moralis';
import type { WalletAnalysis, TokenHistoryEntry, TokenHolding } from './types';
import { computeTokenHistory } from './utils/computeTokenHistory';
import { formatUsd }           from './utils/format';
import { useSearchHistory }    from './hooks/useSearchHistory';
import { useWatchlist }        from './hooks/useWatchlist';
import { Coins, Activity, Layers, TrendingUp } from 'lucide-react';

// ── URL helpers ──────────────────────────────────────────────────────────────
function getUrlWallet(): string {
  return new URLSearchParams(window.location.search).get('w') ?? '';
}
function setUrlWallet(query: string) {
  const url = new URL(window.location.href);
  if (query) url.searchParams.set('w', query);
  else url.searchParams.delete('w');
  window.history.pushState({}, '', url.toString());
}

function ChartSkeleton() {
  return <div className="glass rounded-2xl animate-pulse" style={{ height: 220 }} />;
}

export default function App() {
  const [analysis, setAnalysis]   = useState<WalletAnalysis | null>(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState('');

  const [modalEntry,   setModalEntry]   = useState<TokenHistoryEntry | null>(null);
  const [modalHolding, setModalHolding] = useState<TokenHolding | undefined>(undefined);

  const { history, addSearch, removeSearch, clearHistory } = useSearchHistory();
  const { watchlist, addToWatchlist, removeFromWatchlist, isWatched } = useWatchlist();

  // ── Search ─────────────────────────────────────────────────────────────────
  const handleSearch = useCallback(async (query: string) => {
    setLoading(true);
    setError(null);
    setLastQuery(query);
    setModalEntry(null);
    setUrlWallet(query);
    try {
      const result = await analyzeWallet(query);
      setAnalysis(result);
      addSearch(query);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? err?.message ?? 'Failed to fetch wallet data.');
    } finally {
      setLoading(false);
    }
  }, [addSearch]);

  const handleRefresh = useCallback(() => {
    if (lastQuery) handleSearch(lastQuery);
  }, [lastQuery, handleSearch]);

  // Auto-load wallet from URL on first mount
  useEffect(() => {
    const q = getUrlWallet();
    if (q) handleSearch(q);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Watchlist ──────────────────────────────────────────────────────────────
  function toggleWatch() {
    if (!analysis) return;
    if (isWatched(analysis.address)) {
      removeFromWatchlist(analysis.address);
    } else {
      addToWatchlist({
        address:      analysis.address,
        ens:          analysis.ens,
        label:        analysis.ens ?? analysis.address,
        totalValueUsd: analysis.totalValueUsd,
        addedAt:      Date.now(),
      });
    }
  }

  // ── Token history ──────────────────────────────────────────────────────────
  const tokenHistory = useMemo(() => {
    if (!analysis) return [];
    return computeTokenHistory(analysis.transactions, analysis.holdings);
  }, [analysis]);

  const historyMap = useMemo(() => {
    const map = new Map<string, TokenHistoryEntry>();
    for (const e of tokenHistory) map.set(e.tokenAddress.toLowerCase(), e);
    return map;
  }, [tokenHistory]);

  const showLanding = !analysis && !loading;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        watchlist={watchlist}
        onSelectWatchlist={handleSearch}
        onRemoveWatchlist={removeFromWatchlist}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* Hero */}
        {showLanding && (
          <div className="flex flex-col items-center text-center pt-10 pb-6 space-y-6 animate-fade-in">
            <div className="inline-flex items-center gap-2 bg-brand-600/10 border border-brand-600/20 text-brand-400 text-xs font-medium px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" />
              Multi-chain EVM Analytics
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-tight">
              Your wallet,{' '}
              <span className="text-gradient">decoded</span>
            </h1>
            <p className="text-slate-400 text-lg max-w-lg leading-relaxed">
              Paste any EVM wallet address or ENS name to instantly see every token bought,
              portfolio value, and on-chain activity across all major chains.
            </p>
          </div>
        )}

        {/* Sticky search */}
        <div className={showLanding ? '' : 'sticky top-14 z-40 py-2 bg-surface-900/80 backdrop-blur-xl -mx-4 sm:-mx-6 px-4 sm:px-6 border-b border-white/[0.03]'}>
          <SearchBar
            onSearch={handleSearch}
            loading={loading}
            history={history}
            onRemoveHistory={removeSearch}
            onClearHistory={clearHistory}
          />
        </div>

        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        {loading && <LoadingSkeleton />}

        {/* Results */}
        {analysis && !loading && (
          <div className="space-y-5 animate-slide-up">

            <WalletHeader
              analysis={analysis}
              onRefresh={handleRefresh}
              loading={loading}
              isWatched={isWatched(analysis.address)}
              onToggleWatch={toggleWatch}
            />

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Portfolio Value" value={formatUsd(analysis.totalValueUsd, true)} sub="across all chains"  icon={<Coins      size={14} />} highlight />
              <StatCard label="Total Tokens"    value={String(analysis.totalTokens)}            sub="ERC-20 + native"   icon={<Layers     size={14} />} />
              <StatCard label="Chains Active"   value={String(analysis.chainBreakdown.length)}  sub="networks detected" icon={<Activity   size={14} />} />
              <StatCard label="Transactions"    value={String(analysis.transactions.length)}    sub="recent on-chain"   icon={<TrendingUp size={14} />} />
            </div>

            <TopMovers holdings={analysis.holdings} />

            {/* Charts row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <Suspense fallback={<ChartSkeleton />}>
                  <PortfolioChart data={analysis.portfolioHistory} />
                </Suspense>
              </div>
              <Suspense fallback={<ChartSkeleton />}>
                <ChainBreakdownChart data={analysis.chainBreakdown} total={analysis.totalValueUsd} />
              </Suspense>
            </div>

            <Suspense fallback={<ChartSkeleton />}>
              <TopHoldingsChart holdings={analysis.holdings} />
            </Suspense>

            <Suspense fallback={<div className="glass rounded-2xl animate-pulse h-48" />}>
              <TokenTable
                holdings={analysis.holdings}
                historyMap={historyMap}
                pastEntries={tokenHistory}
                onTokenClick={(entry, holding) => { setModalEntry(entry); setModalHolding(holding); }}
                onPastSelect={(entry) => { setModalEntry(entry); setModalHolding(undefined); }}
              />
            </Suspense>

            <Suspense fallback={null}>
              <TransactionFeed transactions={analysis.transactions} />
            </Suspense>
          </div>
        )}

        {/* Landing feature cards */}
        {showLanding && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 animate-fade-in">
            {[
              { icon: '🔍', title: 'Deep Token Scan',    desc: 'ERC-20 + native tokens across Ethereum, Polygon, BNB, Arbitrum, Base & more. Current and past holdings.' },
              { icon: '📊', title: 'Interactive Charts', desc: 'Portfolio timeline, chain distribution, top 10 bar chart, and per-token buy/sell timeline with P&L.' },
              { icon: '⚡', title: 'Real-time Data',     desc: 'Shareable links, search history, watchlist, CSV export — all powered by Moralis Web3 API.' },
            ].map((f) => (
              <div key={f.title} className="glass rounded-2xl p-6 space-y-3">
                <div className="text-2xl">{f.icon}</div>
                <h3 className="font-semibold text-white">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-white/5 mt-8 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Logo size={20} />
            <span className="text-sm font-semibold text-slate-400">Tokenal</span>
          </div>
          <p className="text-xs text-slate-600">
            Onchain data by{' '}
            <a href="https://moralis.io" target="_blank" rel="noopener noreferrer"
              className="text-slate-500 hover:text-slate-400 underline underline-offset-2">
              Moralis
            </a>{' '}
            · Not financial advice
          </p>
        </div>
      </footer>

      <Suspense fallback={null}>
        <TokenDetailModal
          entry={modalEntry}
          holding={modalHolding}
          onClose={() => { setModalEntry(null); setModalHolding(undefined); }}
        />
      </Suspense>
    </div>
  );
}
