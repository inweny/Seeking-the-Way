// 引用格式生成工具：BibTeX / GB/T 7714 / RIS + 复制与文件导出

function escapeTex(s = '') {
  return s
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([&%$#_{}])/g, '\\$1')
    .replace(/~/g, '\\textasciitilde{}');
}

function makeKey(paper) {
  const first = paper.authors?.[0]?.split(/[\s,]+/).pop() || 'Unknown';
  const year = paper.year || '0000';
  const tail = paper.doi
    ? paper.doi.split('/').pop().slice(0, 8)
    : paper.id.replace(/[^a-z0-9]/gi, '').slice(-8);
  return `${first}${year}${tail}`.replace(/[^a-zA-Z0-9]/g, '');
}

/** 今天日期 YYYY-MM-DD（用于 GB/T 7714 的引用日期） */
function today() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/* ---------------- BibTeX ---------------- */

export function toBibTeX(paper) {
  const type = paper.type === 'preprint' || paper.source === 'arXiv' ? '@misc' : '@article';
  const fields = [];
  fields.push(`title = {${escapeTex(paper.title)}}`);
  if (paper.authors?.length) {
    fields.push(`author = {${paper.authors.map(escapeTex).join(' and ')}}`);
  }
  if (paper.year) fields.push(`year = {${paper.year}}`);
  if (paper.venue) fields.push(type === '@article' ? `journal = {${escapeTex(paper.venue)}}` : `howpublished = {${escapeTex(paper.venue)}}`);
  if (paper.doi) fields.push(`doi = {${escapeTex(paper.doi)}}`);
  if (paper.url) fields.push(`url = {${escapeTex(paper.url)}}`);
  if (type === '@misc') fields.push('note = {arXiv preprint, 开放获取}');
  return `${type}{${makeKey(paper)},\n  ${fields.join(',\n  ')}\n}`;
}

/* ---------------- GB/T 7714-2015 ---------------- */

/**
 * 生成 GB/T 7714-2015 参考文献格式（中文论文标准）
 * 期刊论文 [J]：作者. 题名[J]. 刊名, 年.
 * 电子资源 [EB/OL]：作者. 题名[EB/OL]. (发布日期)[引用日期]. 网址.
 */
export function toGB7714(paper) {
  const authors = fmtAuthorsCN(paper.authors);
  const isPreprint = paper.type === 'preprint' || paper.source === 'arXiv';
  const yearPart = paper.year ? `, ${paper.year}` : '';

  if (isPreprint || !paper.venue) {
    const datePart = paper.year ? `(${paper.year})` : '';
    const url = paper.url || paper.absUrl || '';
    return `${authors}${paper.title}[EB/OL]. ${datePart}[${today()}]. ${url}.`;
  }
  return `${authors}${paper.title}[J]. ${paper.venue}${yearPart}.`;
}

/** 中文作者格式：最多 3 位，超出加 ", 等." */
function fmtAuthorsCN(authors) {
  if (!authors?.length) return '';
  const head = authors.slice(0, 3).join(', ');
  return authors.length > 3 ? `${head}, 等. ` : `${head}. `;
}

/* ---------------- RIS ---------------- */

export function toRIS(paper) {
  const lines = [];
  lines.push('TY  - JOUR');
  for (const a of paper.authors || []) lines.push(`AU  - ${a}`);
  lines.push(`TI  - ${paper.title}`);
  if (paper.year) lines.push(`PY  - ${paper.year}`);
  if (paper.venue) lines.push(`JO  - ${paper.venue}`);
  if (paper.doi) lines.push(`DO  - ${paper.doi}`);
  if (paper.url || paper.absUrl) lines.push(`UR  - ${paper.url || paper.absUrl}`);
  lines.push('ER  - ');
  return lines.join('\n');
}

/* ---------------- 导出 ---------------- */

/** 复制文本到剪贴板（带旧浏览器降级方案） */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}

/** 把文本作为文件下载（用于批量导出引用） */
export function downloadTextFile(filename, text, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** 批量导出收藏/结果集为指定格式 */
export function exportPapers(papers, format, filename) {
  const text = papers.map((p) => {
    if (format === 'bibtex') return toBibTeX(p);
    if (format === 'gb7714') return toGB7714(p);
    if (format === 'ris') return toRIS(p);
    return '';
  }).join(format === 'bibtex' ? '\n\n' : '\n\n');
  const ext = format === 'bibtex' ? 'bib' : format === 'ris' ? 'ris' : 'txt';
  const mime = format === 'ris' ? 'application/x-research-info-systems' : 'text/plain';
  downloadTextFile(`${filename || 'papers'}.${ext}`, text, mime);
}

/* ---------------- 自动引用复制 ---------------- */

/** 完整信息文本（通用格式，适合直接粘贴进笔记/Word） */
export function toPlainCite(paper) {
  const lines = [];
  if (paper.title) lines.push(`标题：${paper.title}`);
  if (paper.authors?.length) lines.push(`作者：${paper.authors.join(', ')}`);
  if (paper.venue) lines.push(`来源：${paper.venue}`);
  if (paper.year) lines.push(`年份：${paper.year}`);
  if (paper.doi) lines.push(`DOI：${paper.doi}`);
  const url = paper.url || paper.absUrl;
  if (url) lines.push(`链接：${url}`);
  return lines.join('\n');
}

/** 按格式生成引用文本 */
export function buildCiteText(paper, format = 'gb7714') {
  if (format === 'bibtex') return toBibTeX(paper);
  if (format === 'ris') return toRIS(paper);
  if (format === 'plain') return toPlainCite(paper);
  return toGB7714(paper);
}
