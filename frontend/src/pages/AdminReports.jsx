import { useAuth } from "../context/AuthContext";

const DAY = 24 * 60 * 60 * 1000;

export default function AdminReports() {
  const { users } = useAuth();

  const admins = users.filter((u) => u.role === "admin").length;
  const players = users.length - admins;
  const pending = users.filter((u) => u.adminRequest === "pending").length;
  const newThisWeek = users.filter((u) => Date.now() - (u.createdAt || 0) < 7 * DAY).length;
  const recent = [...users].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 5);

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