// IEEE 检索通道（双模式）：
// 1. 官方模式：已配置 IEEE Xplore Metadata API Key 时，直连
//    https://ieeexploreapi.ieee.org（真实 IEEE Xplore 数据）
// 2. 回退模式：无 Key 或官方 API 不可用时，用 OpenAlex（来源名过滤）
//    + Semantic Scholar（venue 过滤）组合，无需任何 Key。
//
// Key 申请：https://developer.ieee.org 注册 → 申请 API Key（免费，人工审批）。
// 保存位置：浏览器 localStorage（不写入代码/仓库）。

import { fetchWithTimeout } from './fetch.js';
import { searchOpenAlex } from './openalex.js';
import { searchSemanticScholar } from './semanticscholar.js';

const IEEE_API = 'https://ieeexploreapi.ieee.org/api/v1/search/articles';
const KEY_STORAGE = 'paper-finder:ieee-key';
const TIMEOUT = 8000;
const PER_PAGE = 25;

export function getIeeeKey() {
  try {
    return localStorage.getItem(KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setIeeeKey(key) {
  try {
    if (key && key.trim()) localStorage.setItem(KEY_STORAGE, key.trim());
    else localStorage.removeItem(KEY_STORAGE);
  } catch {
    /* 忽略 */
  }
}

function toPaper(a) {
  const authors = (a.authors || []).map((x) => x.full_name || x.preferred_name).filter(Boolean);
  const articleNumber = a.article_number || a.articleId || '';
  const doi = a.doi || '';
  const pdfUrl = a.pdf_url || '';
  return {
    id: `ieee:${articleNumber || doi || a.article_number || Math.random().toString(36).slice(2, 8)}`,
    title: a.title || a.article_title || '(无标题)',
    authors,
    year: a.publication_year ? String(a.publication_year) : '',
    venue: a.publication_title || '',
    doi,
    url: pdfUrl,
    absUrl: pdfUrl || (articleNumber ? `https://ieeexplore.ieee.org/document/${articleNumber}` : ''),
    citedBy: 0, // 官方 API 不提供被引数
    abstract: a.abstract || '',
    source: 'IEEE',
    isOa: !!a.is_open_access,
    type: 'article',
  };
}

/** 官方模式：直连 IEEE Xplore Metadata API */
async function searchIeeeOfficial(query, { oaOnly = true, sort = 'relevance', page = 1 } = {}) {
  const key = getIeeeKey();
  if (!key) throw new Error('未配置 IEEE API Key');

  const params = new URLSearchParams();
  params.set('apikey', key);
  params.set('format', 'json');
  params.set('querytext', query);
  params.set('max_records', String(PER_PAGE));
  params.set('start_record', String((page - 1) * PER_PAGE + 1));
  if (sort === 'year') {
    params.set('sort_field', 'publication_year');
    params.set('sort_order', 'desc');
  }
  // citations：官方 API 无被引字段，退化为相关度

  const res = await fetchWithTimeout(`${IEEE_API}?${params.toString()}`, TIMEOUT);
  if (!res.ok) throw new Error(`IEEE Xplore API 请求失败（HTTP ${res.status}）`);
  const data = await res.json();
  const list = data.articles || [];
  let papers = list.map(toPaper);
  if (oaOnly) papers = papers.filter((p) => p.isOa);
  const total = data.total_records || papers.length;
  return { papers, total, hasMore: (page - 1) * PER_PAGE + list.length < total };
}

/** 回退模式：公开元数据组合通道（原实现） */
async function searchIeeeFallback(query, { oaOnly = true, sort = 'relevance', page = 1 } = {}) {
  const jobs = [
    searchOpenAlex(query, {
      oaOnly,
      sort,
      perPage: PER_PAGE,
      page,
      extraFilter: 'locations.source.display_name.search:ieee',
    }).catch((err) => ({
      papers: [],
      total: 0,
      hasMore: false,
      error: `OpenAlex：${err.message}`,
    })),
    searchSemanticScholar(query, {
      sort,
      limit: PER_PAGE,
      offset: (page - 1) * PER_PAGE,
    })
      .then((r) => {
        r.papers = r.papers.filter((p) => p.venue && p.venue.toLowerCase().includes('ieee'));
        if (oaOnly) r.papers = r.papers.filter((p) => p.isOa);
        return r;
      })
      .catch((err) => ({
        papers: [],
        total: 0,
        hasMore: false,
        error: `Semantic Scholar：${err.message}`,
      })),
  ];

  const results = await Promise.all(jobs);
  const errors = results.map((r) => r.error).filter(Boolean);
  const seen = new Set();
  const papers = [];
  for (const r of results) {
    for (const p of r.papers || []) {
      const key = (p.doi || p.id).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      papers.push(p);
    }
  }
  const total = results.reduce((s, r) => s + (r.total || 0), 0);
  const hasMore = results.some((r) => r.hasMore);
  return { papers, total, hasMore, errors };
}

export async function searchIEEE(query, opts = {}) {
  // 已配置 Key：优先官方 API，失败自动回退
  if (getIeeeKey()) {
    try {
      return await searchIeeeOfficial(query, opts);
    } catch (err) {
      const fallback = await searchIeeeFallback(query, opts);
      fallback.errors = [
        ...(fallback.errors || []),
        `IEEE 官方 API 不可用（${err.message}），已自动改用公开元数据通道`,
      ];
      return fallback;
    }
  }
  return searchIeeeFallback(query, opts);
}
