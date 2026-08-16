// OpenAlex 数据源：https://developers.openalex.org
// 免费、无需 API Key、支持浏览器直连（CORS: *）。
// 已收录 arXiv 全部预印本，国内访问通常比 arxiv.org 稳定。

import { fetchWithTimeout } from './fetch.js';

const BASE = 'https://api.openalex.org/works';
// polite pool：带上真实邮箱可进入更高优先级的请求池（推荐换成你自己的邮箱）
const MAILTO = 'you@example.com';
const TIMEOUT = 8000;

/** 把 OpenAlex 的 abstract_inverted_index 还原成正文摘要 */
function reconstructAbstract(invertedIndex) {
  if (!invertedIndex) return '';
  const words = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const pos of positions) words[pos] = word;
  }
  return words.filter(Boolean).join(' ');
}

function toPaper(work) {
  const authors = (work.authorships || []).map((a) => a.author?.display_name).filter(Boolean);
  const venue = work.primary_location?.source?.display_name || '';
  const doi = work.doi ? work.doi.replace(/^https?:\/\/doi\.org\//i, '') : '';
  const oa = work.open_access || {};
  const bestOa = work.best_oa_location || {};
  const pdfUrl = bestOa.pdf_url || oa.oa_url || '';
  return {
    id: doi ? `oa:${doi}` : `oa:${work.id}`,
    title: work.title || work.display_name || '(无标题)',
    authors,
    year: work.publication_year || work.publication_date?.slice(0, 4) || '',
    venue,
    doi,
    url: pdfUrl || oa.oa_url || work.landing_page_url || '',
    absUrl: work.landing_page_url || (doi ? `https://doi.org/${doi}` : ''),
    citedBy: work.cited_by_count || 0,
    abstract: reconstructAbstract(work.abstract_inverted_index),
    source: 'OpenAlex',
    isOa: !!oa.is_oa,
    type: work.type || 'article',
  };
}

/**
 * 按 DOI 精确获取单篇（OpenAlex filter=doi）
 */
export async function searchOpenAlexByDoi(doi) {
  const params = new URLSearchParams();
  params.set('filter', `doi:${doi}`);
  params.set('per-page', '1');
  params.set('mailto', MAILTO);

  const res = await fetchWithTimeout(`${BASE}?${params.toString()}`, TIMEOUT);
  if (!res.ok) throw new Error(`OpenAlex 请求失败（HTTP ${res.status}）`);
  const data = await res.json();
  return {
    papers: (data.results || []).map(toPaper),
    total: data.meta?.count ?? 0,
    hasMore: false,
  };
}

/**
 * 搜索 OpenAlex
 * @param {string} query 关键词
 * @param {object} opts
 * @param {boolean} opts.oaOnly 只看免费全文
 * @param {'relevance'|'year'|'citations'} opts.sort 排序
 * @param {number} opts.perPage 每页数量
 * @param {number} opts.page 页码（从 1 开始）
 * @param {string} opts.extraFilter 附加过滤条件（如限定来源）
 */
export async function searchOpenAlex(query, { oaOnly = true, sort = 'relevance', perPage = 25, page = 1, extraFilter } = {}) {
  const params = new URLSearchParams();
  params.set('search', query);
  params.set('per-page', String(perPage));

  const filters = [];
  if (oaOnly) filters.push('open_access.is_oa:true');
  filters.push('type:article|preprint|review'); // 只要论文类
  if (extraFilter) filters.push(extraFilter);
  if (filters.length) params.set('filter', filters.join(','));
  params.set('page', String(page));
  params.set('mailto', MAILTO);

  if (sort === 'year') params.set('sort', 'publication_date:desc');
  else if (sort === 'citations') params.set('sort', 'cited_by_count:desc');
  // relevance 为默认排序，无需显式指定

  const res = await fetchWithTimeout(`${BASE}?${params.toString()}`, TIMEOUT);
  if (!res.ok) throw new Error(`OpenAlex 请求失败（HTTP ${res.status}）`);
  const data = await res.json();
  return {
    papers: (data.results || []).map(toPaper),
    total: data.meta?.count ?? 0,
    hasMore: data.meta?.count > page * perPage,
  };
}
