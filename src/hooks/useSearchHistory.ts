import { useState } from 'react';

const KEY = 'tokenal_search_history';
const MAX = 6;

export function useSearchHistory() {
  const [history, setHistory] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); }
    catch { return []; }
  });

  function addSearch(query: string) {
    setHistory((prev) => {
      const next = [query, ...prev.filter((q) => q.toLowerCase() !== query.toLowerCase())].slice(0, MAX);
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }

  function removeSearch(query: string) {
    setHistory((prev) => {
      const next = prev.filter((q) => q !== query);
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }

  function clearHistory() {
    localStorage.removeItem(KEY);
    setHistory([]);
  }

  return { history, addSearch, removeSearch, clearHistory };
}
