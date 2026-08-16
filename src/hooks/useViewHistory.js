import { useCallback, useEffect, useState } from 'react';

const KEY = 'paper-finder:view-history:v1';
const MAX = 100; // 最多保留 100 条

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/**
 * 浏览历史：记录用户点开查看过的论文（localStorage，最多 100 条，最近浏览在前）。
 * 记录时机：点击论文标题 / 免费全文 / DOI 链接时调用 addView。
 */
export function useViewHistory() {
  const [history, setHistory] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(history));
    } catch {
      /* 忽略 */
    }
  }, [history]);

  /** 记录一次浏览：同一篇论文更新时间为最新并移到最前 */
  const addView = useCallback((paper) => {
    if (!paper?.id) return;
    setHistory((prev) => {
      const rest = prev.filter((p) => p.id !== paper.id);
      return [{ ...paper, viewedAt: Date.now() }, ...rest].slice(0, MAX);
    });
  }, []);

  const removeView = useCallback((id) => {
    setHistory((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const clearViews = useCallback(() => setHistory([]), []);

  return { history, addView, removeView, clearViews };
}
