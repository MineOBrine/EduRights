import { Link } from "react-router-dom";
import { modules } from "../data/modules";
import { currentStreak, longestStreak, dayKey, STREAK_TARGET } from "../data/achievements";
import { useGame } from "../context/GameContext";
import ProgressBar from "../components/ProgressBar";
import AchievementGrid from "../components/AchievementGrid";

// the last 7 days, oldest first, ending today
const last7 = () => Array.from({ length: 7 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (6 - i));
  return d;
});

export default function Progress() {
  const { level, points, progress, attempts, tally, activityDays, moduleStats, badges, achievements, showLocked } = useGame();

  const xp = points % 100;
  const streak = currentStreak(activityDays);
  const today = dayKey();

  const stories = modules.flatMap((m) => m.stories.map((s) => ({ m, s })));
  const played = stories.filter(({ s }) => progress[s.id] !== undefined);
  const avg = played.length ? Math.round(played.reduce((sum, { s }) => sum + progress[s.id], 0) / played.length) : null;
  const perfect = played.filter(({ s }) => progress[s.id] === 100).length;
  const accuracy = tally.total ? Math.round((tally.correct / tally.total) * 100) : null;
  const modulesDone = modules.filter((m) => { const { done, total } = moduleStats(m); return done === total; }).length;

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
          <small>{100 - xp} XP to Level {level + 1}</small>
        </div>
      </section>

      <div className="tiles">
        <div className="tile"><b>{modulesDone}/{modules.length}</b><span>Modules done</span></div>
        <div className="tile"><b>{avg === null ? "—" : `${avg}%`}</b><span>Average score</span></div>
        <div className="tile"><b>{accuracy === null ? "—" : `${accuracy}%`}</b><span>Answers right</span></div>
        <div className="tile"><b>{perfect}</b><span>Perfect scores</span></div>
      </div>

      <h2 className="sec">🔥 Learning streak</h2>
      <div className="panel">
        <div className="streak-nums">
          <div><b>{streak}</b><span>day streak</span></div>
          <div><b>{longestStreak(activityDays)}</b><span>best streak</span></div>
          <div><b>{activityDays.length}</b><span>days learned</span></div>
        </div>
        <div className="week">
          {last7().map((d) => {
            const k = dayKey(d);
            const on = activityDays.includes(k);
            return (
              <div key={k} className={`day ${on ? "on" : ""} ${k === today ? "today" : ""}`}>
                <span>{d.toLocaleDateString(undefined, { weekday: "short" })}</span>
                <i>{on ? "✓" : ""}</i>
              </div>
            );
          })}
        </div>
        <ProgressBar value={(Math.min(streak, STREAK_TARGET) / STREAK_TARGET) * 100} />
        <p className="note">{Math.min(streak, STREAK_TARGET)} of {STREAK_TARGET} days toward the 🔥 badge</p>
      </div>

      <h2 className="sec">📚 Modules</h2>
      {modules.map((m) => {
        const { done, total } = moduleStats(m);
        const locked = level < m.unlockLevel;
        return (
          <div className="panel mod-row" key={m.id}>
            <div className="thumb">{m.emoji}</div>
            <div className="txt">
              <h3>{m.title}</h3>
              <ProgressBar value={(done / total) * 100} />
              <p>{done} of {total} stories · {done === total ? "Completed ✅" : done ? "In progress" : "Not started"}</p>
            </div>
            {locked
              ? <button className="tag" onClick={() => showLocked(m)}>🔒 Level {m.unlockLevel}</button>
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
              <div><b>{s.title}</b><br /><small>{m.title}{isPlayed ? ` · played ${attempts[s.id] ?? 1}×` : ""}</small></div>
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