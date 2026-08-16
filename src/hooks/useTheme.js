import { useEffect, useState } from 'react';

const KEY = 'paper-finder:theme:v1';

function getInitial() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* 忽略 */
  }
  // 默认跟随系统
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * 深色模式：手动切换（记忆在 localStorage），未设置时跟随系统。
 * @returns {[string, (t:string)=>void]}
 */
export function useTheme() {
  const [theme, setThemeState] = useState(getInitial);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* 忽略 */
    }
  }, [theme]);

  // 未手动设置过时，跟随系统切换
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const onChange = (e) => {
      try {
        if (!localStorage.getItem(KEY)) setThemeState(e.matches ? 'dark' : 'light');
      } catch {
        setThemeState(e.matches ? 'dark' : 'light');
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setTheme = (t) => setThemeState(t);
  return [theme, setTheme];
}
