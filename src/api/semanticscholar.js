// Semantic Scholar 数据源：https://www.semanticscholar.org/product/api
// 免费、支持浏览器直连（CORS: *）、无需注册即可用。
// 收录了 arXiv 全部预印本 + 各大出版社论文，国内访问比 arxiv.org 稳定得多。
//
// 限流说明：未注册约 100 次请求 / 5 分钟（个人检索足够用）；
// 注册免费 API Key 后可提升到 1000 次 / 5 分钟。
// 如遇到 429（请求过于频繁），界面会给出友好提示，稍等片刻即可。

import { fetchWithTimeout } from './fetch.js';

const BASE = 'https://api.semanticscholar.org/graph/v1/paper/search';
// 可选：注册 https://www.semanticscholar.org/product/api 后把 Key 填在这里（可留空）
const API_KEY = '';
const TIMEOUT = 8000;
const FIELDS =
  'title,authors,year,venue,externalIds,openAccessPdf,citationCount,abstract,url,publicationDate';

function toPaper(item) {
  const authors = (item.authors || []).map((a) => a.name).filter(Boolean);
  const venueArr = Array.isArray(item.venue) ? item.venue : item.venue ? [item.venue] : [];
  const doi = item.externalIds?.DOI || '';
  const arxivId = item.externalIds?.ArXiv || '';
  const oaPdf = item.openAccessPdf?.url || '';
  const absUrl = oaPdf || item.url || (arxivId ? `https://arxiv.org/abs/${arxivId}` : '');
  return {
    id: `ss:${item.paperId || doi || arxivId}`,
    title: item.title || '(无标题)',
    authors,
    year: item.year ? String(item.year) : item.publicationDate?.slice(0, 4) || '',
    venue: venueArr[0] || '',
    doi,
    url: oaPdf || item.url || '',
    absUrl,
    citedBy: item.citationCount || 0,
    abstract: item.abstract || '',
    source: 'Semantic Scholar',
    isOa: !!oaPdf,
    type: 'article',
  };
}

/**
 * 搜索 Semantic Scholar
 * @param {string} query 关键词
 * @param {object} opts
 * @param {'relevance'|'year'|'citations'} opts.sort 排序
 * @param {number} opts.limit 每页数量
 * @param {number} opts.offset 起始偏移
 */
export async function searchSemanticScholar(query, { sort = 'relevance', limit = 25, offset = 0 } = {}) {
  const params = new URLSearchParams();
  params.set('query', query);
  params.set('limit', String(limit));
  if (offset > 0) params.set('offset', String(offset));
  params.set('fields', FIELDS);
  if (sort === 'year') params.set('sort', 'publicationDate:desc');
  else if (sort === 'citations') params.set('sort', 'citationCount:desc');
  // relevance 为默认排序

  let url = `${BASE}?${params.toString()}`;
  if (API_KEY) url += `&x-api-key=${encodeURIComponent(API_KEY)}`;

  const res = await fetchWithTimeout(url, TIMEOUT);
  if (res.status === 429) {
    throw new Error('Semantic Scholar 请求过于频繁（429），请稍等 1 分钟再试');
  }
  if (!res.ok) throw new Error(`Semantic Scholar 请求失败（HTTP ${res.status}）`);
  const data = await res.json();
  const list = data.data || [];
  return {
    papers: list.map(toPaper),
    total: data.total ?? 0,
    hasMore: offset + list.length < (data.total ?? 0),
  };
}
