import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { modules } from "../data/modules";
import { ACHIEVEMENTS, dayKey } from "../data/achievements";
import { summarize, status, resetSave, last7, prettyDay } from "../data/adminData";
import { useAuth } from "../context/AuthContext";
import ProgressBar from "../components/ProgressBar";
import AdminUserForm from "../components/AdminUserForm";

const LABEL = { new: "Not started", active: "Active", inactive: "Inactive" };

export default function AdminUser() {
  const { userId } = useParams();
  const nav = useNavigate();
  const { users, user: me, adminDeleteUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [, refresh] = useState(0);

  const u = users.find((x) => x.id === userId);
  if (!u) return <Navigate to="/admin" replace />;

  const sum = summarize(u.id);
  const s = sum.save;
  const st = status(sum);
  const self = u.id === me.id;
  const today = dayKey();
  const xp = s.points % 100;
  const stories = modules.flatMap((m) => m.stories.map((x) => ({ m, x })));

  const remove = () => {
    if (!window.confirm(`Delete ${u.name}'s account and all their progress? This cannot be undone.`)) return;
    try { adminDeleteUser(u.id); nav("/admin"); } catch (e) { window.alert(e.message); }
  };
  const reset = () => {
    if (!window.confirm(`Reset all of ${u.name}'s progress?`)) return;
    resetSave(u.id);
    refresh((n) => n + 1);
  };

  return (
    <div className="screen" style={{ maxWidth: 1200 }}>
      <Link to="/admin" className="back">← All users</Link>

      <div className="panel user-head">
        <div className="big-avatar">{u.avatar ?? "🦉"}</div>
        <div className="info">
          <h1>{u.name}</h1>
          <p className="note">{u.email} · Joined {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"} · Last active {prettyDay(sum.lastActive)}</p>
          <span className={`chip-s ${u.role === "admin" ? "admin" : ""}`}>{u.role === "admin" ? "Admin" : "Player"}</span>{" "}
          <span className={`chip-s ${st}`}>{LABEL[st]}</span>
        </div>
        <div className="acts">
          <button className="btn sm" onClick={() => setEditing(true)}>✏️ Edit</button>
          <button className="btn sm light" onClick={reset} disabled={self} title={self ? "Use Profile → Reset my progress for your own account" : ""}>↺ Reset progress</button>
          <button className="btn sm danger" onClick={remove} disabled={self} title={self ? "You can't delete your own account" : ""}>🗑 Delete</button>
        </div>
      </div>

      <div className="tiles">
        <div className="tile"><b>{sum.level}</b><span>Level</span></div>
        <div className="tile"><b>{sum.points}</b><span>XP</span></div>
        <div className="tile"><b>{sum.modulesDone}/{modules.length}</b><span>Modules done</span></div>
        <div className="tile"><b>{sum.avgScore === null ? "—" : `${sum.avgScore}%`}</b><span>Average score</span></div>
      </div>
      <div className="panel" style={{ marginTop: 18 }}>
        <div className="row"><b>Progress to Level {sum.level + 1}</b><b className="purple">{xp} / 100 XP</b></div>
        <ProgressBar value={xp} />
        <p className="note">Answers right: {sum.accuracy === null ? "—" : `${sum.accuracy}%`}</p>
      </div>

      <div className="detail-grid">
        <div>
          <h2 className="sec">📚 Modules</h2>
          {modules.map((m) => {
            const done = m.stories.filter((x) => s.progress[x.id] !== undefined).length;
            return (
              <div className="panel mod-row" key={m.id}>
                <div className="thumb">{m.emoji}</div>
                <div className="txt">
                  <h3>{m.title}</h3>
                  <ProgressBar value={(done / m.stories.length) * 100} />
                  <p>{done} of {m.stories.length} stories · {done === m.stories.length ? "Completed ✅" : sum.level < m.unlockLevel ? `🔒 Level ${m.unlockLevel}` : done ? "In progress" : "Not started"}</p>
                </div>
              </div>
            );
          })}

          <h2 className="sec">🔥 Learning streak</h2>
          <div className="panel">
            <div className="streak-nums">
              <div><b>{sum.streak}</b><span>current</span></div>
              <div><b>{sum.bestStreak}</b><span>best</span></div>
              <div><b>{s.activityDays.length}</b><span>days learned</span></div>
            </div>
            <div className="week">
              {last7().map((d) => {
                const k = dayKey(d);
                const on = s.activityDays.includes(k);
                return (
                  <div key={k} className={`day ${on ? "on" : ""} ${k === today ? "today" : ""}`}>
                    <span>{d.toLocaleDateString(undefined, { weekday: "short" })}</span><i>{on ? "✓" : ""}</i>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <h2 className="sec">📝 Quiz scores</h2>
          <div className="panel">
            {stories.map(({ m, x }) => {
              const score = s.progress[x.id];
              const played = score !== undefined;
              return (
                <div className="score-row" key={x.id}>
                  <span className="emoji">{x.emoji}</span>
                  <div><b>{x.title}</b><br /><small>{m.title}{played ? ` · played ${s.attempts[x.id] ?? 1}×` : ""}</small></div>
                  <ProgressBar value={played ? score : 0} />
                  <b className={`score-pct ${played ? "purple" : ""}`}>{played ? `${score}%` : "—"}</b>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <h2 className="sec">🏅 Achievements ({sum.badges.length} of {ACHIEVEMENTS.length})</h2>
      <div className="ach-grid">
        {ACHIEVEMENTS.map((a) => {
          const got = s.unlocked[a.id];
          const cur = Math.min(a.value(s), a.target);
          return (
            <div key={a.id} className={`ach ${got ? "on" : "off"}`}>
              <div className="ach-icon">{a.icon}{!got && <span className="lock">🔒</span>}</div>
              <div className="ach-body">
                <h3>{a.name}</h3><p>{a.description}</p>
                {got
                  ? <span className="ach-status done">✓ Unlocked · {prettyDay(got)}</span>
                  : <><ProgressBar value={(cur / a.target) * 100} /><span className="ach-status">Locked · {cur} / {a.target}</span></>}
              </div>
            </div>
          );
        })}
      </div>

      {editing && <AdminUserForm editing={u} onClose={() => setEditing(false)} />}
    </div>
  );
}