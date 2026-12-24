import { useNavigate } from "react-router-dom";
import { useModules } from "../context/ModulesContext";
import { useGame } from "../context/GameContext";
import { gateFor, lockHint } from "../utils/moduleGate";
import ProgressBar from "../components/ProgressBar";

export default function Scenarios() {
  const nav = useNavigate();
  const { modules, loading, error, reload } = useModules();
  const { level, points, progress, moduleStats, showLocked } = useGame();

  if (loading) {
    return <div className="screen"><p>Loading scenarios…</p></div>;
  }
  if (error) {
    return (
      <div className="screen">
        <div className="error" role="alert">{error}</div>
        <button className="btn" onClick={reload}>Try again</button>
      </div>
    );
  }

  const totalStories = modules.reduce((n, m) => n + m.stories.length, 0);
  const doneStories = modules.reduce((n, m) => n + moduleStats(m).done, 0);

  return (
    <div className="screen">
      <h1 className="title">Scenarios 🗺️</h1>

      <div className="panel sc-sum">
        <div>
          <b>{doneStories} of {totalStories} scenarios completed</b>
          <p className="note">Level {level} · {points} points · {modules.length} modules</p>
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
            ? `🔒 Score ${gate.score}% of ${gate.required}%`
            : gate.reason === "finish"
              ? "🔒 Finish the previous module"
              : `🔒 Locked · ${Math.max(0, needed - points)} points to go`
          : complete ? "✅ Completed" : done ? "⭐ In progress" : "🚀 Up next";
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
                <p>{locked ? lockHint(gate, m) : `${done} of ${total} scenarios done`}</p>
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
                    <div className="top"><span className="em">{s.emoji}</span><small>Scenario {i + 1}</small></div>
                    <h3>{s.title}</h3>
                    <p>
                      {isDone ? `✅ Completed · best ${score}%`
                        : open ? "🚀 Ready to play"
                        : locked ? "🔒 Module locked"
                        : `🔒 Finish “${m.stories[i - 1].title}” first`}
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