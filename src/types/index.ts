export interface TokenHolding {
  address: string;
  symbol: string;
  name: string;
  logo?: string;
  decimals: number;
  balance: string;
  balanceRaw: string;
  usdValue: number;
  usdPrice: number;
  priceChange24h: number;
  chain: string;
  chainId: number;
}

export interface TokenTransaction {
  hash: string;
  blockNumber: number;
  timestamp: number;
  from: string;
  to: string;
  tokenAddress: string;
  tokenSymbol: string;
  tokenName: string;
  tokenLogo?: string;
  value: string;
  valueUsd: number;
  type: 'buy' | 'sell' | 'transfer';
  chain?: string;
}

export interface WalletAnalysis {
  address: string;
  ens?: string;
  totalValueUsd: number;
  totalTokens: number;
  topGainer: TokenHolding | null;
  topLoser: TokenHolding | null;
  holdings: TokenHolding[];
  transactions: TokenTransaction[];
  portfolioHistory: PortfolioPoint[];
  chainBreakdown: ChainBreakdown[];
  lastUpdated: number;
}

export interface PortfolioPoint {
  date: string;
  value: number;
}

export interface ChainBreakdown {
  chain: string;
  chainId: number;
  valueUsd: number;
  tokenCount: number;
  color: string;
}

export interface TokenHistoryEntry {
  tokenAddress: string;
  symbol: string;
  name: string;
  logo?: string;
  chain: string;
  status: 'holding' | 'exited';
  firstBuy: number;        // timestamp ms
  lastActivity: number;    // timestamp ms
  holdDays: number;        // total days held
  buyCount: number;
  sellCount: number;
  totalBoughtUsd: number;
  totalSoldUsd: number;
  transactions: import('./index').TokenTransaction[];
}

export interface SupportedChain {
  id: number;
  name: string;
  shortName: string;
  color: string;
  icon: string;
  nativeCurrency: string;
}
