// 数据源统一入口：每个数据源独立调度、独立超时，
// 由界面按「谁先返回谁先显示」的流式方式渲染。
// 单个源失败只影响它自己，不会阻塞其他源。

import { searchOpenAlex } from './openalex.js';
import { searchSemanticScholar } from './semanticscholar.js';
import { searchCrossref } from './crossref.js';
import { searchPubMed } from './pubmed.js';
import { searchArxiv } from './arxiv.js';

export const SOURCES = {
  all: '全部来源',
  openalex: 'OpenAlex',
  semantic: 'Semantic Scholar',
  crossref: 'Crossref',
  pubmed: 'PubMed',
  arxiv: 'arXiv',
};

/** 数据源元信息（不含 all） */
export const SOURCE_META = {
  openalex: { label: 'OpenAlex' },
  semantic: { label: 'Semantic Scholar' },
  crossref: { label: 'Crossref' },
  pubmed: { label: 'PubMed' },
  arxiv: { label: 'arXiv' },
};

export const ALL_SOURCES = Object.keys(SOURCE_META);

const PER_PAGE = 25;

/**
 * 调度单个数据源。失败时 reject(Error)，由调用方决定如何处理。
 * @param {'openalex'|'semantic'|'crossref'|'pubmed'|'arxiv'} key 数据源
 * @param {string} query 关键词
 * @param {object} opts
 * @param {boolean} opts.oaOnly
 * @param {'relevance'|'year'|'citations'} opts.sort
 * @param {number} opts.page 页码（从 1 开始）
 */
export async function runSource(key, query, { oaOnly = true, sort = 'relevance', page = 1 } = {}) {
  switch (key) {
    case 'openalex':
      return await searchOpenAlex(query, { oaOnly, sort, perPage: PER_PAGE, page });

    case 'semantic': {
      const r = await searchSemanticScholar(query, {
        sort,
        limit: PER_PAGE,
        offset: (page - 1) * PER_PAGE,
      });
      if (oaOnly) r.papers = r.papers.filter((p) => p.isOa);
      return r;
    }

    case 'crossref':
      return await searchCrossref(query, {
        oaOnly,
        sort,
        rows: PER_PAGE,
        offset: (page - 1) * PER_PAGE,
      });

    case 'pubmed':
      return await searchPubMed(query, {
        oaOnly,
        sort,
        retmax: PER_PAGE,
        start: (page - 1) * PER_PAGE,
      });

    case 'arxiv': {
      const arxivSort = sort === 'citations' ? 'relevance' : sort;
      return await searchArxiv(query, {
        sort: arxivSort,
        maxResults: PER_PAGE,
        start: (page - 1) * PER_PAGE,
      });
    }

    default:
      throw new Error(`未知数据源：${key}`);
  }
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
