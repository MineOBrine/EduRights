import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchUsers, fetchRequests, reviewRequest, errorMessage } from "../api/admin";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const [list, reqs] = await Promise.all([fetchUsers(), fetchRequests()]);
      setUsers(list.users);
      setPending(reqs.requests);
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

  const review = async (id, approve) => {
    try {
      await reviewRequest(id, approve);
      await load();
    } catch (ex) {
      setErr(errorMessage(ex));
    }
  };

  return (
    <main className="adm-page">
      <h1>User Management</h1>
      {err && <div className="error" role="alert">{err}</div>}
      {loading && <p className="adm-muted">Loading...</p>}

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
              <div className="adm-muted">
                Level {u.level} · {u.points} XP · {u.storiesCompleted} stories done
              </div>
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