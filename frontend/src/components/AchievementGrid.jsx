import { useGame } from "../context/GameContext";
import ProgressBar from "./ProgressBar";

const pretty = (key) =>
  new Date(`${key}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function AchievementGrid() {
  const { achievements } = useGame();
  return (
    <div className="ach-grid">
      {achievements.map((a) => (
        <div key={a.id} className={`ach ${a.isUnlocked ? "on" : "off"}`}>
          <div className="ach-icon">
            {a.icon}
            {!a.isUnlocked && <span className="lock">🔒</span>}
          </div>
          <div className="ach-body">
            <h3>{a.name}</h3>
            <p>{a.description}</p>
            {a.isUnlocked ? (
              <span className="ach-status done">✓ Unlocked · {pretty(a.unlockedOn)}</span>
            ) : (
              <>
                <ProgressBar value={(a.current / a.target) * 100} />
                <span className="ach-status">Locked · {a.current} / {a.target}</span>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}