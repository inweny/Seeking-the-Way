// 搜索结果本地缓存：重复搜索秒开、减少 API 调用与限流风险。
// 数据保存在 localStorage（约 5MB 容量），采用近似 LRU 淘汰最旧条目。

const PREFIX = 'paper-finder:cache:';
const TTL = 10 * 60 * 1000; // 10 分钟有效
const MAX_ENTRIES = 150;

function getKey(source, query, oaOnly, sort, page) {
  return `${PREFIX}${source}|${query}|${oaOnly ? 1 : 0}|${sort}|${page}`;
}

/** 读取缓存；未命中或过期返回 null */
export function readCache(source, query, oaOnly, sort, page) {
  try {
    const key = getKey(source, query, oaOnly, sort, page);
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (Date.now() - data.ts > TTL) {
      localStorage.removeItem(key);
      return null;
    }
    // 命中即刷新时间（近似 LRU）
    data.ts = Date.now();
    localStorage.setItem(key, JSON.stringify(data));
    return data;
  } catch {
    return null;
  }
}

/** 写入缓存；超量时删除最旧条目 */
export function writeCache(source, query, oaOnly, sort, page, payload) {
  try {
    const key = getKey(source, query, oaOnly, sort, page);
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), ...payload }));
    // 淘汰最旧的：简单策略——条目过多时清空整个缓存前缀（可接受的代价）
    const keys = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    if (keys.length > MAX_ENTRIES) {
      keys.forEach((k) => localStorage.removeItem(k));
    }
  } catch {
    /* 存储满或隐私模式时静默失败 */
  }
}
