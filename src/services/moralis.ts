/**
 * Moralis Web3 Data API wrapper
 * Free tier: 40,000 CUs/day — sufficient for demo usage.
 * Set VITE_MORALIS_API_KEY in your .env file.
 */

import axios from 'axios';
import type {
  TokenHolding,
  TokenTransaction,
  WalletAnalysis,
  PortfolioPoint,
  ChainBreakdown,
} from '../types';

const BASE_URL = 'https://deep-index.moralis.io/api/v2.2';

const CHAIN_COLORS: Record<string, string> = {
  eth: '#627EEA',
  '0x1': '#627EEA',
  polygon: '#8247E5',
  '0x89': '#8247E5',
  bsc: '#F0B90B',
  '0x38': '#F0B90B',
  arbitrum: '#2D374B',
  '0xa4b1': '#12AAFF',
  optimism: '#FF0420',
  '0xa': '#FF0420',
  base: '#0052FF',
  '0x2105': '#0052FF',
  avalanche: '#E84142',
  '0xa86a': '#E84142',
};

const CHAIN_NAMES: Record<string, string> = {
  '0x1': 'Ethereum',
  '0x89': 'Polygon',
  '0x38': 'BNB Chain',
  '0xa4b1': 'Arbitrum',
  '0xa': 'Optimism',
  '0x2105': 'Base',
  '0xa86a': 'Avalanche',
};

const SUPPORTED_CHAINS = ['0x1', '0x89', '0x38', '0xa4b1', '0xa', '0x2105'];

function getApiKey(): string {
  const key = import.meta.env.VITE_MORALIS_API_KEY;
  if (!key) throw new Error('VITE_MORALIS_API_KEY is not set. Add it to your .env file.');
  return key;
}

function moralisClient() {
  return axios.create({
    baseURL: BASE_URL,
    headers: {
      'X-API-Key': getApiKey(),
      Accept: 'application/json',
    },
  });
}

export async function resolveAddress(addressOrEns: string): Promise<{ address: string; ens?: string }> {
  const trimmed = addressOrEns.trim().toLowerCase();
  if (trimmed.endsWith('.eth')) {
    const client = moralisClient();
    const res = await client.get(`/resolve/${trimmed}`);
    return { address: res.data.address, ens: trimmed };
  }
  return { address: trimmed };
}

export async function fetchTokenHoldings(address: string, chain: string): Promise<TokenHolding[]> {
  const client = moralisClient();
  try {
    const res = await client.get(`/${address}/erc20`, {
      params: { chain, exclude_spam: true, exclude_unverified_contracts: true },
    });

    const items = res.data.result ?? [];
    return items
      .filter((t: any) => t.usd_value && parseFloat(t.usd_value) > 0.01)
      .map((t: any): TokenHolding => ({
        address: t.token_address,
        symbol: t.symbol ?? '???',
        name: t.name ?? 'Unknown',
        logo: t.logo || t.thumbnail || undefined,
        decimals: parseInt(t.decimals ?? '18'),
        balance: t.balance_formatted ?? '0',
        balanceRaw: t.balance ?? '0',
        usdValue: parseFloat(t.usd_value ?? '0'),
        usdPrice: parseFloat(t.usd_price ?? '0'),
        priceChange24h: parseFloat(t.usd_price_24hr_percent_change ?? '0'),
        chain: CHAIN_NAMES[chain] ?? chain,
        chainId: parseInt(chain, 16),
      }));
  } catch {
    return [];
  }
}

export async function fetchTokenTransactions(
  address: string,
  chain: string,
  limit = 100
): Promise<TokenTransaction[]> {
  const client = moralisClient();
  try {
    const res = await client.get(`/${address}/erc20/transfers`, {
      params: { chain, limit, order: 'DESC' },
    });

    const items = res.data.result ?? [];
    return items.map((t: any): TokenTransaction => {
      const isReceive = t.to_address?.toLowerCase() === address.toLowerCase();
      return {
        hash: t.transaction_hash,
        blockNumber: parseInt(t.block_number),
        timestamp: new Date(t.block_timestamp).getTime(),
        from: t.from_address,
        to: t.to_address,
        tokenAddress: t.address,
        tokenSymbol: t.token_symbol ?? '???',
        tokenName: t.token_name ?? 'Unknown',
        value: t.value_decimal ?? '0',
        valueUsd: parseFloat(t.value_usd ?? '0'),
        type: isReceive ? 'buy' : 'sell',
        gasUsed: t.transaction_fee ?? '0',
        gasPrice: t.gas_price ?? '0',
      };
    });
  } catch {
    return [];
  }
}

export async function fetchPortfolioHistory(address: string, chain: string): Promise<PortfolioPoint[]> {
  const client = moralisClient();
  try {
    const res = await client.get(`/wallets/${address}/history`, {
      params: { chain, days: 30 },
    });
    const items = res.data.result ?? [];
    return items.map((p: any) => ({
      date: new Date(p.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: parseFloat(p.total_usd_value ?? '0'),
    }));
  } catch {
    // Return generated mock history if endpoint unavailable
    return generateMockHistory();
  }
}

function generateMockHistory(): PortfolioPoint[] {
  const points: PortfolioPoint[] = [];
  let val = 5000 + Math.random() * 10000;
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    val += (Math.random() - 0.45) * val * 0.05;
    points.push({
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: Math.max(100, val),
    });
  }
  return points;
}

export async function analyzeWallet(addressOrEns: string): Promise<WalletAnalysis> {
  const { address, ens } = await resolveAddress(addressOrEns);

  // Fetch from all supported chains in parallel
  const [holdingsArrays, txArrays] = await Promise.all([
    Promise.all(SUPPORTED_CHAINS.map((chain) => fetchTokenHoldings(address, chain))),
    Promise.all(SUPPORTED_CHAINS.map((chain) => fetchTokenTransactions(address, chain, 50))),
  ]);

  const allHoldings = holdingsArrays.flat();
  const allTx = txArrays.flat().sort((a, b) => b.timestamp - a.timestamp);

  const totalValueUsd = allHoldings.reduce((s, h) => s + h.usdValue, 0);

  const sorted = [...allHoldings].sort((a, b) => b.priceChange24h - a.priceChange24h);
  const topGainer = sorted[0] ?? null;
  const topLoser = sorted[sorted.length - 1] ?? null;

  // Chain breakdown
  const chainMap = new Map<string, ChainBreakdown>();
  for (const h of allHoldings) {
    const key = h.chain;
    const existing = chainMap.get(key);
    if (existing) {
      existing.valueUsd += h.usdValue;
      existing.tokenCount += 1;
    } else {
      const chainHex = `0x${h.chainId.toString(16)}`;
      chainMap.set(key, {
        chain: h.chain,
        chainId: h.chainId,
        valueUsd: h.usdValue,
        tokenCount: 1,
        color: CHAIN_COLORS[chainHex] ?? '#6b7280',
      });
    }
  }

  // Portfolio history (use primary chain or eth)
  const portfolioHistory = await fetchPortfolioHistory(address, '0x1');

  return {
    address,
    ens,
    totalValueUsd,
    totalTokens: allHoldings.length,
    topGainer,
    topLoser,
    holdings: allHoldings.sort((a, b) => b.usdValue - a.usdValue),
    transactions: allTx,
    portfolioHistory,
    chainBreakdown: Array.from(chainMap.values()).sort((a, b) => b.valueUsd - a.valueUsd),
    lastUpdated: Date.now(),
  };
}
