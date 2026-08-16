import { useEffect, useRef, useState } from 'react';
import { SOURCES, SOURCE_META, ALL_SOURCES, runSource, mergeAppend } from './api/index.js';
import ResultCard from './components/ResultCard.jsx';
import { useFavorites } from './hooks/useFavorites.js';

const SORTS = [
  { value: 'relevance', label: '相关度' },
  { value: 'year', label: '最新发布' },
  { value: 'citations', label: '被引最多' },
];

export default function App() {
  const { favorites, isFavorite, toggleFavorite } = useFavorites();

  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState(''); // 已执行搜索的关键词
  const [source, setSource] = useState('all');
  const [oaOnly, setOaOnly] = useState(true);
  const [sort, setSort] = useState('relevance');
  const [tab, setTab] = useState('results'); // results | favorites

  // 流式结果：按到达顺序增量合并（谁先加载出来先显示谁）
  const [papers, setPapers] = useState([]);
  const [total, setTotal] = useState(0);
  // 每个源的实时状态：{ source: { state: 'loading'|'done'|'error', count?, error? } }
  const [status, setStatus] = useState({});
  const [pages, setPages] = useState({}); // 每个源已加载到第几页
  const [hasMore, setHasMore] = useState({}); // 每个源是否还有下一页
  const [loading, setLoading] = useState(false);

  // 竞态保护：每次搜索递增 runId，旧请求的回调一律忽略
  const runIdRef = useRef(0);
  const pendingRef = useRef(0);

  function activeSources() {
    return source === 'all' ? ALL_SOURCES : [source];
  }

  // 搜索：所有选中的源并行发起，各自独立完成/失败
  useEffect(() => {
    if (!submitted) return;
    const runId = ++runIdRef.current;
    const sources = source === 'all' ? ALL_SOURCES : [source];

    setPapers([]);
    setTotal(0);
    setPages({});
    setHasMore({});
    setStatus({});
    setLoading(true);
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
          setStatus((prev) => ({ ...prev, [s]: { state: 'done', count: r.papers.length } }));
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
    setSubmitted(q);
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
  const someError = sources.some((s) => status[s]?.state === 'error');

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="brand">
            <span className="logo">📚</span>
            <div>
              <h1>PaperFinder</h1>
              <p>聚合五个免费数据源的论文检索</p>
            </div>
          </div>
          <nav className="tabs">
            <button className={`tab ${tab === 'results' ? 'active' : ''}`} onClick={() => setTab('results')}>
              搜索结果
            </button>
            <button className={`tab ${tab === 'favorites' ? 'active' : ''}`} onClick={() => setTab('favorites')}>
              收藏夹{favCount > 0 ? ` (${favCount})` : ''}
            </button>
          </nav>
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
              placeholder="输入关键词，例如：large language model / 图神经网络 / CRISPR…"
              autoFocus
            />
            <button className="btn btn-search" type="submit" disabled={loading && papers.length === 0}>
              {loading && papers.length === 0 ? '检索中…' : '🔍 搜索'}
            </button>
          </div>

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
          </div>
        </form>

        {submitted && (
          <div className="src-status">
            {sources.map((s) => {
              const st = status[s];
              const meta = SOURCE_META[s];
              return (
                <span key={s} className={`src-chip ${st?.state || ''}`}>
                  {meta.label}
                  {st?.state === 'loading' && <span className="src-loading"> ⏳ 检索中…</span>}
                  {st?.state === 'done' && <span className="src-done"> ✓ {st.count} 篇</span>}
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
                已显示 <strong>{papers.length}</strong> 篇（各源匹配总数约 <strong>{total.toLocaleString()}</strong>）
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
                {someError && <p className="hint">部分数据源不可用（见上方状态条），可切换数据源重试。</p>}
              </div>
            )}

            {!submitted && !loading && (
              <div className="empty">
                <p>👆 输入关键词开始检索。</p>
                <p className="hint">
                  数据来自 OpenAlex、Semantic Scholar、Crossref、PubMed、arXiv 五个免费公开接口，无需登录。
                  全部并行检索、先到先显示；其中 OpenAlex 与 Semantic Scholar 国内访问较稳定。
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
                <p className="count-line">共收藏 <strong>{favCount}</strong> 篇论文</p>
                <div className="results">
                  {favorites.map((p) => (
                    <ResultCard
                      key={p.id}
                      paper={p}
                      isFav
                      onToggleFav={toggleFavorite}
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
          多源并行、先到先显示，每个源带超时保护；收藏夹仅保存在本浏览器；「免费全文」指各数据源标记为开放获取（OA）的论文，实际下载请以目标网站为准。
        </p>
      </footer>
    </div>
  );
}
