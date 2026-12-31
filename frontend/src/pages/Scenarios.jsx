import { useNavigate } from "react-router-dom";
import { useModules } from "../context/ModulesContext";
import { useGame } from "../context/GameContext";
import { gateFor, lockHint } from "../utils/moduleGate";
import ProgressBar from "../components/ProgressBar";
import { useLanguage } from "../context/LanguageContext";

export default function Scenarios() {
  const nav = useNavigate();
  const { modules, loading, error, reload } = useModules();
  const { level, points, progress, moduleStats, showLocked } = useGame();
  const { t } = useLanguage();

  if (loading) {
    return <div className="screen"><p>{t("common.loadingScenariosShort")}</p></div>;
  }
  if (error) {
    return (
      <div className="screen">
        <div className="error" role="alert">{error}</div>
        <button className="btn" onClick={reload}>{t("common.tryAgain")}</button>
      </div>
    );
  }

  const totalStories = modules.reduce((n, m) => n + m.stories.length, 0);
  const doneStories = modules.reduce((n, m) => n + moduleStats(m).done, 0);

  return (
    <div className="screen">
      <h1 className="title">{t("sc.title")}</h1>

      <div className="panel sc-sum">
        <div>
          <b>{t("sc.summary", { done: doneStories, total: totalStories })}</b>
          <p className="note">{t("sc.summaryNote", { level, points, modules: modules.length })}</p>
        </div>
        <ProgressBar value={totalStories ? (doneStories / totalStories) * 100 : 0} />
      </div>

      {modules.map((m) => {
        const { done, total } = moduleStats(m);
        const gate = gateFor(modules, m, progress, level);
        const locked = gate.locked;
        const complete = done === total;
        const needed = (m.unlockLevel - 1) * 100;
        const status = locked
          ? gate.reason === "score"
            ? t("sc.scoreTag", { score: gate.score, required: gate.required })
            : gate.reason === "finish"
              ? t("sc.finishPrev")
              : t("sc.lockedPoints", { points: Math.max(0, needed - points) })
          : complete ? t("sc.completed") : done ? t("sc.inProgress") : t("sc.upNext");
        const cls = locked ? "is-locked" : complete ? "is-done" : "is-current";

        // a locked module's header is clickable and explains what is needed to open it
        const headProps = locked
          ? { role: "button", tabIndex: 0, onClick: () => showLocked(m), onKeyDown: (e) => e.key === "Enter" && showLocked(m) }
          : {};

        return (
          <section key={m.id} className={`sc-module ${cls}`}>
            <div className="sc-head" {...headProps}>
              <div className="thumb">{m.emoji}</div>
              <div className="txt">
                <h2>{m.title}</h2>
                <p>{locked ? lockHint(gate, m, t) : t("sc.scenariosDone", { done, total })}</p>
                <ProgressBar value={total ? (done / total) * 100 : 0} />
              </div>
              <span className="tag">{status}</span>
            </div>

            <div className="sc-stories">
              {m.stories.map((s, i) => {
                const score = progress[s.id];
                const isDone = score !== undefined;
                const open = !locked && (i === 0 || progress[m.stories[i - 1].id] !== undefined);
                const state = isDone ? "done" : open ? "current" : "locked";
                const Tag = state === "locked" ? "div" : "button";
                return (
                  <Tag key={s.id} className={`sc-story ${state}`}
                    onClick={state === "locked" ? undefined : () => nav(`/story/${m.id}/${s.id}`)}>
                    <div className="top"><span className="em">{s.emoji}</span><small>{t("sc.scenarioN", { n: i + 1 })}</small></div>
                    <h3>{s.title}</h3>
                    <p>
                      {isDone ? t("sc.bestDone", { score })
                        : open ? t("sc.ready")
                        : locked ? t("sc.moduleLocked")
                        : t("sc.finishFirst", { title: m.stories[i - 1].title })}
                    </p>
                  </Tag>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}