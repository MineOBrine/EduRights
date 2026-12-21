import { Link } from "react-router-dom";
import { useModules } from "../context/ModulesContext";
import { STREAK_TARGET } from "../data/achievements";
import { useGame } from "../context/GameContext";
import { gateFor, moduleScore } from "../utils/moduleGate";
import ProgressBar from "../components/ProgressBar";
import AchievementGrid from "../components/AchievementGrid";

export default function Progress() {
  const { modules, loading, error, reload } = useModules();
  const { level, points, pointsToNext, progress, totals, streak, moduleStats, badges, achievements, showLocked } = useGame();

  if (loading) return <div className="screen"><p>Loading your progress…</p></div>;
  if (error) {
    return (
      <div className="screen">
        <div className="error" role="alert">{error}</div>
        <button className="btn" onClick={reload}>Try again</button>
      </div>
    );
  }

  const xp = 100 - pointsToNext;
  const current = streak?.current ?? 0;
  const best = streak?.best ?? 0;
  const daysLearned = streak?.daysLearned ?? 0;
  const week = streak?.last7Days ?? []; // oldest first, ends today; dates are used exactly as the server sends them

  const stories = modules.flatMap((m) => m.stories.map((s) => ({ m, s })));
  const storiesDone = totals?.storiesCompleted ?? 0;
  const avg = storiesDone > 0 && totals?.averageScorePercent != null ? `${Math.round(totals.averageScorePercent)}%` : "—";

  return (
    <div className="screen">
      <h1 className="title">My Progress 📊</h1>

      <section className="hero">
        <div>
          <h1>Level {level}</h1>
          <p>{points} XP earned in total</p>
        </div>
        <div className="hero-level">
          <b>{xp} / 100 XP</b>
          <ProgressBar value={xp} />
          <small>{pointsToNext} XP to Level {level + 1}</small>
        </div>
      </section>

      <div className="tiles">
        <div className="tile"><b>{totals?.modulesCompleted ?? 0}/{totals?.totalModules ?? modules.length}</b><span>Modules done</span></div>
        <div className="tile"><b>{avg}</b><span>Average score</span></div>
        <div className="tile"><b>{totals?.answersRight ?? 0}</b><span>Answers right</span></div>
        <div className="tile"><b>{totals?.perfectScores ?? 0}</b><span>Perfect scores</span></div>
      </div>

      <h2 className="sec">🔥 Learning streak</h2>
      <div className="panel">
        <div className="streak-nums">
          <div><b>{current}</b><span>day streak</span></div>
          <div><b>{best}</b><span>best streak</span></div>
          <div><b>{daysLearned}</b><span>days learned</span></div>
        </div>
        <div className="week">
          {week.map((d, idx) => (
            <div key={d.date} className={`day ${d.learned ? "on" : ""} ${idx === week.length - 1 ? "today" : ""}`}>
              <span>{new Date(`${d.date}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" })}</span>
              <i>{d.learned ? "✓" : ""}</i>
            </div>
          ))}
        </div>
        <ProgressBar value={(Math.min(current, STREAK_TARGET) / STREAK_TARGET) * 100} />
        <p className="note">{Math.min(current, STREAK_TARGET)} of {STREAK_TARGET} days toward the 🔥 badge</p>
      </div>

      <h2 className="sec">📚 Modules</h2>
      {modules.map((m) => {
        const { done, total } = moduleStats(m);
        const gate = gateFor(modules, m, progress, level);
        const locked = gate.locked;
        const lockLabel = gate.reason === "score"
          ? `🔒 ${gate.score}% / ${gate.required}%`
          : gate.reason === "finish"
            ? "🔒 Finish previous"
            : `🔒 Level ${m.unlockLevel}`;
        return (
          <div className="panel mod-row" key={m.id}>
            <div className="thumb">{m.emoji}</div>
            <div className="txt">
              <h3>{m.title}</h3>
              <ProgressBar value={total ? (done / total) * 100 : 0} />
              <p>
                {done} of {total} stories · {done === total ? "Completed ✅" : done ? "In progress" : "Not started"}
                {done > 0 ? ` · Score ${moduleScore(m, progress)}%` : ""}
              </p>
            </div>
            {locked
              ? <button className="tag" onClick={() => showLocked(m)}>{lockLabel}</button>
              : <Link to={`/module/${m.id}`} className="tag go">Open →</Link>}
          </div>
        );
      })}

      <h2 className="sec">📝 Quiz scores</h2>
      <div className="panel">
        {stories.map(({ m, s }) => {
          const score = progress[s.id];
          const isPlayed = score !== undefined;
          return (
            <div className="score-row" key={s.id}>
              <span className="emoji">{s.emoji}</span>
              <div><b>{s.title}</b><br /><small>{m.title}</small></div>
              <ProgressBar value={isPlayed ? score : 0} />
              <b className={`score-pct ${isPlayed ? "purple" : ""}`}>{isPlayed ? `${score}%` : "—"}</b>
            </div>
          );
        })}
      </div>

      <h2 className="sec">🏅 Badges &amp; achievements</h2>
      <p className="intro">{badges.length} of {achievements.length} earned</p>
      <AchievementGrid />
    </div>
  );
}