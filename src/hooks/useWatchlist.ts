import { useState } from 'react';

const KEY = 'tokenal_watchlist';

export interface WatchlistItem {
  address: string;
  ens?: string;
  label: string;       // ens name or shortened address
  totalValueUsd: number;
  addedAt: number;
}

export function useWatchlist() {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); }
    catch { return []; }
  });

  function addToWatchlist(item: WatchlistItem) {
    setWatchlist((prev) => {
      if (prev.find((w) => w.address.toLowerCase() === item.address.toLowerCase())) return prev;
      const next = [item, ...prev];
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }

  function removeFromWatchlist(address: string) {
    setWatchlist((prev) => {
      const next = prev.filter((w) => w.address.toLowerCase() !== address.toLowerCase());
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }

  function isWatched(address: string) {
    return watchlist.some((w) => w.address.toLowerCase() === address.toLowerCase());
  }

  return { watchlist, addToWatchlist, removeFromWatchlist, isWatched };
}
