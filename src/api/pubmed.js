// PubMed 数据源：NCBI E-utilities（https://www.ncbi.nlm.nih.gov/books/NBK25501/）
// 生物医学文献库，免费、支持浏览器直连（CORS: *）。
// 分两步：esearch 按关键词找 PMID 列表，esummary 批量取元数据（标题/作者/期刊/DOI/PMC）。

import { fetchWithTimeout } from './fetch.js';

const EUTILS = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const TIMEOUT = 8000;
const TOOL = 'paper-finder';

async function esearch(term, { retmax = 25, start = 0, sort = 'relevance' } = {}) {
  const params = new URLSearchParams();
  params.set('db', 'pubmed');
  params.set('term', term);
  params.set('retmax', String(retmax));
  params.set('retstart', String(start));
  params.set('retmode', 'json');
  params.set('sort', sort === 'year' ? 'pub_date' : 'relevance');
  params.set('tool', TOOL);

  const res = await fetchWithTimeout(`${EUTILS}/esearch.fcgi?${params.toString()}`, TIMEOUT);
  if (!res.ok) throw new Error(`PubMed 检索失败（HTTP ${res.status}）`);
  const data = await res.json();
  const es = data.esearchresult || {};
  return { ids: es.idlist || [], total: Number(es.count) || 0 };
}

async function esummary(ids) {
  const params = new URLSearchParams();
  params.set('db', 'pubmed');
  params.set('id', ids.join(','));
  params.set('retmode', 'json');
  params.set('tool', TOOL);

  const res = await fetchWithTimeout(`${EUTILS}/esummary.fcgi?${params.toString()}`, TIMEOUT);
  if (!res.ok) throw new Error(`PubMed 详情失败（HTTP ${res.status}）`);
  const data = await res.json();
  return data.result || {};
}

function toPaper(uid, doc) {
  const authors = (doc.authors || []).map((a) => a.name).filter(Boolean);
  const year = (doc.pubdate || '').slice(0, 4);
  const articleIds = doc.articleids || [];
  const doi = articleIds.find((i) => i.idtype === 'doi')?.value || '';
  const pmc = articleIds.find((i) => i.idtype === 'pmc')?.value || '';
  // 有 PMC 号说明全文在 PMC 免费开放
  const pmcUrl = pmc ? `https://www.ncbi.nlm.nih.gov/pmc/articles/${pmc}/` : '';
  return {
    id: `pm:${uid}`,
    title: doc.title || '(无标题)',
    authors,
    year,
    venue: doc.fulljournalname || doc.source || '',
    doi,
    url: pmcUrl,
    absUrl: pmcUrl || `https://pubmed.ncbi.nlm.nih.gov/${uid}/`,
    citedBy: 0, // esummary 不含引用数
    abstract: '', // 摘要需额外的 efetch 请求，为速度不做
    source: 'PubMed',
    isOa: !!pmc,
    type: 'article',
  };
}

/**
 * 按 PMID 精确获取单篇
 */
export async function searchPubMedById(pmid) {
  const result = await esummary([String(pmid)]);
  const doc = result[String(pmid)];
  if (!doc) return { papers: [], total: 0, hasMore: false };
  return { papers: [toPaper(String(pmid), doc)], total: 1, hasMore: false };
}

/**
 * 搜索 PubMed
 * @param {string} query 关键词
 * @param {object} opts
 * @param {boolean} opts.oaOnly 只看免费全文（服务端用 free full text[sb] 过滤）
 * @param {'relevance'|'year'|'citations'} opts.sort 排序（citations 退化为相关度）
 * @param {number} opts.retmax 每页数量
 * @param {number} opts.start 起始偏移
 */
export async function searchPubMed(query, { oaOnly = true, sort = 'relevance', retmax = 25, start = 0 } = {}) {
  let term = query;
  if (oaOnly) term = `${term} AND free full text[sb]`;
  const pSort = sort === 'citations' ? 'relevance' : sort;

  const { ids, total } = await esearch(term, { retmax, start, sort: pSort });
  if (!ids.length) return { papers: [], total, hasMore: false };

  const result = await esummary(ids);
  const papers = ids.map((id) => (result[id] ? toPaper(id, result[id]) : null)).filter(Boolean);
  return { papers, total, hasMore: start + ids.length < total };
}
