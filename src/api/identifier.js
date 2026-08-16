// 编号直达查询：识别 DOI / PMID / arXiv 编号，直接精确查找单篇论文
import { searchOpenAlexByDoi } from './openalex.js';
import { searchCrossrefByDoi } from './crossref.js';
import { searchPubMedById } from './pubmed.js';
import { searchArxivById } from './arxiv.js';

const DOI_RE = /^10\.\d{4,9}\/[-._;()/:a-zA-Z0-9]+$/;
const ARXIV_RE = /^(?:arXiv:)?(\d{4}\.\d{4,5})(?:v\d+)?$/i;
const PMID_RE = /^\d{5,9}$/;

/**
 * 识别输入是哪种编号（返回 null 表示普通关键词）
 * @returns {{type:'doi'|'pmid'|'arxiv', value:string}|null}
 */
export function detectIdentifier(input) {
  const q = input.trim();
  if (!q) return null;
  if (ARXIV_RE.test(q)) {
    return { type: 'arxiv', value: q.replace(/^arXiv:/i, '') };
  }
  if (DOI_RE.test(q)) {
    return { type: 'doi', value: q };
  }
  if (PMID_RE.test(q)) {
    return { type: 'pmid', value: q };
  }
  return null;
}

/**
 * 按编号查询。返回 { papers, total, hasMore, errors }
 * 各类型路由到最合适的 1~2 个源。
 */
export async function fetchByIdentifier(type, value) {
  if (type === 'doi') {
    const jobs = [
      searchOpenAlexByDoi(value).catch((e) => ({ papers: [], total: 0, hasMore: false, error: `OpenAlex：${e.message}` })),
      searchCrossrefByDoi(value).catch((e) => ({ papers: [], total: 0, hasMore: false, error: `Crossref：${e.message}` })),
    ];
    const results = await Promise.all(jobs);
    return {
      papers: mergeById(results.flatMap((r) => r.papers)),
      total: results.reduce((s, r) => s + (r.total || 0), 0),
      hasMore: false,
      errors: results.map((r) => r.error).filter(Boolean),
    };
  }
  if (type === 'pmid') {
    return await searchPubMedById(value);
  }
  if (type === 'arxiv') {
    return await searchArxivById(value);
  }
  return { papers: [], total: 0, hasMore: false, errors: [`未知编号类型：${type}`] };
}

function mergeById(papers) {
  const seen = new Set();
  const out = [];
  for (const p of papers) {
    const key = (p.doi || p.id).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}
