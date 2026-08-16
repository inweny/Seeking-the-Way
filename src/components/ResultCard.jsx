import { useState } from 'react';
import { copyText, toBibTeX, toGB7714, toRIS } from '../utils/cite.js';
import { formatTimeAgo } from '../utils/formatTime.js';
import { SCIHUB_MIRRORS, scihubUrl } from '../utils/scihub.js';

function Meta({ paper }) {
  const bits = [];
  if (paper.year) bits.push(paper.year);
  if (paper.venue) bits.push(paper.venue);
  if (paper.source !== 'PubMed' && paper.citedBy > 0) bits.push(`被引 ${paper.citedBy}`);
  return bits.length ? <div className="meta">{bits.join(' · ')}</div> : null;
}

function Badge({ paper }) {
  return (
    <span className={`badge ${paper.source === 'arXiv' ? 'badge-arxiv' : ''}`}>
      {paper.source}
    </span>
  );
}

const CITE_FORMATS = [
  { key: 'bibtex', label: 'BibTeX' },
  { key: 'gb7714', label: 'GB/T 7714' },
  { key: 'ris', label: 'RIS' },
];

export default function ResultCard({ paper, isFav, onToggleFav, onViewed, viewedAt, onRemove }) {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sciMenuOpen, setSciMenuOpen] = useState(false);

  const notifyViewed = () => onViewed?.(paper);

  async function handleCopy(format) {
    const text = format === 'gb7714' ? toGB7714(paper) : format === 'ris' ? toRIS(paper) : toBibTeX(paper);
    const ok = await copyText(text);
    setMenuOpen(false);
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
        {viewedAt && <span className="viewed-tag">🕘 {formatTimeAgo(viewedAt)}</span>}
      </div>

      <h3 className="title">
        <a href={paper.absUrl || paper.url} target="_blank" rel="noreferrer" onClick={notifyViewed}>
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
          <a className="btn btn-primary" href={paper.url} target="_blank" rel="noreferrer" onClick={notifyViewed}>
            📄 免费全文
          </a>
        )}
        {paper.doi && (
          <a className="btn" href={`https://doi.org/${paper.doi}`} target="_blank" rel="noreferrer" onClick={notifyViewed}>
            DOI
          </a>
        )}
        {paper.doi && (
          <div className="cite-wrap">
            <button className="btn btn-scihub" onClick={() => setSciMenuOpen((v) => !v)}>
              📥 Sci-Hub
            </button>
            {sciMenuOpen && (
              <div className="cite-menu">
                {SCIHUB_MIRRORS.map((m) => (
                  <a
                    key={m}
                    className="cite-item"
                    href={scihubUrl(paper.doi, m)}
                    target="_blank"
                    rel="noreferrer"
                    onClick={notifyViewed}
                  >
                    {m.replace('https://', '')}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="cite-wrap">
          <button className="btn" onClick={() => setMenuOpen((v) => !v)}>
            {copied ? '✅ 已复制' : '📋 引用'}
          </button>
          {menuOpen && (
            <div className="cite-menu">
              {CITE_FORMATS.map((f) => (
                <button key={f.key} className="cite-item" onClick={() => handleCopy(f.key)}>
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          className={`btn btn-fav ${isFav ? 'active' : ''}`}
          onClick={() => onToggleFav(paper)}
          title={isFav ? '取消收藏' : '收藏'}
        >
          {isFav ? '★ 已收藏' : '☆ 收藏'}
        </button>
        {onRemove && (
          <button className="btn btn-remove" onClick={onRemove} title="从历史移除">
            🗑
          </button>
        )}
      </div>
    </article>
  );
}
