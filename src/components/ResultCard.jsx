import { useState } from 'react';
import { copyText, toBibTeX } from '../utils/bibtex.js';

function Meta({ paper }) {
  const bits = [];
  if (paper.year) bits.push(paper.year);
  if (paper.venue) bits.push(paper.venue);
  if (paper.source === 'OpenAlex' && paper.citedBy > 0) bits.push(`被引 ${paper.citedBy}`);
  return bits.length ? <div className="meta">{bits.join(' · ')}</div> : null;
}

function Badge({ paper }) {
  return (
    <span className={`badge ${paper.source === 'arXiv' ? 'badge-arxiv' : ''}`}>
      {paper.source}
    </span>
  );
}

export default function ResultCard({ paper, isFav, onToggleFav }) {
  const [copied, setCopied] = useState(false);

  async function handleCopyBib() {
    const ok = await copyText(toBibTeX(paper));
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }

  return (
    <article className="card">
      <div className="card-head">
        <Badge paper={paper} />
        {paper.isOa && <span className="oa-tag">✓ 免费全文</span>}
      </div>

      <h3 className="title">
        <a href={paper.absUrl || paper.url} target="_blank" rel="noreferrer">
          {paper.title}
        </a>
      </h3>

      <p className="authors">
        {paper.authors?.length ? paper.authors.join(', ') : '作者信息缺失'}
      </p>

      <Meta paper={paper} />

      {paper.abstract && <p className="abstract">{paper.abstract.slice(0, 300)}{paper.abstract.length > 300 ? '…' : ''}</p>}

      <div className="actions">
        {paper.url && (
          <a className="btn btn-primary" href={paper.url} target="_blank" rel="noreferrer">
            📄 免费全文
          </a>
        )}
        {paper.doi && (
          <a className="btn" href={`https://doi.org/${paper.doi}`} target="_blank" rel="noreferrer">
            DOI
          </a>
        )}
        <button className="btn" onClick={handleCopyBib}>
          {copied ? '✅ 已复制' : '📋 BibTeX'}
        </button>
        <button
          className={`btn btn-fav ${isFav ? 'active' : ''}`}
          onClick={() => onToggleFav(paper)}
          title={isFav ? '取消收藏' : '收藏'}
        >
          {isFav ? '★ 已收藏' : '☆ 收藏'}
        </button>
      </div>
    </article>
  );
}
