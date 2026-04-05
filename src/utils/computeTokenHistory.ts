import type { TokenTransaction, TokenHolding, TokenHistoryEntry } from '../types';

export function computeTokenHistory(
  transactions: TokenTransaction[],
  holdings: TokenHolding[]
): TokenHistoryEntry[] {
  // Build a set of currently-held token addresses (lowercase)
  const heldAddresses = new Set(holdings.map((h) => h.address.toLowerCase()));

  // Map token address → chain name from holdings + transactions
  const chainByToken = new Map<string, string>();
  for (const h of holdings) chainByToken.set(h.address.toLowerCase(), h.chain);

  // Group transactions by tokenAddress
  const map = new Map<string, TokenTransaction[]>();
  for (const tx of transactions) {
    const key = tx.tokenAddress.toLowerCase();
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(tx);
  }

  const results: TokenHistoryEntry[] = [];

  for (const [addr, txs] of map) {
    // Sort oldest → newest
    const sorted = [...txs].sort((a, b) => a.timestamp - b.timestamp);

    const buys  = sorted.filter((t) => t.type === 'buy');
    const sells = sorted.filter((t) => t.type === 'sell');

    if (buys.length === 0) continue; // only received; skip

    const firstBuy     = sorted[0].timestamp;
    const lastActivity = sorted[sorted.length - 1].timestamp;
    const holdDays     = Math.round((lastActivity - firstBuy) / (1000 * 60 * 60 * 24));

    const totalBoughtUsd = buys.reduce((s, t) => s + (t.valueUsd ?? 0), 0);
    const totalSoldUsd   = sells.reduce((s, t) => s + (t.valueUsd ?? 0), 0);

    const isHolding = heldAddresses.has(addr);

    // Get chain from holdings first, fall back to first transaction's chain
    const chain = chainByToken.get(addr) ?? sorted[0]?.chain ?? 'Unknown';

    results.push({
      tokenAddress: addr,
      symbol: sorted[0].tokenSymbol,
      name:   sorted[0].tokenName,
      logo:   sorted[0]?.tokenLogo,
      chain,
      status: isHolding ? 'holding' : 'exited',
      firstBuy,
      lastActivity,
      holdDays,
      buyCount:  buys.length,
      sellCount: sells.length,
      totalBoughtUsd,
      totalSoldUsd,
      transactions: sorted,
    });
  }

  // Sort: currently holding first, then by first-buy recency
  return results.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'holding' ? -1 : 1;
    return b.firstBuy - a.firstBuy;
  });
}
