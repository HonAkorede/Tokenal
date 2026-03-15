import { useState, useCallback } from 'react';
import Navbar from './components/Navbar';
import SearchBar from './components/SearchBar';
import WalletHeader from './components/WalletHeader';
import StatCard from './components/StatCard';
import PortfolioChart from './components/PortfolioChart';
import ChainBreakdownChart from './components/ChainBreakdownChart';
import TokenTable from './components/TokenTable';
import TransactionFeed from './components/TransactionFeed';
import TopMovers from './components/TopMovers';
import LoadingSkeleton from './components/LoadingSkeleton';
import ErrorBanner from './components/ErrorBanner';
import Logo from './components/Logo';
import { analyzeWallet } from './services/moralis';
import type { WalletAnalysis } from './types';
import { formatUsd } from './utils/format';
import { Coins, Activity, Layers, TrendingUp } from 'lucide-react';

export default function App() {
  const [analysis, setAnalysis] = useState<WalletAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState('');

  const handleSearch = useCallback(async (query: string) => {
    setLoading(true);
    setError(null);
    setLastQuery(query);
    try {
      const result = await analyzeWallet(query);
      setAnalysis(result);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? err?.message ?? 'Failed to fetch wallet data. Check your API key.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRefresh = useCallback(() => {
    if (lastQuery) handleSearch(lastQuery);
  }, [lastQuery, handleSearch]);

  const showLanding = !analysis && !loading;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Hero / Search section */}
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
              Paste any EVM wallet address or ENS name to instantly see every token bought, portfolio value, and on-chain activity across all major chains.
            </p>
          </div>
        )}

        {/* Search bar */}
        <div className={showLanding ? '' : 'sticky top-14 z-40 py-2 bg-surface-900/80 backdrop-blur-xl -mx-4 sm:-mx-6 px-4 sm:px-6 border-b border-white/[0.03]'}>
          <SearchBar onSearch={handleSearch} loading={loading} />
        </div>

        {/* Error */}
        {error && (
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        )}

        {/* Loading skeleton */}
        {loading && <LoadingSkeleton />}

        {/* Analysis results */}
        {analysis && !loading && (
          <div className="space-y-5 animate-slide-up">
            {/* Wallet header */}
            <WalletHeader analysis={analysis} onRefresh={handleRefresh} loading={loading} />

            {/* Stat cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard
                label="Portfolio Value"
                value={formatUsd(analysis.totalValueUsd, true)}
                sub="across all chains"
                icon={<Coins size={14} />}
                highlight
              />
              <StatCard
                label="Total Tokens"
                value={String(analysis.totalTokens)}
                sub="ERC-20 assets"
                icon={<Layers size={14} />}
              />
              <StatCard
                label="Chains Active"
                value={String(analysis.chainBreakdown.length)}
                sub="networks detected"
                icon={<Activity size={14} />}
              />
              <StatCard
                label="Transactions"
                value={String(analysis.transactions.length)}
                sub="recent on-chain"
                icon={<TrendingUp size={14} />}
              />
            </div>

            {/* Top movers */}
            <TopMovers holdings={analysis.holdings} />

            {/* Charts row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <PortfolioChart data={analysis.portfolioHistory} />
              </div>
              <ChainBreakdownChart
                data={analysis.chainBreakdown}
                total={analysis.totalValueUsd}
              />
            </div>

            {/* Token table */}
            <TokenTable holdings={analysis.holdings} />

            {/* Transactions */}
            <TransactionFeed transactions={analysis.transactions} />
          </div>
        )}

        {/* Landing feature cards */}
        {showLanding && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 animate-fade-in">
            {[
              {
                icon: '🔍',
                title: 'Deep Token Scan',
                desc: 'Every ERC-20 token ever bought, sold, or held — across Ethereum, Polygon, BNB Chain, Arbitrum, Base, and more.',
              },
              {
                icon: '📊',
                title: 'Interactive Charts',
                desc: 'Portfolio value over time, chain distribution breakdowns, and 24h price movers — all in beautiful visualisations.',
              },
              {
                icon: '⚡',
                title: 'Real-time Data',
                desc: 'Powered by Moralis Web3 Data API for accurate, up-to-date token prices and transaction history.',
              },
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

      {/* Footer */}
      <footer className="border-t border-white/5 mt-8 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Logo size={20} />
            <span className="text-sm font-semibold text-slate-400">Tokenal</span>
          </div>
          <p className="text-xs text-slate-600">
            Onchain data by{' '}
            <a
              href="https://moralis.io"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-500 hover:text-slate-400 underline underline-offset-2"
            >
              Moralis
            </a>{' '}
            · Not financial advice
          </p>
        </div>
      </footer>
    </div>
  );
}
