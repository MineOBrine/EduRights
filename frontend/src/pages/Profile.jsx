import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { modules } from "../data/modules";
import { useAuth } from "../context/AuthContext";
import { useGame } from "../context/GameContext";
import AchievementGrid from "../components/AchievementGrid";

const AVATARS = ["🦉", "🦊", "🐼", "🐯", "🦄", "🐙", "🐸", "🚀"];

export default function Profile() {
  const nav = useNavigate();
  const { user, logout, updateProfile } = useAuth();
  const { name, avatar, level, points, badges,achievements, progress, reset } = useGame();
  const [draft, setDraft] = useState(name);
  const [saved, setSaved] = useState(false);

  const save = () => {
    if (!draft.trim()) return;
    updateProfile({ name: draft.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div className="screen">
      <h1 className="title">My Profile</h1>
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
          <button className="btn ghost" onClick={() => { logout(); nav("/login"); }}>Log out</button>
        </aside>

        <div>
          <div className="panel">
            <label className="lbl">Display name</label>
            <input className="field" value={draft} maxLength={20} onChange={(e) => setDraft(e.target.value)} />
            <button className="btn" onClick={save}>{saved ? "Saved ✓" : "Save name"}</button>
          </div>

          <div className="tiles" style={{ gridTemplateColumns: "repeat(3,1fr)", marginTop: 0 }}>
            <div className="tile"><b>{level}</b><span>Level</span></div>
            <div className="tile"><b>{points}</b><span>Points</span></div>
           <div className="tile"><b>{badges.length}/{achievements.length}</b><span>Badges</span></div>
          </div>
                    <h2 className="sec">🏅 Achievements</h2>
          <AchievementGrid />

          <h2 className="sec">📜 Story history</h2>
          <div className="panel">
            {modules.flatMap((m) => m.stories.map((s) => ({ m, s }))).map(({ m, s }) => (
              <div className="hist" key={s.id}>
                <span>{s.emoji}</span>
                <div><b>{s.title}</b><br /><small>{m.title}</small></div>
                <b className={progress[s.id] !== undefined ? "purple" : ""}>{progress[s.id] !== undefined ? `${progress[s.id]}%` : "Not played"}</b>
              </div>
            ))}
          </div>

          <button className="link-danger" onClick={() => window.confirm("Reset all your progress?") && reset()}>Reset my progress</button>
        </div>
      </div>
    </div>
  );
}