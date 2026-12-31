import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";
import { useLanguage } from "../context/LanguageContext";

// key is the category stored in the database (always English); label and empty are text keys
const TABS = [
  { key: "FAQ", label: "hub.faqs", icon: "❓", empty: "hub.emptyFaq" },
  { key: "Case Study", label: "hub.cases", icon: "📚", empty: "hub.emptyCase" },
  { key: "Article", label: "hub.articles", icon: "📰", empty: "hub.emptyArticle" },
];

export default function KnowledgeHub() {
  const { t: tr } = useLanguage(); // `t` is already used below for the tab and tag variables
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
        if (!cancelled) setError(tr("hub.cantLoad"));
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [tab, tr]); // reloads in the new language when it changes

  useEffect(() => load(), [load]);

  const current = TABS.find((t) => t.key === tab);

  return (
    <div className="screen">
      <h1 className="title">{tr("hub.title")}</h1>
      <p className="intro">{tr("hub.intro")}</p>

      <div className="kh-tabs" role="tablist" aria-label={tr("hub.sections")}>
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? "on" : ""}
            onClick={() => setTab(t.key)}
          >
            <span aria-hidden="true">{t.icon}</span> {tr(t.label)}
          </button>
        ))}
      </div>

      {loading ? (
        <p>{tr("common.loading")}</p>
      ) : error ? (
        <div>
          <div className="error" role="alert">{error}</div>
          <button className="btn" onClick={load}>{tr("common.tryAgain")}</button>
        </div>
      ) : articles.length === 0 ? (
        <div className="panel"><p className="note">{tr(current.empty)}</p></div>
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