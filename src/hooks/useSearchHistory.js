import { useCallback, useEffect, useState } from 'react';

const KEY = 'paper-finder:history:v1';
const MAX = 10;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** 搜索历史（localStorage，最多 10 条，最新在前） */
export function useSearchHistory() {
  const [history, setHistory] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(history));
    } catch {
      /* 忽略 */
    }
  }, [history]);

  const addHistory = useCallback((term) => {
    const t = term.trim();
    if (!t) return;
    setHistory((prev) => [t, ...prev.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, MAX));
  }, []);

  const removeHistory = useCallback((term) => {
    setHistory((prev) => prev.filter((x) => x !== term));
  }, []);

  const clearHistory = useCallback(() => setHistory([]), []);

  return { history, addHistory, removeHistory, clearHistory };
}
