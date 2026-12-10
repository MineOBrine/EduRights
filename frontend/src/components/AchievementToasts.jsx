import { useEffect } from "react";
import { ACHIEVEMENTS } from "../data/achievements";
import { useGame } from "../context/GameContext";

function Toast({ id }) {
  const { dismissToast } = useGame();
  const a = ACHIEVEMENTS.find((x) => x.id === id);

  useEffect(() => {
    const t = setTimeout(() => dismissToast(id), 5000); // auto-hide after 5s
    return () => clearTimeout(t);
  }, [id, dismissToast]);

  return (
    <div className="toast" onClick={() => dismissToast(id)}>
      <span className="toast-icon">{a.icon}</span>
      <div>
        <small>Achievement unlocked!</small>
        <b>{a.name}</b>
        <p>{a.description}</p>
      </div>
    </div>
  );
}

export default function AchievementToasts() {
  const { toasts } = useGame();
  return <div className="toasts">{toasts.map((id) => <Toast key={id} id={id} />)}</div>;
}