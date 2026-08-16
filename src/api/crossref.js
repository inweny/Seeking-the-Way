// Crossref 数据源：https://api.crossref.org
// 全球期刊元数据注册库，免费、支持浏览器直连（CORS: *）。
// 注：Crossref 是"元数据源"，OA 判断依赖其登记的 link/license 字段，
// 部分期刊未登记这些信息，开启「只看免费全文」时会过滤掉它们属正常现象。

import { fetchWithTimeout } from './fetch.js';

const BASE = 'https://api.crossref.org/works';
const TIMEOUT = 8000;
// Crossref 建议带 mailto 进入 polite pool
const MAILTO = 'you@example.com';

function toPaper(item) {
  const authors = (item.author || [])
    .map((a) => `${a.given || ''} ${a.family || ''}`.trim())
    .filter(Boolean);
  const venue = item['container-title']?.[0] || '';
  const year = item.issued?.['date-parts']?.[0]?.[0] || '';
  // 优先找可下载的 PDF / text-mining 链接
  const links = item.link || [];
  const pdf = links.find(
    (l) =>
      /pdf|text-mining/i.test(l['content-type'] || '') ||
      /text-mining/i.test(l['intended-application'] || ''),
  ) || links[0];
  const oaUrl = pdf?.URL || '';
  const isOa = !!oaUrl || (item.license || []).length > 0;
  const abstract = (item.abstract || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const doi = item.DOI || '';
  return {
    id: `cr:${doi}`,
    title: item.title?.[0] || '(无标题)',
    authors,
    year: String(year || ''),
    venue,
    doi,
    url: oaUrl,
    absUrl: oaUrl || `https://doi.org/${doi}`,
    citedBy: item['is-referenced-by-count'] || 0,
    abstract,
    source: 'Crossref',
    isOa,
    type: 'article',
  };
}

/**
 * 按 DOI 精确获取单篇（Crossref works/{doi}）
 */
export async function searchCrossrefByDoi(doi) {
  const res = await fetchWithTimeout(
    `https://api.crossref.org/works/${encodeURIComponent(doi)}?mailto=${encodeURIComponent(MAILTO)}`,
    TIMEOUT,
  );
  if (res.status === 404) return { papers: [], total: 0, hasMore: false };
  if (!res.ok) throw new Error(`Crossref 请求失败（HTTP ${res.status}）`);
  const data = await res.json();
  const item = data.message;
  return { papers: item ? [toPaper(item)] : [], total: item ? 1 : 0, hasMore: false };
}

/**
 * 搜索 Crossref
 * @param {string} query 关键词
 * @param {object} opts
 * @param {boolean} opts.oaOnly 只看免费全文
 * @param {'relevance'|'year'|'citations'} opts.sort 排序
 * @param {number} opts.rows 每页数量
 * @param {number} opts.offset 起始偏移
 */
export async function searchCrossref(query, { oaOnly = true, sort = 'relevance', rows = 25, offset = 0 } = {}) {
  const params = new URLSearchParams();
  params.set('query', query);
  params.set('rows', String(rows));
  if (offset > 0) params.set('offset', String(offset));
  params.set('mailto', MAILTO);
  params.set(
    'select',
    'DOI,title,author,issued,container-title,is-referenced-by-count,link,license,URL,abstract',
  );
  if (sort === 'year') {
    params.set('sort', 'published');
    params.set('order', 'desc');
  } else if (sort === 'citations') {
    params.set('sort', 'is-referenced-by-count');
    params.set('order', 'desc');
  }
  // relevance 为默认排序

  const res = await fetchWithTimeout(`${BASE}?${params.toString()}`, TIMEOUT);
  if (!res.ok) throw new Error(`Crossref 请求失败（HTTP ${res.status}）`);
  const data = await res.json();
  const items = data.message?.items || [];
  let papers = items.map(toPaper);
  if (oaOnly) papers = papers.filter((p) => p.isOa);
  const total = data.message?.['total-results'] || 0;
  return { papers, total, hasMore: offset + items.length < total };
}
