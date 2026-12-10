import { Link, Navigate, useParams } from "react-router-dom";
import { modules } from "../data/modules";

export default function Story() {
  const { moduleId, storyId } = useParams();
  const mod = modules.find((m) => m.id === moduleId);
  const story = mod?.stories.find((s) => s.id === storyId);
  if (!story) return <Navigate to="/" replace />;

  return (
    <div className="screen">
      <Link to={`/module/${mod.id}`} className="back">← Back to {mod.title}</Link>
      <div className="story-grid">
        {/* Blank until a story has an `art` path in data/modules.js and the file exists in public/art */}
        <div className="art-frame" role="img" aria-label={story.art ? story.heading : "Story illustration"}>
          {story.art && (
            <img
              src={story.art}
              alt=""
              decoding="async"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          )}
        </div>
        <div>
          <span className="pill">{mod.title}</span>
          <h1 className="title">{story.heading}</h1>
          <p className="lead">{story.text}</p>
          <Link to={`/play/${mod.id}/${story.id}`} className="btn">Make your choice →</Link>
        </div>
      </div>
    </div>
  );
}