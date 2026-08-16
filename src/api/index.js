// 数据源统一入口：每个数据源独立调度、独立超时，
// 由界面按「谁先返回谁先显示」的流式方式渲染。
// 单个源失败只影响它自己，不会阻塞其他源。
// 支持结果缓存（重复搜索秒开）与编号直达（DOI/PMID/arXiv）。

import { searchOpenAlex } from './openalex.js';
import { searchSemanticScholar } from './semanticscholar.js';
import { searchCrossref } from './crossref.js';
import { searchPubMed } from './pubmed.js';
import { searchArxiv } from './arxiv.js';
import { searchIEEE } from './ieee.js';
import { readCache, writeCache } from './cache.js';
export { detectIdentifier, fetchByIdentifier } from './identifier.js';

export const SOURCES = {
  all: '全部来源',
  openalex: 'OpenAlex',
  semantic: 'Semantic Scholar',
  crossref: 'Crossref',
  pubmed: 'PubMed',
  arxiv: 'arXiv',
  ieee: 'IEEE',
};

/** 数据源元信息（不含 all） */
export const SOURCE_META = {
  openalex: { label: 'OpenAlex' },
  semantic: { label: 'Semantic Scholar' },
  crossref: { label: 'Crossref' },
  pubmed: { label: 'PubMed' },
  arxiv: { label: 'arXiv' },
  ieee: { label: 'IEEE' },
};

// 「全部来源」并行检索的基础源；IEEE 是专用通道（内部已组合两个源），
// 不重复加入 all，避免重复请求。
export const ALL_SOURCES = ['openalex', 'semantic', 'crossref', 'pubmed', 'arxiv'];

const PER_PAGE = 25;

/**
 * 调度单个数据源。失败时 reject(Error)，由调用方决定如何处理。
 * 自动读写本地缓存：10 分钟内重复搜索直接命中、秒开。
 * @param {'openalex'|'semantic'|'crossref'|'pubmed'|'arxiv'} key 数据源
 * @param {string} query 关键词
 * @param {object} opts
 * @param {boolean} opts.oaOnly
 * @param {'relevance'|'year'|'citations'} opts.sort
 * @param {number} opts.page 页码（从 1 开始）
 * @returns {Promise<{papers:Array,total:number,hasMore:boolean,fromCache?:boolean}>}
 */
export async function runSource(key, query, { oaOnly = true, sort = 'relevance', page = 1 } = {}) {
  const cached = readCache(key, query, oaOnly, sort, page);
  if (cached) {
    return { papers: cached.papers || [], total: cached.total || 0, hasMore: !!cached.hasMore, fromCache: true };
  }

  let result;
  switch (key) {
    case 'openalex':
      result = await searchOpenAlex(query, { oaOnly, sort, perPage: PER_PAGE, page });
      break;

    case 'semantic': {
      result = await searchSemanticScholar(query, {
        sort,
        limit: PER_PAGE,
        offset: (page - 1) * PER_PAGE,
      });
      if (oaOnly) result.papers = result.papers.filter((p) => p.isOa);
      break;
    }

    case 'crossref':
      result = await searchCrossref(query, {
        oaOnly,
        sort,
        rows: PER_PAGE,
        offset: (page - 1) * PER_PAGE,
      });
      break;

    case 'pubmed':
      result = await searchPubMed(query, {
        oaOnly,
        sort,
        retmax: PER_PAGE,
        start: (page - 1) * PER_PAGE,
      });
      break;

    case 'arxiv': {
      const arxivSort = sort === 'citations' ? 'relevance' : sort;
      result = await searchArxiv(query, {
        sort: arxivSort,
        maxResults: PER_PAGE,
        start: (page - 1) * PER_PAGE,
      });
      break;
    }

    case 'ieee':
      result = await searchIEEE(query, { oaOnly, sort, page });
      break;

    default:
      throw new Error(`未知数据源：${key}`);
  }

  // 仅缓存成功结果（不含错误）
  if (result && !result.error) {
    writeCache(key, query, oaOnly, sort, page, {
      papers: result.papers,
      total: result.total,
      hasMore: result.hasMore,
    });
  }
  return result;
}

/**
 * 把新到达的一批结果合并进现有列表：
 * 保持原有顺序（先到先显示），按 DOI / 唯一 id 跨源去重。
 */
export function mergeAppend(prev, incoming) {
  const seen = new Set(prev.map((p) => (p.doi || p.id).toLowerCase()));
  const out = [...prev];
  for (const p of incoming) {
    const key = (p.doi || p.id).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}
