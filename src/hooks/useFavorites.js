import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'paper-finder:favorites:v1';

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/**
 * 收藏夹：数据保存在浏览器 localStorage，无需账号、无需后端。
 * 注意：清空浏览器缓存/换设备会丢失收藏。
 */
export function useFavorites() {
  const [favorites, setFavorites] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      /* 存储满或隐私模式时静默失败 */
    }
  }, [favorites]);

  const isFavorite = useCallback(
    (paper) => favorites.some((f) => f.id === paper.id),
    [favorites],
  );

  const toggleFavorite = useCallback((paper) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === paper.id);
      if (exists) return prev.filter((f) => f.id !== paper.id);
      return [paper, ...prev];
    });
  }, []);

  const removeFavorite = useCallback((id) => {
    setFavorites((prev) => prev.filter((f) => f.id !== id));
  }, []);

  return { favorites, isFavorite, toggleFavorite, removeFavorite };
}
