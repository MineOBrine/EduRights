import { useEffect } from "react";
import { useGame } from "../context/GameContext";
import { useModules } from "../context/ModulesContext";
import { gateFor } from "../utils/moduleGate";
import ProgressBar from "./ProgressBar";

export default function LockedModal() {
  const { lockedModule: m, closeLocked, points, level, progress } = useGame();
  const { modules } = useModules();

  // press Esc to close
  useEffect(() => {
    if (!m) return;
    const onKey = (e) => e.key === "Escape" && closeLocked();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [m, closeLocked]);

  if (!m) return null;

  const gate = gateFor(modules, m, progress, level);
  if (!gate.locked) return null; // nothing to warn about

  // What to show depends on why the module is locked
  let view;
  if (gate.reason === "finish") {
    view = {
      msg: `Finish every story in ${gate.prev.title} first. Then your score decides whether ${m.title} opens.`,
      stats: [[gate.done, "Stories done"], [gate.total, "Stories needed"], [gate.total - gate.done, "Still to go"]],
      pct: (gate.done / gate.total) * 100,
      hint: `Play all ${gate.total} stories in ${gate.prev.title} to continue.`,
    };
  } else if (gate.reason === "score") {
    view = {
      msg: `Your score in ${gate.prev.title} is ${gate.score}%, but you need ${gate.required}% to open ${m.title}. That's ${gate.needed} more points. Replay its stories to improve your best scores!`,
      stats: [[`${gate.score}%`, "Your score"], [`${gate.required}%`, "Minimum needed"], [gate.needed, "Points to go"]],
      pct: (gate.score / gate.required) * 100,
      hint: `Reach ${gate.required}% in ${gate.prev.title} to open ${m.title}.`,
    };
  } else {
    const needed = (m.unlockLevel - 1) * 100; // points required for that level
    const left = Math.max(0, needed - points);
    view = {
      msg: "You haven't earned enough points to unlock the next level yet. Keep playing to earn more points!",
      stats: [[points, "Your points"], [needed, "Points needed"], [left, "Still to go"]],
      pct: needed ? (points / needed) * 100 : 0,
      hint: `Reach Level ${m.unlockLevel} to open ${m.title}.`,
    };
  }

  return (
    <div className="modal-back" onClick={closeLocked}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="lock-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-icon">🔒</div>
        <h2 id="lock-title">{m.title} is still locked</h2>
        <p className="modal-msg">{view.msg}</p>

        <div className="pts">
          {view.stats.map(([value, label], i) => (
            <div key={label} className={i === 2 ? "left" : undefined}><b>{value}</b><span>{label}</span></div>
          ))}
        </div>
        <ProgressBar value={Math.min(100, view.pct)} />
        <small>{view.hint}</small>

        <button className="btn" onClick={closeLocked} autoFocus>Got it, keep playing!</button>
      </div>
    </div>
  );
}