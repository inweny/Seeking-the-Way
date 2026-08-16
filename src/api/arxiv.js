// arXiv 数据源：https://info.arxiv.org/help/api/index.html
// 返回 Atom XML。所有 arXiv 预印本本身都是免费可下载的。
//
// ⚠️ 国内网络直连 arxiv.org 经常超时/被墙。这里采用「多端点并行抢答」策略：
// 官方端点与镜像端点同时发起请求，谁先成功返回就用谁，全部带 6 秒超时，
// 因此最坏情况也只有 6 秒，绝不会一直转圈。
//
// 🔧 如何添加你验证过的国内镜像：
//   把镜像的 API 查询地址（形如 https://你的镜像域名/api/query）
//   添加到下面 MIRRORS 数组即可，无需改其他代码。
//   注意：网上大多数"arxiv 镜像"只镜像 PDF 下载、不提供 /api/query 检索接口，
//   添加前请先自己在浏览器里访问 <镜像>/api/query?search_query=all:test&max_results=1 验证。

import { fetchWithTimeout } from './fetch.js';

const OFFICIAL = 'https://export.arxiv.org/api/query';

// 官方之外的镜像候选（如已验证可用可保留，未验证请删除或替换为自己的镜像）
const MIRRORS = [
  // 'https://你的镜像域名/api/query',
];

const TIMEOUT = 6000;

/** 并行抢答：所有端点同时请求，谁先成功用谁 */
async function fetchAny(queryUrl) {
  const attempts = [OFFICIAL, ...MIRRORS].map(async (base) => {
    try {
      const res = await fetchWithTimeout(`${base}?${queryUrl}`, TIMEOUT, {
        headers: { Accept: 'application/atom+xml' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch {
      throw new Error(`${base} 不可达`);
    }
  });

  const settled = await Promise.allSettled(attempts);
  const ok = settled.find((s) => s.status === 'fulfilled');
  if (ok) return ok.value;
  throw new Error('arXiv 直连与镜像端点均超时/不可达');
}

function parseXml(text) {
  return new DOMParser().parseFromString(text, 'application/xml');
}

function getText(node, selector) {
  try {
    return node.querySelector(selector)?.textContent?.trim() ?? '';
  } catch {
    return ''; // 命名空间前缀未声明等容错
  }
}

function toPaper(entry) {
  const id = getText(entry, 'id').trim(); // 形如 http://arxiv.org/abs/2401.00001v2
  const arxivId = id.split('/abs/')[1]?.split('v')[0] || id;
  const doi = getText(entry, 'arxiv|doi') || '';
  const absPath = id.split('/abs/')[1] || arxivId;
  const pdfUrl = `https://arxiv.org/pdf/${absPath}`;
  const authors = [...entry.querySelectorAll('author name')].map((n) => n.textContent.trim());
  const published = getText(entry, 'published').slice(0, 10);
  return {
    id: `ax:${arxivId}`,
    title: getText(entry, 'title').replace(/\s+/g, ' '),
    authors,
    year: published.slice(0, 4),
    venue: 'arXiv (预印本)',
    doi,
    url: pdfUrl,
    absUrl: id,
    citedBy: 0,
    abstract: getText(entry, 'summary').replace(/\s+/g, ' '),
    source: 'arXiv',
    isOa: true,
    type: 'preprint',
  };
}

/**
 * 按 arXiv 编号精确获取单篇（如 2401.00001 或 2401.00001v2）
 */
export async function searchArxivById(arxivId) {
  const params = new URLSearchParams();
  params.set('id_list', arxivId);
  params.set('max_results', '1');

  const xml = await fetchAny(params.toString());
  const doc = parseXml(xml);
  if (doc.querySelector('parsererror')) throw new Error('arXiv 返回的数据无法解析');
  const entries = [...doc.querySelectorAll('entry')];
  return { papers: entries.map(toPaper), total: entries.length, hasMore: false };
}

/**
 * 搜索 arXiv
 * @param {string} query 关键词
 * @param {object} opts
 * @param {'relevance'|'year'} opts.sort 排序
 * @param {number} opts.maxResults 数量
 * @param {number} opts.start 起始偏移
 */
export async function searchArxiv(query, { sort = 'relevance', maxResults = 25, start = 0 } = {}) {
  const params = new URLSearchParams();
  params.set('search_query', `all:${query}`);
  params.set('start', String(start));
  params.set('max_results', String(maxResults));
  params.set('sortBy', sort === 'year' ? 'submittedDate' : 'relevance');
  params.set('sortOrder', 'descending');

  const xml = await fetchAny(params.toString());
  const doc = parseXml(xml);
  if (doc.querySelector('parsererror')) throw new Error('arXiv 返回的数据无法解析');
  const entries = [...doc.querySelectorAll('entry')];
  const total = Number(getText(doc, 'opensearch|totalResults')) || entries.length;
  return {
    papers: entries.map(toPaper),
    total,
    hasMore: start + entries.length < total,
  };
}
