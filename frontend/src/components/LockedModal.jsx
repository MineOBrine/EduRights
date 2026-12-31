import { useEffect } from "react";
import { useGame } from "../context/GameContext";
import { useModules } from "../context/ModulesContext";
import { gateFor } from "../utils/moduleGate";
import ProgressBar from "./ProgressBar";
import { useLanguage } from "../context/LanguageContext";

export default function LockedModal() {
  const { lockedModule: m, closeLocked, points, level, progress } = useGame();
  const { modules } = useModules();
  const { t } = useLanguage();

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
      msg: t("lock.finishMsg", { prev: gate.prev.title, module: m.title }),
      stats: [[gate.done, t("lock.storiesDone")], [gate.total, t("lock.storiesNeeded")], [gate.total - gate.done, t("lock.stillToGo")]],
      pct: (gate.done / gate.total) * 100,
      hint: t("lock.finishHint", { total: gate.total, prev: gate.prev.title }),
    };
  } else if (gate.reason === "score") {
    view = {
      msg: t("lock.scoreMsg", { prev: gate.prev.title, score: gate.score, required: gate.required, module: m.title, needed: gate.needed }),
      stats: [[`${gate.score}%`, t("lock.yourScore")], [`${gate.required}%`, t("lock.minNeeded")], [gate.needed, t("lock.pointsToGo")]],
      pct: (gate.score / gate.required) * 100,
      hint: t("lock.scoreHint", { required: gate.required, prev: gate.prev.title, module: m.title }),
    };
  } else {
    const needed = (m.unlockLevel - 1) * 100; // points required for that level
    const left = Math.max(0, needed - points);
    view = {
      msg: t("lock.levelMsg"),
      stats: [[points, t("lock.yourPoints")], [needed, t("lock.pointsNeeded")], [left, t("lock.stillToGo")]],
      pct: needed ? (points / needed) * 100 : 0,
      hint: t("lock.levelHint", { level: m.unlockLevel, module: m.title }),
    };
  }

  return (
    <div className="modal-back" onClick={closeLocked}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="lock-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-icon">🔒</div>
        <h2 id="lock-title">{t("lock.title", { module: m.title })}</h2>
        <p className="modal-msg">{view.msg}</p>

        <div className="pts">
          {view.stats.map(([value, label], i) => (
            <div key={label} className={i === 2 ? "left" : undefined}><b>{value}</b><span>{label}</span></div>
          ))}
        </div>
        <ProgressBar value={Math.min(100, view.pct)} />
        <small>{view.hint}</small>

        <button className="btn" onClick={closeLocked} autoFocus>{t("lock.gotIt")}</button>
      </div>
    </div>
  );
}