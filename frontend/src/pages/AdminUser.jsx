import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { dayKey } from "../data/achievements";
import { last7, prettyDay } from "../data/adminData";
import { useAuth } from "../context/AuthContext";
import ProgressBar from "../components/ProgressBar";
import AdminUserForm from "../components/AdminUserForm";
import {
  fetchUser,
  fetchModules,
  deleteUser,
  resetUserProgress,
  errorMessage,
} from "../api/admin";

const PER_LEVEL = 100; // points per level, same as the backend
const DAY_MS = 24 * 60 * 60 * 1000;
const LABEL = { new: "Not started", active: "Active", inactive: "Inactive" };

// Display names for the badge ids the backend stores (backend/src/config/badgeRules.js)
const BADGES = [
  { id: "first_module", name: "First Steps", description: "Complete your first story" },
  { id: "perfect_score", name: "Perfect Score", description: "Answer every question right in a story" },
  { id: "module_champion", name: "Module Champion", description: "Finish every story in one topic" },
  { id: "rights_defender", name: "Rights Defender", description: "Finish 5 topics" },
  { id: "seven_day_streak", name: "7-Day Streak", description: "Learn 7 days in a row" },
  { id: "level_3", name: "Rising Star", description: "Reach level 3" },
  { id: "points_300", name: "Legal Eagle", description: "Earn 300 total points" },
];

const AVATARS = { owl: "🦉", cat: "🐱", dog: "🐶", fox: "🦊", lion: "🦁", panda: "🐼" };
const avatarOf = (a) => (!a ? "🦉" : AVATARS[a] ?? (a.length <= 4 ? a : "🦉"));

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const percent = (cm) =>
  cm.totalQuestions > 0 ? Math.round((cm.correctCount / cm.totalQuestions) * 100) : 0;

