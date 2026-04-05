/** Chain-aware block explorer URLs */

const EXPLORER_BASE: Record<string, string> = {
  Ethereum:    'https://etherscan.io',
  Polygon:     'https://polygonscan.com',
  'BNB Chain': 'https://bscscan.com',
  Arbitrum:    'https://arbiscan.io',
  Optimism:    'https://optimistic.etherscan.io',
  Base:        'https://basescan.org',
  Avalanche:   'https://snowtrace.io',
};

function base(chain?: string): string {
  return EXPLORER_BASE[chain ?? ''] ?? 'https://etherscan.io';
}

export function explorerTx(chain: string | undefined, hash: string): string {
  return `${base(chain)}/tx/${hash}`;
}

export function explorerToken(chain: string | undefined, address: string): string {
  return `${base(chain)}/token/${address}`;
}

export function explorerAddress(chain: string | undefined, address: string): string {
  return `${base(chain)}/address/${address}`;
}
