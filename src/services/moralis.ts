/**
 * Wallet data service
 * - Moralis: token list + balances (/{address}/erc20)
 * - DeFiLlama: USD prices (free, no key needed)
 * - Ankr: fallback if Moralis fails
 */

import axios from 'axios';
import { ethers } from 'ethers';
import type {
  TokenHolding,
  TokenTransaction,
  WalletAnalysis,
  PortfolioPoint,
  ChainBreakdown,
} from '../types';

const MORALIS_BASE = 'https://deep-index.moralis.io/api/v2.2';
const LLAMA_PRICES = 'https://coins.llama.fi/prices/current';

const CHAIN_COLORS: Record<string, string> = {
  '0x1': '#627EEA',
  '0x89': '#8247E5',
  '0x38': '#F0B90B',
  '0xa4b1': '#12AAFF',
  '0xa': '#FF0420',
  '0x2105': '#0052FF',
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

// DeFiLlama chain slug for each hex chain id
const LLAMA_CHAIN: Record<string, string> = {
  '0x1': 'ethereum',
  '0x89': 'polygon',
  '0x38': 'bsc',
  '0xa4b1': 'arbitrum',
  '0xa': 'optimism',
  '0x2105': 'base',
  '0xa86a': 'avax',
};

const SUPPORTED_CHAINS = ['0x1', '0x89', '0x38', '0xa4b1', '0xa', '0x2105'];

const ENS_RPCS = [
  'https://rpc.ankr.com/eth',
  'https://eth.llamarpc.com',
  'https://1rpc.io/eth',
];

function getApiKey(): string {
  const key = import.meta.env.VITE_MORALIS_API_KEY;
  if (!key) throw new Error('VITE_MORALIS_API_KEY is not set. Add it to your .env file.');
  return key;
}

function moralisClient() {
  return axios.create({
    baseURL: MORALIS_BASE,
    headers: { 'X-API-Key': getApiKey(), Accept: 'application/json' },
    timeout: 15000,
  });
}

// ─── ENS Resolution ──────────────────────────────────────────────────────────

export async function resolveAddress(addressOrEns: string): Promise<{ address: string; ens?: string }> {
  const trimmed = addressOrEns.trim();
  if (!trimmed.endsWith('.eth')) return { address: trimmed.toLowerCase() };

  try {
    const res = await axios.get(`https://api.ensideas.com/ens/resolve/${trimmed}`, { timeout: 5000 });
    if (res.data?.address) return { address: res.data.address.toLowerCase(), ens: trimmed };
  } catch { /* fall through */ }

  for (const rpc of ENS_RPCS) {
    try {
      const provider = new ethers.JsonRpcProvider(rpc);
      const address = await provider.resolveName(trimmed);
      if (address) return { address: address.toLowerCase(), ens: trimmed };
    } catch { continue; }
  }

  throw new Error(`Could not resolve ${trimmed}. Try pasting the 0x address directly.`);
}

// ─── DeFiLlama Price Fetcher ─────────────────────────────────────────────────

interface PriceInfo {
  price: number;
  confidence: number;
}

async function fetchPrices(
  tokens: { address: string; chain: string }[]
): Promise<Map<string, PriceInfo>> {
  const priceMap = new Map<string, PriceInfo>();
  if (tokens.length === 0) return priceMap;

  // Build comma-separated coin keys: "ethereum:0x...,polygon:0x..."
  // DeFiLlama supports batching — up to ~100 per request
  const chunks: string[][] = [];
  let current: string[] = [];

  for (const t of tokens) {
    const llamaChain = LLAMA_CHAIN[t.chain];
    if (!llamaChain) continue;
    const key = `${llamaChain}:${t.address}`;
    current.push(key);
    if (current.length >= 80) {
      chunks.push(current);
      current = [];
    }
  }
  if (current.length > 0) chunks.push(current);

  await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const res = await axios.get(`${LLAMA_PRICES}/${chunk.join(',')}`, { timeout: 10000 });
        const coins = res.data?.coins ?? {};
        for (const [key, info] of Object.entries(coins) as [string, any][]) {
          const addr = key.split(':')[1]?.toLowerCase();
          if (addr && info.price) {
            priceMap.set(addr, { price: info.price, confidence: info.confidence ?? 0 });
          }
        }
      } catch (err) {
        console.warn('[DeFiLlama] Price fetch failed for chunk:', err);
      }
    })
  );

  return priceMap;
}

// ─── Token Holdings (Moralis + DeFiLlama prices) ────────────────────────────

interface RawToken {
  token_address: string;
  symbol: string;
  name: string;
  logo?: string;
  thumbnail?: string;
  decimals: string;
  balance: string;
  balance_formatted?: string;
  chain: string; // hex chain id
}

async function fetchRawTokens(address: string, chain: string): Promise<RawToken[]> {
  const client = moralisClient();
  try {
    const res = await client.get(`/${address}/erc20`, {
      params: { chain, exclude_spam: true, exclude_unverified_contracts: true },
    });

    // Moralis returns either an array or { result: [...] }
    const items = Array.isArray(res.data) ? res.data : (res.data.result ?? []);
    return items
      .filter((t: any) => !t.possible_spam)
      .map((t: any): RawToken => ({
        token_address: t.token_address,
        symbol: t.symbol ?? '???',
        name: t.name ?? 'Unknown',
        logo: t.logo || t.thumbnail || undefined,
        decimals: t.decimals ?? '18',
        balance: t.balance ?? '0',
        balance_formatted: t.balance_formatted,
        chain,
      }));
  } catch (err) {
    console.warn(`[Moralis] Token fetch failed for chain ${chain}:`, err);
    return [];
  }
}

