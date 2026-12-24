import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { useModules } from "../context/ModulesContext";
import { useGame } from "../context/GameContext";
import { gateFor } from "../utils/moduleGate";

export default function Story() {
  const { moduleId, storyId } = useParams(); // moduleId = topicKey, storyId = story slug
  const { modules } = useModules();
  const { level, progress, showLocked } = useGame();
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

  const modData = modules.find((m) => m.id === moduleId);
  const locked = modData ? gateFor(modules, modData, progress, level).locked : false;

  // typed the URL of a story in a locked module? Explain why it is locked
  useEffect(() => { if (locked) showLocked(modData); }, [locked]); // eslint-disable-line react-hooks/exhaustive-deps

  if (locked) return <Navigate to="/scenarios" replace />;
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
  // use the picture from the database if there is one, otherwise look for /art/<story id>.png
  const art = story.imageUrl || `/art/${story.slug}.png`;

  return (
    <div className="screen">
      <Link to={`/module/${mod.topicKey}`} className="back">← Back to {mod.title}</Link>
      <div className="story-grid">
        {/* Stays blank if the picture file doesn't exist in public/art */}
        <div className="art-frame" role="img" aria-label={story.sceneTitle}>
          <img
            key={story.slug}
            src={art}
            alt=""
            decoding="async"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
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