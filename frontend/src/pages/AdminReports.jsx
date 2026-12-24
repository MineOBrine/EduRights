import { useEffect, useState } from "react";
import { fetchUsersDetailed, fetchRequests, errorMessage } from "../api/admin";

const DAY = 24 * 60 * 60 * 1000;

export default function AdminReports() {
  const [users, setUsers] = useState([]);
  const [pending, setPending] = useState(0);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([fetchUsersDetailed(), fetchRequests()])
      .then(([list, reqs]) => {
        setUsers(list);
        setPending(reqs.requests.length);
      })
      .catch((ex) => setErr(errorMessage(ex)));
  }, []);

  const admins = users.filter((u) => u.role === "admin").length;
  const players = users.length - admins;
  const newThisWeek = users.filter((u) => Date.now() - new Date(u.createdAt || 0) < 7 * DAY).length;
  const recent = [...users].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 5);

  const stats = [
    ["Total users", users.length],
    ["Players", players],
    ["Admins", admins],
    ["Pending admin requests", pending],
    ["New this week", newThisWeek],
  ];

  return (
    <main className="adm-page">
      <h1>Reports</h1>
      {err && <div className="error" role="alert">{err}</div>}

      <div className="adm-stats">
        {stats.map(([label, value]) => (
          <div key={label} className="adm-card adm-stat">
            <div className="adm-num">{value}</div>
            <div>{label}</div>
          </div>
        ))}
      </div>

      <section className="adm-card">
        <h2>Recent sign-ups</h2>
        {recent.map((u) => (
          <div key={u.id} className="adm-row">
            <div>
              <strong>{u.name}</strong>
              <div className="adm-muted">{u.email}</div>
            </div>
            <span className="adm-muted">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}</span>
          </div>
        ))}
      </section>
    </main>
  );
}