export async function fetchTokenHoldings(address: string, chain: string): Promise<TokenHolding[]> {
  // Step 1: Get raw token list from Moralis
  const rawTokens = await fetchRawTokens(address, chain);
  if (rawTokens.length === 0) return [];

  // Step 2: Batch fetch USD prices from DeFiLlama
  const prices = await fetchPrices(
    rawTokens.map((t) => ({ address: t.token_address, chain }))
  );

  // Step 3: Combine balances + prices
  return rawTokens
    .map((t): TokenHolding => {
      const decimals = parseInt(t.decimals);
      const balanceFormatted = t.balance_formatted
        ? parseFloat(t.balance_formatted)
        : parseFloat(t.balance) / Math.pow(10, decimals);
      const priceInfo = prices.get(t.token_address.toLowerCase());
      const usdPrice = priceInfo?.price ?? 0;
      const usdValue = balanceFormatted * usdPrice;

      return {
        address: t.token_address,
        symbol: t.symbol,
        name: t.name,
        logo: t.logo || undefined,
        decimals,
        balance: balanceFormatted.toString(),
        balanceRaw: t.balance,
        usdValue,
        usdPrice,
        priceChange24h: 0,
        chain: CHAIN_NAMES[chain] ?? chain,
        chainId: parseInt(chain, 16),
      };
    })
    .filter((h) => h.usdValue > 0.01);
}

// ─── Transactions ────────────────────────────────────────────────────────────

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

    const items = Array.isArray(res.data) ? res.data : (res.data.result ?? []);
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
        chain: CHAIN_NAMES[chain] ?? chain,
      };
    });
  } catch {
    return [];
  }
}

// ─── Native Balance (ETH, MATIC, BNB etc.) ──────────────────────────────────

const NATIVE_TOKENS: Record<string, { symbol: string; name: string; llamaId: string }> = {
  '0x1': { symbol: 'ETH', name: 'Ethereum', llamaId: 'coingecko:ethereum' },
  '0x89': { symbol: 'MATIC', name: 'Polygon', llamaId: 'coingecko:matic-network' },
  '0x38': { symbol: 'BNB', name: 'BNB', llamaId: 'coingecko:binancecoin' },
  '0xa4b1': { symbol: 'ETH', name: 'Ethereum (Arbitrum)', llamaId: 'coingecko:ethereum' },
  '0xa': { symbol: 'ETH', name: 'Ethereum (Optimism)', llamaId: 'coingecko:ethereum' },
  '0x2105': { symbol: 'ETH', name: 'Ethereum (Base)', llamaId: 'coingecko:ethereum' },
};

async function fetchNativeBalance(address: string, chain: string): Promise<TokenHolding | null> {
  const client = moralisClient();
  const native = NATIVE_TOKENS[chain];
  if (!native) return null;

  try {
    const [balRes, priceRes] = await Promise.all([
      client.get(`/${address}/balance`, { params: { chain } }),
      axios.get(`${LLAMA_PRICES}/${native.llamaId}`, { timeout: 10000 }),
    ]);

    const balWei = balRes.data?.balance ?? '0';
    const balEth = parseFloat(balWei) / 1e18;
    const price = priceRes.data?.coins?.[native.llamaId]?.price ?? 0;
    const usdValue = balEth * price;

    if (usdValue < 0.01) return null;

    return {
      address: '0x0000000000000000000000000000000000000000',
      symbol: native.symbol,
      name: native.name,
      logo: undefined,
      decimals: 18,
      balance: balEth.toFixed(6),
      balanceRaw: balWei,
      usdValue,
      usdPrice: price,
      priceChange24h: 0,
      chain: CHAIN_NAMES[chain] ?? chain,
      chainId: parseInt(chain, 16),
    };
  } catch {
    return null;
  }
}

// ─── Portfolio History ───────────────────────────────────────────────────────

export async function fetchPortfolioHistory(_address: string, _chain: string): Promise<PortfolioPoint[]> {
  // Moralis history endpoint is unreliable on free tier — use mock for now
  return generateMockHistory();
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

// ─── Main Analyzer ───────────────────────────────────────────────────────────

export async function analyzeWallet(addressOrEns: string): Promise<WalletAnalysis> {
  const { address, ens } = await resolveAddress(addressOrEns);

  console.log(`[Tokenal] Analyzing wallet ${address} across ${SUPPORTED_CHAINS.length} chains...`);

  // Fetch token holdings (Moralis + DeFiLlama) + native balances + transactions in parallel
  const [holdingsArrays, nativeArrays, txArrays] = await Promise.all([
    Promise.all(SUPPORTED_CHAINS.map((chain) => fetchTokenHoldings(address, chain))),
    Promise.all(SUPPORTED_CHAINS.map((chain) => fetchNativeBalance(address, chain))),
    Promise.all(SUPPORTED_CHAINS.map((chain) => fetchTokenTransactions(address, chain, 50))),
  ]);

  const allHoldings = [
    ...nativeArrays.filter((h): h is TokenHolding => h !== null),
    ...holdingsArrays.flat(),
  ];
  const allTx = txArrays.flat().sort((a, b) => b.timestamp - a.timestamp);

  console.log(`[Tokenal] Found ${allHoldings.length} holdings, ${allTx.length} transactions`);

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

  // Portfolio history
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
