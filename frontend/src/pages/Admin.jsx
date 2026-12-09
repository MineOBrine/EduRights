import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { modules } from "../data/modules";
import { useAuth } from "../context/AuthContext";
import { summarize, status, prettyDay } from "../data/adminData";
import AdminUserForm from "../components/AdminUserForm";

const LABEL = { new: "Not started", active: "Active", inactive: "Inactive" };
const SORTERS = {
  name: (a, b) => a.u.name.localeCompare(b.u.name),
  xp: (a, b) => b.sum.points - a.sum.points,
  recent: (a, b) => (b.sum.lastActive || "").localeCompare(a.sum.lastActive || ""),
  joined: (a, b) => (b.u.createdAt || 0) - (a.u.createdAt || 0),
};

export default function Admin() {
  const { users } = useAuth();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [state, setState] = useState("all");
  const [sort, setSort] = useState("name");
  const [adding, setAdding] = useState(false);

  const rows = useMemo(() => users.map((u) => { const sum = summarize(u.id); return { u, sum, st: status(sum) }; }), [users]);

  const needle = q.trim().toLowerCase();
  const shown = rows
    .filter(({ u }) => (role === "all" || u.role === role) && `${u.name} ${u.email}`.toLowerCase().includes(needle))
    .filter(({ st }) => state === "all" || st === state)
    .sort(SORTERS[sort]);

  const avgLevel = rows.length ? (rows.reduce((n, r) => n + r.sum.level, 0) / rows.length).toFixed(1) : "0";
  const pending = users.filter((u) => u.adminRequest === "pending").length; // NEW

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

      <div className="tiles">
        <div className="tile"><b>{rows.length}</b><span>Total users</span></div>
        <div className="tile"><b>{rows.filter((r) => r.st === "active").length}</b><span>Active (7 days)</span></div>
        <div className="tile"><b>{avgLevel}</b><span>Average level</span></div>
        <div className="tile"><b>{rows.reduce((n, r) => n + r.sum.storiesDone, 0)}</b><span>Stories completed</span></div>
      </div>

      {/* NEW: shows only when someone is waiting for admin approval */}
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
                    <span className="av">{u.avatar ?? "🦉"}</span>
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
        {!shown.length && <div className="empty">No users match your search or filters.</div>}
      </div>

      {adding && <AdminUserForm onClose={() => setAdding(false)} />}
    </div>
  );
}