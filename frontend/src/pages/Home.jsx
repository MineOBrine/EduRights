import { Link, useNavigate } from "react-router-dom";
import { useModules } from "../context/ModulesContext";
import { useGame } from "../context/GameContext";
import { gateFor, lockHint } from "../utils/moduleGate";
import ProgressBar from "../components/ProgressBar";
import Card from "../components/Card";
import AchievementGrid from "../components/AchievementGrid";

// Short names for the quest button, for modules whose titles are too long
const QUEST_NAMES = {
  childlabour: "Child Protection",
  consumer: "Consumer",
  environment: "Environment",
};

export default function Home() {
  const nav = useNavigate();
  const { modules, loading, error, reload } = useModules();
  const { name, level, points, badges, progress, moduleStats, showLocked } = useGame();

  if (loading) {
    return <div className="screen"><p>Loading your scenarios…</p></div>;
  }
  if (error) {
    return (
      <div className="screen">
        <div className="error" role="alert">{error}</div>
        <button className="btn" onClick={reload}>Try again</button>
      </div>
    );
  }

  // find the first open story the player hasn't finished
  let cont = null;
  for (const m of modules) {
    if (gateFor(modules, m, progress, level).locked) continue;
    for (let i = 0; i < m.stories.length; i++) {
      const s = m.stories[i];
      const open = i === 0 || progress[m.stories[i - 1].id] !== undefined;
      if (open && progress[s.id] === undefined) { cont = { m, s }; break; }
    }
    if (cont) break;
  }

  // nothing left to continue: is a module waiting on a better score?
  const blocked = cont
    ? null
    : modules
        .map((m) => ({ m, g: gateFor(modules, m, progress, level) }))
        .find(({ g }) => g.reason === "score");

  // ---------- quest button text, built from the player's progress ----------
  const hasStarted = Object.keys(progress).length > 0;
  let quest = null;
  if (cont) {
    const theme = QUEST_NAMES[cont.m.id] ?? cont.m.title.replace(/^Right to /i, ""); // "Right to Safety" -> "Safety"
    const doneInModule = moduleStats(cont.m).done;
    if (!hasStarted) {
      quest = { tag: "🚀 Your adventure begins!", main: `Unlock the ${theme} Quest` };
    } else if (doneInModule === 0) {
      quest = { tag: "🎉 New quest unlocked!", main: `Enter the ${theme} Quest` };
    } else {
      quest = { tag: "🔥 Quest in progress", main: `Continue the ${theme} Quest` };
    }
  }

  return (
    <div className="screen">
      <section className="hero">
        <div>
          <h1>Hi, {name}! 👋</h1>
          <p>Ready for today's mission?</p>
          {cont ? (
            <Link
              className="btn yellow quest-btn"
              to={`/story/${cont.m.id}/${cont.s.id}`}
              title={`Next scene: ${cont.s.title}`}
            >
              <span className="quest-icon" aria-hidden="true">{cont.m.emoji}</span>
              <span className="quest-text">
                <small>{quest.tag}</small>
                <strong>{quest.main}</strong>
              </span>
              <span className="quest-go" aria-hidden="true">→</span>
            </Link>
          ) : blocked ? (
            <Link className="btn yellow quest-btn" to={`/module/${blocked.g.prev.id}`}>
              <span className="quest-icon" aria-hidden="true">{blocked.g.prev.emoji}</span>
              <span className="quest-text">
                <small>💪 Almost there!</small>
                <strong>Improve your score to unlock {blocked.m.title}</strong>
              </span>
              <span className="quest-go" aria-hidden="true">→</span>
            </Link>
          ) : (
            <b>All unlocked stories complete! 🎉</b>
          )}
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
          const gate = gateFor(modules, m, progress, level);
          const locked = gate.locked;
          return (
            <Card key={m.id} emoji={m.emoji} title={m.title} locked={locked}
              sub={locked ? lockHint(gate, m) : `${done} of ${total} stories · ${done === total ? "Completed" : done ? "In progress" : "Not started"}`}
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