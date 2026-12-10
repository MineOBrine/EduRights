import { Link, useNavigate } from "react-router-dom";
import { modules } from "../data/modules";
import { useGame } from "../context/GameContext";
import ProgressBar from "../components/ProgressBar";
import Card from "../components/Card";
import AchievementGrid from "../components/AchievementGrid";

export default function Home() {
  const nav = useNavigate();
  const { name, level, points, badges, progress, moduleStats, showLocked } = useGame();

  // find the first unlocked story the player hasn't finished
  let cont = null;
  for (const m of modules) {
    if (level < m.unlockLevel) continue;
    for (let i = 0; i < m.stories.length; i++) {
      const s = m.stories[i];
      const open = i === 0 || progress[m.stories[i - 1].id] !== undefined;
      if (open && progress[s.id] === undefined) { cont = { m, s }; break; }
    }
    if (cont) break;
  }

  return (
    <div className="screen">
      <section className="hero">
        <div>
          <h1>Hi, {name}! 👋</h1>
          <p>Ready for today's mission?</p>
          {cont
            ? <Link className="btn yellow" to={`/story/${cont.m.id}/${cont.s.id}`}>Continue: {cont.s.title} →</Link>
            : <b>All unlocked stories complete! 🎉</b>}
        </div>
        <div className="hero-level">
          <b>Level {level}</b>
          <ProgressBar value={points % 100} />
          <small>{100 - (points % 100)} points to Level {level + 1}</small>
        </div>
      </section>

      <div className="tiles">
        {[["Level", level], ["Points", points], ["Badges", badges.length], ["Stories done", Object.keys(progress).length]].map(([l, v]) => (
          <div className="tile" key={l}><b>{v}</b><span>{l}</span></div>
        ))}
      </div>

      <Link to="/help" className="help-banner">
        <span>💬</span>
        <div><b>Need help?</b><p>Stuck in the game or feeling worried? We're here for you.</p></div>
        <span className="arrow">→</span>
      </Link>

      <h2 className="sec">✨ Scenarios</h2>
      <div className="grid">
        {modules.map((m) => {
          const { done, total } = moduleStats(m);
          const locked = level < m.unlockLevel;
          return (
            <Card key={m.id} emoji={m.emoji} title={m.title} locked={locked}
              sub={locked ? `Unlocks at Level ${m.unlockLevel}` : `${done} of ${total} stories · ${done === total ? "Completed" : "In progress"}`}
              onClick={() => nav(`/module/${m.id}`)}
              onLockedClick={() => showLocked(m)} />
          );
        })}
      </div>

      <h2 className="sec">🏅 Achievements</h2>
      <AchievementGrid />
    </div>
  );
}