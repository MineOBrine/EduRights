import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminUsers() {
  const { users, adminReviewRequest } = useAuth();
  const [err, setErr] = useState("");

  const pending = users.filter((u) => u.adminRequest === "pending");

  const review = (id, approve) => {
    try { setErr(""); adminReviewRequest(id, approve); }
    catch (ex) { setErr(ex.message); }
  };

  return (
    <main className="adm-page">
      <h1>User Management</h1>
      {err && <div className="error" role="alert">{err}</div>}

      <section className="adm-card">
        <h2>Pending admin requests ({pending.length})</h2>
        {pending.length === 0 && <p className="adm-muted">No pending requests.</p>}
        {pending.map((u) => (
          <div key={u.id} className="adm-row">
            <div>
              <strong>{u.name}</strong>
              <div className="adm-muted">{u.email}</div>
            </div>
            <div className="adm-actions">
              <button className="adm-btn" onClick={() => review(u.id, true)}>Approve</button>
              <button className="adm-btn ghost" onClick={() => review(u.id, false)}>Reject</button>
            </div>
          </div>
        ))}
      </section>

      <section className="adm-card">
        <h2>All users ({users.length})</h2>
        {users.map((u) => (
          <div key={u.id} className="adm-row">
            <div>
              <strong>{u.name}</strong>
              <div className="adm-muted">{u.email}</div>
            </div>
            <div className="adm-actions">
              <span className="adm-tag">{u.role === "admin" ? "Admin" : "Player"}</span>
              <Link className="adm-btn ghost" to={`/admin/users/${u.id}`}>View</Link>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}