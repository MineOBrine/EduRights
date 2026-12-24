import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { dayKey } from "../data/achievements";
import { prettyDay } from "../data/adminData";
import { fetchUsersDetailed, fetchModules, fetchRequests, errorMessage } from "../api/admin";
import AdminUserForm from "../components/AdminUserForm";

const LABEL = { new: "Not started", active: "Active", inactive: "Inactive" };
const SORTERS = {
  name: (a, b) => a.u.name.localeCompare(b.u.name),
  xp: (a, b) => b.sum.points - a.sum.points,
  recent: (a, b) => (b.sum.lastActive || "").localeCompare(a.sum.lastActive || ""),
  joined: (a, b) => new Date(b.u.createdAt || 0) - new Date(a.u.createdAt || 0),
};

const DAY_MS = 24 * 60 * 60 * 1000;
const AVATARS = { owl: "🦉", cat: "🐱", dog: "🐶", fox: "🦊", lion: "🦁", panda: "🐼" };
const avatarOf = (a) => (!a ? "🦉" : AVATARS[a] ?? (a.length <= 4 ? a : "🦉"));

// Turns one server user record into the numbers the table shows
function summarize(u, modules) {
  const done = new Set((u.completedModules || []).map((c) => `${c.moduleId}:${c.storySlug}`));
  const days = (u.learningDays || []).map((d) => new Date(d));
  const keys = new Set(days.map((d) => dayKey(d)));
  const last = days.length ? new Date(Math.max(...days.map((d) => d.getTime()))) : null;
  const current = keys.has(dayKey()) || keys.has(dayKey(new Date(Date.now() - DAY_MS)));
  return {
    level: u.level || 1,
    points: u.points || 0,
    storiesDone: done.size,
    modulesDone: modules.filter(
      (m) => (m.stories || []).length > 0 && m.stories.every((s) => done.has(`${m._id}:${s.slug}`))
    ).length,
    streak: current ? u.currentStreak || 0 : 0,
    lastActive: last ? dayKey(last) : null,
    st: !last ? "new" : Date.now() - last.getTime() <= 7 * DAY_MS ? "active" : "inactive",
  };
}

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [modules, setModules] = useState([]);
  const [pending, setPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [state, setState] = useState("all");
  const [sort, setSort] = useState("name");
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, mods, reqs] = await Promise.all([fetchUsersDetailed(), fetchModules(), fetchRequests()]);
      setUsers(list);
      setModules(mods);
      setPending(reqs.requests.length);
      setErr("");
    } catch (ex) {
      setErr(errorMessage(ex));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(
    () => users.map((u) => { const sum = summarize(u, modules); return { u, sum, st: sum.st }; }),
    [users, modules]
  );

  const needle = q.trim().toLowerCase();
  const shown = rows
    .filter(({ u }) => (role === "all" || u.role === role) && `${u.name} ${u.email}`.toLowerCase().includes(needle))
    .filter(({ st }) => state === "all" || st === state)
    .sort(SORTERS[sort]);

  const avgLevel = rows.length ? (rows.reduce((n, r) => n + r.sum.level, 0) / rows.length).toFixed(1) : "0";

  const exportCsv = () => {
    const safe = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const head = ["Name", "Email", "Role", "Level", "XP", "Stories done", "Modules done", "Streak", "Last active", "Joined"];
    const lines = shown.map(({ u, sum }) => [
      u.name, u.email, u.role, sum.level, sum.points, sum.storiesDone, sum.modulesDone, sum.streak,
      sum.lastActive ?? "", u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "",
    ].map(safe).join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([[head.map(safe).join(","), ...lines].join("\n")], { type: "text/csv" }));
    a.download = "edurights-users.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="screen" style={{ maxWidth: 1200 }}>
      <div className="adm-top">
        <h1 className="title">Admin Dashboard 🛡️</h1>
        <div className="row2">
          <button className="btn sm light" onClick={exportCsv}>⬇ Export CSV</button>
          <button className="btn sm" onClick={() => setAdding(true)}>+ Add user</button>
        </div>
      </div>

      {err && <div className="error" role="alert">{err}</div>}
      {loading && <p className="note">Loading...</p>}

      <div className="tiles">
        <div className="tile"><b>{rows.length}</b><span>Total users</span></div>
        <div className="tile"><b>{rows.filter((r) => r.st === "active").length}</b><span>Active (7 days)</span></div>
        <div className="tile"><b>{avgLevel}</b><span>Average level</span></div>
        <div className="tile"><b>{rows.reduce((n, r) => n + r.sum.storiesDone, 0)}</b><span>Stories completed</span></div>
      </div>

      {/* Shows only when someone is waiting for admin approval */}
      {pending > 0 && (
        <Link to="/admin/users" className="help-banner">
          <span>📨</span>
          <div>
            <b>{pending} pending admin {pending === 1 ? "request" : "requests"}</b>
            <p>Review and approve or reject them in User Management.</p>
          </div>
          <span className="arrow">Review →</span>
        </Link>
      )}

      <div className="adm-bar">
        <input className="field" placeholder="Search by name or email…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="field" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="all">All roles</option><option value="user">Players</option><option value="admin">Admins</option>
        </select>
        <select className="field" value={state} onChange={(e) => setState(e.target.value)}>
          <option value="all">Any activity</option><option value="active">Active (7 days)</option>
          <option value="inactive">Inactive</option><option value="new">Not started</option>
        </select>
        <select className="field" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="name">Sort: Name</option><option value="xp">Sort: Most XP</option>
          <option value="recent">Sort: Last active</option><option value="joined">Sort: Newest</option>
        </select>
      </div>

      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr><th>Player</th><th>Role</th><th>Level</th><th>XP</th><th>Modules</th><th>Streak</th><th>Last active</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {shown.map(({ u, sum, st }) => (
              <tr key={u.id}>
                <td>
                  <Link to={`/admin/users/${u.id}`} className="who">
                    <span className="av">{avatarOf(u.avatar)}</span>
                    <span><b>{u.name}</b><small>{u.email}</small></span>
                  </Link>
                </td>
                <td><span className={`chip-s ${u.role === "admin" ? "admin" : ""}`}>{u.role === "admin" ? "Admin" : "Player"}</span></td>
                <td>{sum.level}</td>
                <td>{sum.points}</td>
                <td>{sum.modulesDone}/{modules.length}</td>
                <td>{sum.streak} 🔥</td>
                <td>{prettyDay(sum.lastActive)}</td>
                <td><span className={`chip-s ${st}`}>{LABEL[st]}</span></td>
                <td><Link className="btn sm light" to={`/admin/users/${u.id}`}>View</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && !shown.length && <div className="empty">No users match your search or filters.</div>}
      </div>

      {adding && <AdminUserForm onClose={() => setAdding(false)} onSaved={load} />}
    </div>
  );
}
