import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

const TABS = [
  { key: "FAQ", label: "FAQs", icon: "❓", empty: "No FAQs yet. Check back soon!" },
  { key: "Case Study", label: "Case Studies", icon: "📚", empty: "No case studies yet. Check back soon!" },
  { key: "Article", label: "Articles", icon: "📰", empty: "No articles yet. Check back soon!" },
];

export default function KnowledgeHub() {
  const [tab, setTab] = useState(TABS[0].key);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api.get("/articles", { params: { category: tab } })
      .then(({ data }) => { if (!cancelled) setArticles(data.articles ?? []); })
      .catch(() => {
        if (!cancelled) setError("Can't load the Knowledge Hub. Please check your connection and try again.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [tab]);

  useEffect(() => load(), [load]);

  const current = TABS.find((t) => t.key === tab);

  return (
    <div className="screen">
      <h1 className="title">Knowledge Hub 📚</h1>
      <p className="intro">Learn more about children's rights with answers to common questions, real-life case studies and helpful articles.</p>

      <div className="kh-tabs" role="tablist" aria-label="Knowledge Hub sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? "on" : ""}
            onClick={() => setTab(t.key)}
          >
            <span aria-hidden="true">{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p>Loading…</p>
      ) : error ? (
        <div>
          <div className="error" role="alert">{error}</div>
          <button className="btn" onClick={load}>Try again</button>
        </div>
      ) : articles.length === 0 ? (
        <div className="panel"><p className="note">{current.empty}</p></div>
      ) : (
        <div className="kh-list">
          {articles.map((a) => (
            <details className="kh-item" key={a._id}>
              <summary>
                <span className="kh-title">{a.title}</span>
                {a.tags?.length > 0 && (
                  <span className="kh-tags">
                    {a.tags.map((t) => <span key={t} className="kh-tag">{t}</span>)}
                  </span>
                )}
              </summary>
              <p className="kh-body">{a.body}</p>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}