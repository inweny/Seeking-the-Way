// IEEE 专属搜索通道：
// IEEE Xplore 官方 API 需申请 API Key，这里用两个免费公开数据源组合实现：
// 1. OpenAlex：服务端过滤 来源名称包含 "IEEE"（locations.source.display_name.search）
// 2. Semantic Scholar：客户端过滤 venue 包含 "IEEE"
// 两者并行、结果去重，无需任何 Key。

import { searchOpenAlex } from './openalex.js';
import { searchSemanticScholar } from './semanticscholar.js';

const PER_PAGE = 25;

export async function searchIEEE(query, { oaOnly = true, sort = 'relevance', page = 1 } = {}) {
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
