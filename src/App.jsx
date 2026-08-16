import { useEffect, useRef, useState } from 'react';
import {
  SOURCES,
  SOURCE_META,
  ALL_SOURCES,
  runSource,
  mergeAppend,
  detectIdentifier,
  fetchByIdentifier,
} from './api/index.js';
import ResultCard from './components/ResultCard.jsx';
import PixelCola from './components/PixelCola.jsx';
import CopyHintModal from './components/CopyHintModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import { useFavorites } from './hooks/useFavorites.js';
import { useSearchHistory } from './hooks/useSearchHistory.js';
import { useViewHistory } from './hooks/useViewHistory.js';
import { useAutoCite } from './hooks/useAutoCite.js';
import { useTheme } from './hooks/useTheme.js';
import { suggestEnglish, HOT_KEYWORDS } from './data/keywords.js';
import { exportPapers, buildCiteText, copyText } from './utils/cite.js';

const SORTS = [
  { value: 'relevance', label: '相关度' },
  { value: 'year', label: '最新发布' },
  { value: 'citations', label: '被引最多' },
];

const IDENT_LABEL = { doi: 'DOI', pmid: 'PMID', arxiv: 'arXiv 编号' };

export default function App() {
  const { favorites, isFavorite, toggleFavorite } = useFavorites();
  const { history, addHistory, removeHistory, clearHistory } = useSearchHistory();
  const { history: viewHistory, addView, removeView, clearViews } = useViewHistory();
  const { settings: autoCite, updateSettings: updateAutoCite } = useAutoCite();
  const [theme, setTheme] = useTheme();

  // 自动引用复制：复制提示弹窗 + 设置弹窗
  const [hintModal, setHintModal] = useState(null); // { text, formatLabel }
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState(''); // 已执行的检索词
  const [mode, setMode] = useState('keywords'); // keywords | identifier
  const [source, setSource] = useState('all');
  const [oaOnly, setOaOnly] = useState(true);
  const [sort, setSort] = useState('relevance');
  const [autoSearch, setAutoSearch] = useState(false);
  const [tab, setTab] = useState('results'); // results | favorites

  // 流式结果：按到达顺序增量合并（谁先加载出来先显示谁）
  const [papers, setPapers] = useState([]);
  const [total, setTotal] = useState(0);
  // 每个源的实时状态：{ source: { state, count?, error?, fromCache?, note? } }
  const [status, setStatus] = useState({});
  const [pages, setPages] = useState({});
  const [hasMore, setHasMore] = useState({});
  const [loading, setLoading] = useState(false);

  // 竞态保护
  const runIdRef = useRef(0);
  const pendingRef = useRef(0);

  const enSuggestions = suggestEnglish(query);
  const identOfQuery = query.trim() ? detectIdentifier(query) : null;

  function activeSources() {
    if (mode === 'identifier') return ['id'];
    return source === 'all' ? ALL_SOURCES : [source];
  }

  // 输入即搜（防抖 600ms，可选开关）
  useEffect(() => {
    if (!autoSearch) return undefined;
    const t = setTimeout(() => {
      const q = query.trim();
      if (q && q !== submitted) {
        addHistory(q);
        setSubmitted(q);
      }
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, autoSearch, submitted]);

  // 主搜索：并行调度所有源，谁先到先显示
  useEffect(() => {
    if (!submitted) return;
    const runId = ++runIdRef.current;
    const detected = detectIdentifier(submitted);

    setPapers([]);
    setTotal(0);
    setPages({});
    setHasMore({});
    setStatus({});
    setLoading(true);

    // ---- 编号直达（DOI / PMID / arXiv）----
    if (detected) {
      setMode('identifier');
      pendingRef.current = 1;
      setStatus({ id: { state: 'loading' } });
      fetchByIdentifier(detected.type, detected.value)
        .then((r) => {
          if (runIdRef.current !== runId) return;
          setPapers(r.papers);
          setTotal(r.total);
          const note = r.errors?.length ? `（部分源失败：${r.errors.join('；')}）` : '';
          setStatus({ id: { state: 'done', count: r.papers.length, note } });
        })
        .catch((err) => {
          if (runIdRef.current !== runId) return;
          setStatus({ id: { state: 'error', error: err.message } });
        })
        .finally(() => {
          if (runIdRef.current !== runId) return;
          pendingRef.current -= 1;
          if (pendingRef.current <= 0) setLoading(false);
        });
      return;
    }

    // ---- 关键词多源并行 ----
    setMode('keywords');
    const sources = source === 'all' ? ALL_SOURCES : [source];
    pendingRef.current = sources.length;
    sources.forEach((s) => {
      setStatus((prev) => ({ ...prev, [s]: { state: 'loading' } }));
      runSource(s, submitted, { oaOnly, sort, page: 1 })
        .then((r) => {
          if (runIdRef.current !== runId) return;
          setPapers((prev) => mergeAppend(prev, r.papers));
          setTotal((t) => t + (r.total || 0));
          setPages((prev) => ({ ...prev, [s]: 1 }));
          setHasMore((prev) => ({ ...prev, [s]: !!r.hasMore }));
          setStatus((prev) => ({
            ...prev,
            [s]: { state: 'done', count: r.papers.length, fromCache: !!r.fromCache },
          }));
        })
        .catch((err) => {
          if (runIdRef.current !== runId) return;
          setStatus((prev) => ({ ...prev, [s]: { state: 'error', error: err.message } }));
        })
        .finally(() => {
          if (runIdRef.current !== runId) return;
          pendingRef.current -= 1;
          if (pendingRef.current <= 0) setLoading(false);
        });
    });
  }, [submitted, source, oaOnly, sort]);

  function handleSubmit(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    addHistory(q);
    setSubmitted(q);
  }

  function searchTerm(term) {
    setQuery(term);
    addHistory(term);
    setSubmitted(term);
  }

  // 用户点开文献（标题/全文/DOI/Sci-Hub）：
  // 1. 记录浏览历史 2. 自动复制引用信息 3. 弹窗提示（可设为不再提示）
  function handleViewed(paper) {
    addView(paper);
    if (!autoCite.enabled) return;
    const text = buildCiteText(paper, autoCite.format);
    copyText(text).then((ok) => {
      if (!ok || !autoCite.hint) return;
      const labels = { gb7714: 'GB/T 7714', bibtex: 'BibTeX', ris: 'RIS', plain: '完整信息' };
      setHintModal({ text, formatLabel: labels[autoCite.format] || autoCite.format });
    });
  }

  async function loadMore() {
    const runId = runIdRef.current;
    const sources = activeSources().filter((s) => hasMore[s]);
    if (!sources.length) return;

    setLoading(true);
    pendingRef.current = sources.length;
    sources.forEach((s) => {
      const next = (pages[s] || 0) + 1;
      runSource(s, submitted, { oaOnly, sort, page: next })
        .then((r) => {
          if (runIdRef.current !== runId) return;
          setPapers((prev) => mergeAppend(prev, r.papers));
          setTotal((t) => t + (r.total || 0));
          setPages((prev) => ({ ...prev, [s]: next }));
          setHasMore((prev) => ({ ...prev, [s]: !!r.hasMore }));
        })
        .catch(() => {
          if (runIdRef.current !== runId) return;
          setHasMore((prev) => ({ ...prev, [s]: false }));
        })
        .finally(() => {
          if (runIdRef.current !== runId) return;
          pendingRef.current -= 1;
          if (pendingRef.current <= 0) setLoading(false);
        });
    });
  }

  const favCount = favorites.length;
  const sources = activeSources();
  const allSettled = sources.every((s) => status[s] && status[s].state !== 'loading');

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="brand">
            <span className="logo">
              <PixelCola size={36} />
            </span>
            <div>
              <h1>PaperFinder</h1>
              <p>聚合五个免费数据源的论文检索</p>
            </div>
          </div>
          <div className="header-right">
            <button
              className="btn theme-toggle"
              onClick={() => setSettingsOpen(true)}
              title="设置"
            >
              ⚙️
            </button>
            <button
              className="btn theme-toggle"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            <nav className="tabs">
              <button className={`tab ${tab === 'results' ? 'active' : ''}`} onClick={() => setTab('results')}>
                搜索结果
              </button>
              <button className={`tab ${tab === 'favorites' ? 'active' : ''}`} onClick={() => setTab('favorites')}>
                收藏夹{favCount > 0 ? ` (${favCount})` : ''}
              </button>
              <button className={`tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
                浏览历史{viewHistory.length > 0 ? ` (${viewHistory.length})` : ''}
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="main">
        <form className="search-form" onSubmit={handleSubmit}>
          <div className="search-row">
            <input
              className="search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="关键词，或直接粘贴 DOI / PMID / arXiv 编号…"
              autoFocus
            />
            <button className="btn btn-search" type="submit" disabled={loading && papers.length === 0}>
              {loading && papers.length === 0 ? '检索中…' : '🔍 搜索'}
            </button>
          </div>

          {identOfQuery && (
            <div className="hint-row ident-hint">
              🔎 已识别为 <strong>{IDENT_LABEL[identOfQuery.type]}</strong> 编号，将精确查找对应论文
            </div>
          )}

          {enSuggestions.length > 0 && (
            <div className="hint-row">
              <span className="hint-label">💡 建议用英文检索：</span>
              {enSuggestions.map((en) => (
                <button key={en} type="button" className="chip" onClick={() => searchTerm(en)}>
                  {en}
                </button>
              ))}
            </div>
          )}

          <div className="filters">
            <label className="filter">
              数据源
              <select value={source} onChange={(e) => setSource(e.target.value)}>
                {Object.entries(SOURCES).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>

            <label className="filter">
              排序
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>

            <label className="filter checkbox">
              <input type="checkbox" checked={oaOnly} onChange={(e) => setOaOnly(e.target.checked)} />
              只看免费全文
            </label>

            <label className="filter checkbox">
              <input type="checkbox" checked={autoSearch} onChange={(e) => setAutoSearch(e.target.checked)} />
              输入即搜
            </label>
          </div>
        </form>

        {history.length > 0 && (
          <div className="history-row">
            <span className="hint-label">🕘 最近搜索：</span>
            {history.map((h) => (
              <span key={h} className="chip" onClick={() => searchTerm(h)} title="点击重新搜索">
                {h.length > 20 ? `${h.slice(0, 20)}…` : h}
                <span
                  className="chip-x"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeHistory(h);
                  }}
                >
                  ×
                </span>
              </span>
            ))}
            <button type="button" className="chip-link" onClick={clearHistory}>清空</button>
          </div>
        )}

        {submitted && (
          <div className="src-status">
            {sources.map((s) => {
              const st = status[s];
              const meta = SOURCE_META[s] || { label: s === 'id' ? '编号直达' : s };
              return (
                <span key={s} className={`src-chip ${st?.state || ''}`}>
                  {meta.label}
                  {st?.state === 'loading' && <span className="src-loading"> ⏳ 检索中…</span>}
                  {st?.state === 'done' && (
                    <span className="src-done">
                      {' '}✓ {st.count} 篇{st.fromCache ? ' ⚡缓存' : ''}{st.note ? ` ${st.note}` : ''}
                    </span>
                  )}
                  {st?.state === 'error' && <span className="src-error"> ✗ {st.error}</span>}
                </span>
              );
            })}
            <span className="src-note">多源并行检索，谁先返回就先显示谁；单个源失败不影响其他源</span>
          </div>
        )}

        {tab === 'results' && (
          <section>
            {submitted && allSettled && papers.length > 0 && (
              <p className="count-line">
                已显示 <strong>{papers.length}</strong> 篇
                {mode === 'keywords' && <>（各源匹配总数约 <strong>{total.toLocaleString()}</strong>）</>}
              </p>
            )}

            {loading && papers.length === 0 && (
              <div className="spinner-wrap">
                <div className="spinner" />
                <p>正在检索，先到的结果会立刻显示…</p>
              </div>
            )}

            {submitted && allSettled && papers.length === 0 && (
              <div className="empty">
                <p>没有找到结果，试试换个关键词，或关闭「只看免费全文」筛选。</p>
              </div>
            )}

            {!submitted && !loading && (
              <div className="empty">
                <p>👆 输入关键词开始检索，或直接粘贴 DOI / PMID / arXiv 编号精确查找。</p>
                <div className="hot-row">
                  <span className="hint-label">🔥 热门：</span>
                  {HOT_KEYWORDS.map((k) => (
                    <button key={k} type="button" className="chip" onClick={() => searchTerm(k)}>{k}</button>
                  ))}
                </div>
                <p className="hint">
                  数据来自 OpenAlex、Semantic Scholar、Crossref、PubMed、arXiv、IEEE 六个免费通道，多源并行、先到先显示；重复搜索自动走本地缓存秒开。
                </p>
              </div>
            )}

            <div className="results">
              {papers.map((p) => (
                <ResultCard
                  key={p.id}
                  paper={p}
                  isFav={isFavorite(p)}
                  onToggleFav={toggleFavorite}
                  onViewed={handleViewed}
                />
              ))}
            </div>

            {Object.values(hasMore).some(Boolean) && !loading && (
              <div className="load-more">
                <button className="btn" onClick={loadMore}>加载更多</button>
              </div>
            )}
          </section>
        )}

        {tab === 'favorites' && (
          <section>
            {favCount === 0 ? (
              <div className="empty">
                <p>收藏夹还是空的。</p>
                <p className="hint">在搜索结果里点击「☆ 收藏」即可保存到本地（浏览器 localStorage，无需账号）。</p>
              </div>
            ) : (
              <>
                <div className="fav-tools">
                  <p className="count-line">共收藏 <strong>{favCount}</strong> 篇论文</p>
                  <div className="fav-btns">
                    <button className="btn" onClick={() => exportPapers(favorites, 'bibtex', 'paper-finder-favorites')}>
                      ⬇ 导出 BibTeX
                    </button>
                    <button className="btn" onClick={() => exportPapers(favorites, 'gb7714', 'paper-finder-favorites')}>
                      ⬇ 导出 GB/T 7714
                    </button>
                    <button className="btn" onClick={() => exportPapers(favorites, 'ris', 'paper-finder-favorites')}>
                      ⬇ 导出 RIS
                    </button>
                  </div>
                </div>
                <div className="results">
                  {favorites.map((p) => (
                    <ResultCard
                      key={p.id}
                      paper={p}
                      isFav
                      onToggleFav={toggleFavorite}
                      onViewed={handleViewed}
                    />
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {tab === 'history' && (
          <section>
            {viewHistory.length === 0 ? (
              <div className="empty">
                <p>还没有浏览记录。</p>
                <p className="hint">在搜索结果里点击论文标题、「📄 免费全文」或「DOI」链接，就会自动记录到这里，方便回头再看。</p>
              </div>
            ) : (
              <>
                <div className="fav-tools">
                  <p className="count-line">共浏览 <strong>{viewHistory.length}</strong> 篇论文（最近浏览在前）</p>
                  <div className="fav-btns">
                    <button className="btn" onClick={clearViews}>🗑 清空历史</button>
                  </div>
                </div>
                <div className="results">
                  {viewHistory.map((p) => (
                    <ResultCard
                      key={p.id}
                      paper={p}
                      isFav={isFavorite(p)}
                      onToggleFav={toggleFavorite}
                      onViewed={handleViewed}
                      viewedAt={p.viewedAt}
                      onRemove={() => removeView(p.id)}
                    />
                  ))}
                </div>
              </>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <p>
          数据来源：<a href="https://developers.openalex.org" target="_blank" rel="noreferrer">OpenAlex</a> ·{' '}
          <a href="https://www.semanticscholar.org/product/api" target="_blank" rel="noreferrer">Semantic Scholar</a> ·{' '}
          <a href="https://www.crossref.org/documentation/retrieve-metadata/rest-api/" target="_blank" rel="noreferrer">Crossref</a> ·{' '}
          <a href="https://www.ncbi.nlm.nih.gov/books/NBK25501/" target="_blank" rel="noreferrer">PubMed (NCBI E-utilities)</a> ·{' '}
          <a href="https://info.arxiv.org/help/api/index.html" target="_blank" rel="noreferrer">arXiv</a>
          （均为免费公开接口，无需密钥）
        </p>
        <p className="hint">
          多源并行、先到先显示，结果 10 分钟本地缓存；收藏夹与浏览历史仅保存在本浏览器；「免费全文」指各数据源标记为开放获取（OA）的论文；📥 Sci-Hub 仅建议用于个人学习研究，请遵守所在地区法律与出版商版权规定。
        </p>
      </footer>

      {hintModal && (
        <CopyHintModal
          text={hintModal.text}
          formatLabel={hintModal.formatLabel}
          onClose={() => setHintModal(null)}
          onNeverHint={() => updateAutoCite({ hint: false })}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={autoCite}
          onUpdate={updateAutoCite}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
