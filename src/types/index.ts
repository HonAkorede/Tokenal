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
  value: string;
  valueUsd: number;
  type: 'buy' | 'sell' | 'transfer';
  gasUsed: string;
  gasPrice: string;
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

export interface SupportedChain {
  id: number;
  name: string;
  shortName: string;
  color: string;
  icon: string;
  nativeCurrency: string;
}
