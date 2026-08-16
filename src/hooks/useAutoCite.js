import { useCallback, useEffect, useState } from 'react';

const KEY = 'paper-finder:autocite:v1';

const DEFAULTS = {
  enabled: true, // 点开文献时自动复制引用
  format: 'gb7714', // gb7714 | bibtex | ris | plain
  hint: true, // 复制后是否弹窗提示（可关闭）
};

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : {};
    return { ...DEFAULTS, ...(data && typeof data === 'object' ? data : {}) };
  } catch {
    return { ...DEFAULTS };
  }
}

/**
 * 自动引用复制设置（localStorage 持久化）：
 * - enabled：点开文献时自动把引用信息复制到剪贴板
 * - format：复制的引用格式（GB/T 7714 / BibTeX / RIS / 完整信息）
 * - hint：复制后是否弹窗提示（可设"不再提示"）
 */
export function useAutoCite() {
  const [settings, setSettings] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* 忽略 */
    }
  }, [settings]);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return { settings, updateSettings };
}
