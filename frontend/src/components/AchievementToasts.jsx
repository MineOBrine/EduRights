import { useEffect } from "react";
import { ACHIEVEMENTS } from "../data/achievements";
import { useGame } from "../context/GameContext";
import { useLanguage } from "../context/LanguageContext";
import { badgeText } from "../i18n/badges";

function Toast({ id }) {
  const { dismissToast } = useGame();
  const { t } = useLanguage();
  const a = ACHIEVEMENTS.find((x) => x.id === id);

  useEffect(() => {
    const t = setTimeout(() => dismissToast(id), 5000); // auto-hide after 5s
    return () => clearTimeout(t);
  }, [id, dismissToast]);

  return (
    <div className="toast" onClick={() => dismissToast(id)}>
      <span className="toast-icon">{a.icon}</span>
      <div>
        <small>{t("toast.unlocked")}</small>
        <b>{badgeText(t, a, "name")}</b>
        <p>{badgeText(t, a, "desc")}</p>
      </div>
    </div>
  );
}

export default function AchievementToasts() {
  const { toasts } = useGame();
  return <div className="toasts">{toasts.map((id) => <Toast key={id} id={id} />)}</div>;
}