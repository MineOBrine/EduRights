import { Link } from "react-router-dom";
import { useModules } from "../context/ModulesContext";
import { STREAK_TARGET } from "../data/achievements";
import { useGame } from "../context/GameContext";
import { gateFor, moduleScore } from "../utils/moduleGate";
import ProgressBar from "../components/ProgressBar";
import AchievementGrid from "../components/AchievementGrid";
import { useLanguage } from "../context/LanguageContext";

export default function Progress() {
  const { modules, loading, error, reload } = useModules();
  const { level, points, pointsToNext, progress, totals, streak, moduleStats, badges, achievements, showLocked } = useGame();
  const { t, locale } = useLanguage();

  if (loading) return <div className="screen"><p>{t("common.loadingProgress")}</p></div>;
  if (error) {
    return (
      <div className="screen">
        <div className="error" role="alert">{error}</div>
        <button className="btn" onClick={reload}>{t("common.tryAgain")}</button>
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
      <h1 className="title">{t("prog.title")}</h1>

      <section className="hero">
        <div>
          <h1>{t("prog.level", { level })}</h1>
          <p>{t("prog.xpTotal", { points })}</p>
        </div>
        <div className="hero-level">
          <b>{t("prog.xpOf", { xp })}</b>
          <ProgressBar value={xp} />
          <small>{t("prog.xpTo", { n: pointsToNext, next: level + 1 })}</small>
        </div>
      </section>

      <div className="tiles">
        <div className="tile"><b>{totals?.modulesCompleted ?? 0}/{totals?.totalModules ?? modules.length}</b><span>{t("tile.modulesDone")}</span></div>
        <div className="tile"><b>{avg}</b><span>{t("tile.avgScore")}</span></div>
        <div className="tile"><b>{totals?.answersRight ?? 0}</b><span>{t("tile.answersRight")}</span></div>
        <div className="tile"><b>{totals?.perfectScores ?? 0}</b><span>{t("tile.perfect")}</span></div>
      </div>

      <h2 className="sec">{t("prog.streak")}</h2>
      <div className="panel">
        <div className="streak-nums">
          <div><b>{current}</b><span>{t("prog.dayStreak")}</span></div>
          <div><b>{best}</b><span>{t("prog.bestStreak")}</span></div>
          <div><b>{daysLearned}</b><span>{t("prog.daysLearned")}</span></div>
        </div>
        <div className="week">
          {week.map((d, idx) => (
            <div key={d.date} className={`day ${d.learned ? "on" : ""} ${idx === week.length - 1 ? "today" : ""}`}>
              <span>{new Date(`${d.date}T00:00:00`).toLocaleDateString(locale, { weekday: "short" })}</span>
              <i>{d.learned ? "✓" : ""}</i>
            </div>
          ))}
        </div>
        <ProgressBar value={(Math.min(current, STREAK_TARGET) / STREAK_TARGET) * 100} />
        <p className="note">{t("prog.towardBadge", { n: Math.min(current, STREAK_TARGET), target: STREAK_TARGET })}</p>
      </div>

      <h2 className="sec">{t("prog.modules")}</h2>
      {modules.map((m) => {
        const { done, total } = moduleStats(m);
        const gate = gateFor(modules, m, progress, level);
        const locked = gate.locked;
        const lockLabel = gate.reason === "score"
          ? t("prog.lockScore", { score: gate.score, required: gate.required })
          : gate.reason === "finish"
            ? t("prog.lockFinish")
            : t("prog.lockLevel", { level: m.unlockLevel });
        return (
          <div className="panel mod-row" key={m.id}>
            <div className="thumb">{m.emoji}</div>
            <div className="txt">
              <h3>{m.title}</h3>
              <ProgressBar value={total ? (done / total) * 100 : 0} />
              <p>
                {t("prog.modLine", { done, total, status: done === total ? t("prog.completedTick") : done ? t("status.inProgress") : t("status.notStarted") })}
                {done > 0 ? t("prog.scoreSuffix", { score: moduleScore(m, progress) }) : ""}
              </p>
            </div>
            {locked
              ? <button className="tag" onClick={() => showLocked(m)}>{lockLabel}</button>
              : <Link to={`/module/${m.id}`} className="tag go">{t("prog.open")}</Link>}
          </div>
        );
      })}

      <h2 className="sec">{t("prog.quizScores")}</h2>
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

      <h2 className="sec">{t("prog.badgesTitle")}</h2>
      <p className="intro">{t("prog.earned", { n: badges.length, total: achievements.length })}</p>
      <AchievementGrid />
    </div>
  );
}