import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import api from "../api/axios";

export default function Story() {
  const { moduleId, storyId } = useParams(); // moduleId = topicKey, storyId = story slug
  const [data, setData] = useState(null); // { module, story }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setNotFound(false);
    api.get(`/modules/${moduleId}/${storyId}`)
      .then(({ data }) => { if (!cancelled) setData(data); })
      .catch((ex) => {
        if (cancelled) return;
        if (ex.response?.status === 404) setNotFound(true);
        else setError("Can't load this story. Please check your connection and try again.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [moduleId, storyId]);

  useEffect(() => load(), [load]);

  if (notFound) return <Navigate to="/" replace />;
  if (loading) return <div className="screen"><p>Loading story…</p></div>;
  if (error) {
    return (
      <div className="screen">
        <div className="error" role="alert">{error}</div>
        <button className="btn" onClick={load}>Try again</button>
      </div>
    );
  }

  const { module: mod, story } = data;

  return (
    <div className="screen">
      <Link to={`/module/${mod.topicKey}`} className="back">← Back to {mod.title}</Link>
      <div className="story-grid">
        {/* Blank until a story has an imageUrl and the file exists in public/art */}
        <div className="art-frame" role="img" aria-label={story.imageUrl ? story.sceneTitle : "Story illustration"}>
          {story.imageUrl && (
            <img
              src={story.imageUrl}
              alt=""
              decoding="async"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          )}
        </div>
        <div>
          <span className="pill">{mod.title}</span>
          <h1 className="title">{story.sceneTitle}</h1>
          <p className="lead">{story.narrative}</p>
          <Link to={`/play/${mod.topicKey}/${story.slug}`} className="btn">Make your choice →</Link>
        </div>
      </div>
    </div>
  );
}