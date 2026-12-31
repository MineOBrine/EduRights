import { Link, useNavigate } from "react-router-dom";
import { useModules } from "../context/ModulesContext";
import { useGame } from "../context/GameContext";
import { gateFor, lockHint } from "../utils/moduleGate";
import ProgressBar from "../components/ProgressBar";
import Card from "../components/Card";
import AchievementGrid from "../components/AchievementGrid";
import { useLanguage } from "../context/LanguageContext";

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
  const { t } = useLanguage();

  if (loading) {
    return <div className="screen"><p>{t("common.loadingScenarios")}</p></div>;
  }
  if (error) {
    return (
      <div className="screen">
        <div className="error" role="alert">{error}</div>
        <button className="btn" onClick={reload}>{t("common.tryAgain")}</button>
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
    // the short topic name comes from the text file (works in every language); other modules fall back to the title
    const themeKey = `quest.theme.${cont.m.id}`;
    const themed = t(themeKey);
    const theme = themed !== themeKey ? themed : (QUEST_NAMES[cont.m.id] ?? cont.m.title.replace(/^Right to /i, "")); // "Right to Safety" -> "Safety"
    const doneInModule = moduleStats(cont.m).done;
    if (!hasStarted) {
      quest = { tag: t("home.tagBegin"), main: t("home.mainBegin", { theme }) };
    } else if (doneInModule === 0) {
      quest = { tag: t("home.tagNew"), main: t("home.mainNew", { theme }) };
    } else {
      quest = { tag: t("home.tagProgress"), main: t("home.mainProgress", { theme }) };
    }
  }

  return (
    <div className="screen">
      <section className="hero">
        <div>
          <h1>{t("home.hi", { name })}</h1>
          <p>{t("home.ready")}</p>
          {cont ? (
            <Link
              className="btn yellow quest-btn"
              to={`/story/${cont.m.id}/${cont.s.id}`}
              title={t("home.nextScene", { title: cont.s.title })}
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
                <small>{t("home.almost")}</small>
                <strong>{t("home.improve", { module: blocked.m.title })}</strong>
              </span>
              <span className="quest-go" aria-hidden="true">→</span>
            </Link>
          ) : (
            <b>{t("home.allDone")}</b>
          )}
        </div>
        <div className="hero-level">
          <b>{t("home.level", { level })}</b>
          <ProgressBar value={points % 100} />
          <small>{t("home.pointsTo", { points: 100 - (points % 100), next: level + 1 })}</small>
        </div>
      </section>

      <div className="tiles">
        {[["tile.level", level], ["tile.points", points], ["tile.badges", badges.length], ["tile.stories", Object.keys(progress).length]].map(([l, v]) => (
          <div className="tile" key={l}><b>{v}</b><span>{t(l)}</span></div>
        ))}
      </div>

      <Link to="/help" className="help-banner">
        <span>💬</span>
        <div><b>{t("home.needHelp")}</b><p>{t("home.needHelpText")}</p></div>
        <span className="arrow">→</span>
      </Link>

      <h2 className="sec">{t("home.scenarios")}</h2>
      <div className="grid">
        {modules.map((m) => {
          const { done, total } = moduleStats(m);
          const gate = gateFor(modules, m, progress, level);
          const locked = gate.locked;
          return (
            <Card key={m.id} emoji={m.emoji} title={m.title} locked={locked}
              sub={locked ? lockHint(gate, m, t) : t("home.moduleSub", { done, total, status: done === total ? t("status.completed") : done ? t("status.inProgress") : t("status.notStarted") })}
              onClick={() => nav(`/module/${m.id}`)}
              onLockedClick={() => showLocked(m)} />
          );
        })}
      </div>
      
      <h2 className="sec">{t("home.achievements")}</h2>
      <AchievementGrid />
    </div>
  );
}