export default function AdminUser() {
  const { userId } = useParams();
  const nav = useNavigate();
  const { user: me } = useAuth();
  const [u, setU] = useState(null);
  const [mods, setMods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [user, modules] = await Promise.all([fetchUser(userId), fetchModules()]);
      setU(user);
      setMods([...modules].sort(byOrder));
      setErr("");
    } catch (ex) {
      setErr(errorMessage(ex));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <div className="screen"><p className="note">Loading...</p></div>;
  }
  if (!u) {
    return (
      <div className="screen">
        <Link to="/admin" className="back">← All users</Link>
        <div className="error" role="alert">{err || "User not found."}</div>
      </div>
    );
  }

  const uid = u._id ?? u.id;
  const self = String(me?.id ?? me?._id ?? "") === String(uid);

  // Progress: one entry per completed story, keyed by module id + story slug
  const completed = u.completedModules || [];
  const doneMap = new Map(completed.map((cm) => [`${cm.moduleId}:${cm.storySlug}`, cm]));
  const stories = mods.flatMap((m) =>
    [...(m.stories || [])].sort(byOrder).map((x) => ({ m, x, cm: doneMap.get(`${m._id}:${x.slug}`) }))
  );
  const played = stories.filter((s) => s.cm);
  const avgScore = played.length
    ? Math.round(played.reduce((sum, s) => sum + percent(s.cm), 0) / played.length)
    : null;
  const totalQ = played.reduce((sum, s) => sum + s.cm.totalQuestions, 0);
  const rightQ = played.reduce((sum, s) => sum + s.cm.correctCount, 0);
  const accuracy = totalQ ? Math.round((rightQ / totalQ) * 100) : null;
  const modulesDone = mods.filter(
    (m) => (m.stories || []).length > 0 && m.stories.every((x) => doneMap.has(`${m._id}:${x.slug}`))
  ).length;

  // Activity
  const days = (u.learningDays || []).map((d) => new Date(d));
  const dayKeys = new Set(days.map((d) => dayKey(d)));
  const today = dayKey();
  const yesterday = dayKey(new Date(Date.now() - DAY_MS));
  const lastActive = days.length ? new Date(Math.max(...days.map((d) => d.getTime()))) : null;
  const st = !lastActive ? "new" : Date.now() - lastActive.getTime() <= 7 * DAY_MS ? "active" : "inactive";
  const streak = dayKeys.has(today) || dayKeys.has(yesterday) ? u.currentStreak || 0 : 0;

  const xp = (u.points || 0) % PER_LEVEL;

  const earned = new Set(u.badges || []);
  const badgeList = [
    ...BADGES,
    ...[...earned]
      .filter((id) => !BADGES.some((b) => b.id === id))
      .map((id) => ({ id, name: id, description: "" })),
  ];

  const remove = async () => {
    if (!window.confirm(`Delete ${u.name}'s account and all their progress? This cannot be undone.`)) return;
    try {
      await deleteUser(uid);
      nav("/admin");
    } catch (ex) {
      setErr(errorMessage(ex));
    }
  };

  const reset = async () => {
    if (!window.confirm(`Reset all of ${u.name}'s progress?`)) return;
    try {
      await resetUserProgress(uid);
      await load();
    } catch (ex) {
      setErr(errorMessage(ex));
    }
  };

  return (
    <div className="screen" style={{ maxWidth: 1200 }}>
      <Link to="/admin" className="back">← All users</Link>
      {err && <div className="error" role="alert">{err}</div>}

      <div className="panel user-head">
        <div className="big-avatar">{avatarOf(u.avatar)}</div>
        <div className="info">
          <h1>{u.name}</h1>
          <p className="note">
            {u.email} · Joined {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "-"} · Last active{" "}
            {prettyDay(lastActive && dayKey(lastActive))}
          </p>
          <span className={`chip-s ${u.role === "admin" ? "admin" : ""}`}>{u.role === "admin" ? "Admin" : "Player"}</span>{" "}
          <span className={`chip-s ${st}`}>{LABEL[st]}</span>
        </div>
        <div className="acts">
          <button className="btn sm" onClick={() => setEditing(true)}>✏️ Edit</button>
          <button className="btn sm light" onClick={reset} disabled={self} title={self ? "Use Profile to reset your own progress" : ""}>↺ Reset progress</button>
          <button className="btn sm danger" onClick={remove} disabled={self} title={self ? "You can't delete your own account" : ""}>🗑 Delete</button>
        </div>
      </div>

      {editing && (
        <AdminUserForm editing={{ ...u, id: uid }} onClose={() => setEditing(false)} onSaved={load} />
      )}

      <div className="tiles">
        <div className="tile"><b>{u.level}</b><span>Level</span></div>
        <div className="tile"><b>{u.points}</b><span>XP</span></div>
        <div className="tile"><b>{modulesDone}/{mods.length}</b><span>Modules done</span></div>
        <div className="tile"><b>{avgScore === null ? "-" : `${avgScore}%`}</b><span>Average score</span></div>
      </div>
      <div className="panel" style={{ marginTop: 18 }}>
        <div className="row"><b>Progress to Level {u.level + 1}</b><b className="purple">{xp} / {PER_LEVEL} XP</b></div>
        <ProgressBar value={xp} />
        <p className="note">Answers right: {accuracy === null ? "-" : `${accuracy}%`}</p>
      </div>

      <div className="detail-grid">
        <div>
          <h2 className="sec">📚 Modules</h2>
          {mods.map((m) => {
            const list = m.stories || [];
            const done = list.filter((x) => doneMap.has(`${m._id}:${x.slug}`)).length;
            const locked = u.level < m.unlockLevel;
            return (
              <div className="panel mod-row" key={m._id}>
                <div className="thumb">{m.icon}</div>
                <div className="txt">
                  <h3>{m.title}</h3>
                  <ProgressBar value={list.length ? (done / list.length) * 100 : 0} />
                  <p>
                    {done} of {list.length} stories ·{" "}
                    {list.length && done === list.length
                      ? "Completed ✅"
                      : locked
                      ? `🔒 Level ${m.unlockLevel}`
                      : done
                      ? "In progress"
                      : "Not started"}
                  </p>
                </div>
              </div>
            );
          })}

          <h2 className="sec">🔥 Learning streak</h2>
          <div className="panel">
            <div className="streak-nums">
              <div><b>{streak}</b><span>current</span></div>
              <div><b>{u.bestStreak || 0}</b><span>best</span></div>
              <div><b>{days.length}</b><span>days learned</span></div>
            </div>
            <div className="week">
              {last7().map((d) => {
                const k = dayKey(d);
                const on = dayKeys.has(k);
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
            {stories.map(({ m, x, cm }) => (
              <div className="score-row" key={`${m._id}:${x.slug}`}>
                <span className="emoji">{x.icon}</span>
                <div><b>{x.title}</b><br /><small>{m.title}</small></div>
                <ProgressBar value={cm ? percent(cm) : 0} />
                <b className={`score-pct ${cm ? "purple" : ""}`}>{cm ? `${percent(cm)}%` : "-"}</b>
              </div>
            ))}
          </div>
        </div>
      </div>

      <h2 className="sec">🏅 Achievements ({earned.size} of {badgeList.length})</h2>
      <div className="ach-grid">
        {badgeList.map((b) => {
          const got = earned.has(b.id);
          return (
            <div key={b.id} className={`ach ${got ? "on" : "off"}`}>
              <div className="ach-icon">🏅{!got && <span className="lock">🔒</span>}</div>
              <div className="ach-body">
                <h3>{b.name}</h3>
                <p>{b.description}</p>
                <span className={`ach-status ${got ? "done" : ""}`}>{got ? "✓ Unlocked" : "Locked"}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
