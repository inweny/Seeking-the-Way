// 生成 BibTeX 引用条目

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

/**
 * 生成 BibTeX 字符串
 * @param {object} paper 归一化后的论文对象
 */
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
