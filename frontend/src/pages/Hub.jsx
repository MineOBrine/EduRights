import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { modules } from "../data/modules";
import { useGame } from "../context/GameContext";
import ProgressBar from "../components/ProgressBar";
import Card from "../components/Card";

export default function Hub() {
  const { moduleId } = useParams();
  const nav = useNavigate();
  const { level, progress, moduleStats } = useGame();
  const mod = modules.find((m) => m.id === moduleId);
  if (!mod || level < mod.unlockLevel) return <Navigate to="/scenarios" replace />;
  const { done, total } = moduleStats(mod);

  return (
    <div className="screen">
      <Link to="/scenarios" className="back">← All scenarios</Link>
      <h1 className="title">{mod.title}</h1>
      <div className="panel">
        <p className="intro">{mod.intro}</p>
        <div className="row"><b>Module Completion</b><b className="purple">{done} of {total} Done</b></div>
        <ProgressBar value={(done / total) * 100} />
      </div>
      <h2 className="sec">📖 Chapter Stories</h2>
      <div className="grid">
        {mod.stories.map((s, i) => {
          const score = progress[s.id];
          const isDone = score !== undefined;
          const unlocked = i === 0 || progress[mod.stories[i - 1].id] !== undefined;
          return (
            <Card key={s.id} title={s.title} locked={!unlocked} highlight={unlocked && !isDone}
              emoji={isDone ? "✅" : unlocked ? "📖" : "🔒"} tone={isDone ? "peach" : "lav"}
              sub={isDone ? `Best score: ${score}% · Completed` : unlocked ? "Tap to start today! 🚀" : `Unlocks after Chapter ${i}`}
              onClick={() => nav(`/story/${mod.id}/${s.id}`)} />
          );
        })}
      </div>
    </div>
  );
}