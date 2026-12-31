import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useModules } from "../context/ModulesContext";
import { useAuth } from "../context/AuthContext";
import { useGame } from "../context/GameContext";
import { errorMessage } from "../api/admin";
import AchievementGrid from "../components/AchievementGrid";
import { useLanguage } from "../context/LanguageContext";

const AVATARS = ["🦉", "🦊", "🐼", "🐯", "🦄", "🐙", "🐸", "🚀"];

export default function Profile() {
  const nav = useNavigate();
  const { user, logout, updateProfile } = useAuth();
  const { modules, loading, error, reload } = useModules();
  const { name, avatar, level, points, badges, achievements, progress, reset } = useGame();
  const { t } = useLanguage();
  const [draft, setDraft] = useState(name);
  const [saved, setSaved] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetMsg, setResetMsg] = useState("");

  const save = () => {
    if (!draft.trim()) return;
    updateProfile({ name: draft.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const resetProgress = async () => {
    if (!window.confirm(t("prof.confirmReset"))) return;
    setResetting(true);
    setResetMsg("");
    try {
      await reset();
      setResetMsg(t("prof.resetDone"));
    } catch (ex) {
      setResetMsg(errorMessage(ex));
    } finally {
      setResetting(false);
    }
  };

  if (loading) return <div className="screen"><p>{t("common.loading")}</p></div>;
  if (error) {
    return (
      <div className="screen">
        <div className="error" role="alert">{error}</div>
        <button className="btn" onClick={reload}>{t("common.tryAgain")}</button>
      </div>
    );
  }

  return (
    <div className="screen">
      <h1 className="title">{t("prof.title")}</h1>
      <div className="profile-grid">
        <aside className="panel id-card">
          <div className="big-avatar">{avatar}</div>
          <h2>{name}</h2>
          <p>{user.email}</p>
          <div className="picker">
            {AVATARS.map((a) => (
              <button key={a} className={a === avatar ? "on" : ""} onClick={() => updateProfile({ avatar: a })}>{a}</button>
            ))}
          </div>
          <button className="btn ghost" onClick={() => { logout(); nav("/login"); }}>{t("nav.logout")}</button>
        </aside>

        <div>
          <div className="panel">
            <label className="lbl">{t("prof.displayName")}</label>
            <input className="field" value={draft} maxLength={20} onChange={(e) => setDraft(e.target.value)} />
            <button className="btn" onClick={save}>{saved ? t("prof.saved") : t("prof.saveName")}</button>
          </div>

          <div className="tiles" style={{ gridTemplateColumns: "repeat(3,1fr)", marginTop: 0 }}>
            <div className="tile"><b>{level}</b><span>{t("tile.level")}</span></div>
            <div className="tile"><b>{points}</b><span>{t("tile.points")}</span></div>
            <div className="tile"><b>{badges.length}/{achievements.length}</b><span>{t("tile.badges")}</span></div>
          </div>

          <h2 className="sec">{t("prof.achievements")}</h2>
          <AchievementGrid />

          <h2 className="sec">{t("prof.history")}</h2>
          <div className="panel">
            {modules.flatMap((m) => m.stories.map((s) => ({ m, s }))).map(({ m, s }) => (
              <div className="hist" key={s.id}>
                <span>{s.emoji}</span>
                <div><b>{s.title}</b><br /><small>{m.title}</small></div>
                <b className={progress[s.id] !== undefined ? "purple" : ""}>{progress[s.id] !== undefined ? `${progress[s.id]}%` : t("prof.notPlayed")}</b>
              </div>
            ))}
          </div>

          <button className="link-danger" onClick={resetProgress} disabled={resetting}>
            {resetting ? t("prof.resetting") : t("prof.reset")}
          </button>
          {resetMsg && <p className="note">{resetMsg}</p>}
        </div>
      </div>
    </div>
  );
}