import { useGame } from "../context/GameContext";
import ProgressBar from "./ProgressBar";
import { useLanguage } from "../context/LanguageContext";
import { badgeText } from "../i18n/badges";

const pretty = (key, locale) =>
  new Date(`${key}T00:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });

export default function AchievementGrid() {
  const { achievements } = useGame();
  const { t, locale } = useLanguage();
  return (
    <div className="ach-grid">
      {achievements.map((a) => (
        <div key={a.id} className={`ach ${a.isUnlocked ? "on" : "off"}`}>
          <div className="ach-icon">
            {a.icon}
            {!a.isUnlocked && <span className="lock">🔒</span>}
          </div>
          <div className="ach-body">
            <h3>{badgeText(t, a, "name")}</h3>
            <p>{badgeText(t, a, "desc")}</p>
            {a.isUnlocked ? (
              <span className="ach-status done">{t("ach.unlocked", { date: pretty(a.unlockedOn, locale) })}</span>
            ) : (
              <>
                <ProgressBar value={(a.current / a.target) * 100} />
                <span className="ach-status">{t("ach.locked", { current: a.current, target: a.target })}</span>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}