import { useEffect } from "react";
import { useGame } from "../context/GameContext";
import ProgressBar from "./ProgressBar";

export default function LockedModal() {
  const { lockedModule: m, closeLocked, points } = useGame();

  // press Esc to close
  useEffect(() => {
    if (!m) return;
    const onKey = (e) => e.key === "Escape" && closeLocked();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [m, closeLocked]);

  if (!m) return null;

  const needed = (m.unlockLevel - 1) * 100;   // points required for that level
  const left = Math.max(0, needed - points);   // points still to earn
  if (left === 0) return null;                 // already enough, nothing to warn about

  return (
    <div className="modal-back" onClick={closeLocked}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="lock-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-icon">🔒</div>
        <h2 id="lock-title">{m.title} is still locked</h2>
        <p className="modal-msg">You haven't earned enough points to unlock the next level yet. Keep playing to earn more points!</p>

        <div className="pts">
          <div><b>{points}</b><span>Your points</span></div>
          <div><b>{needed}</b><span>Points needed</span></div>
          <div className="left"><b>{left}</b><span>Still to go</span></div>
        </div>
        <ProgressBar value={(points / needed) * 100} />
        <small>Reach Level {m.unlockLevel} to open {m.title}.</small>

        <button className="btn" onClick={closeLocked} autoFocus>Got it, keep playing!</button>
      </div>
    </div>
  );
}