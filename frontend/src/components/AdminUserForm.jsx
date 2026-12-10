import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function AdminUserForm({ editing, onClose }) {
  const { adminAddUser, adminUpdateUser } = useAuth();
  const [f, setF] = useState({ name: editing?.name ?? "", email: editing?.email ?? "", password: "", role: editing?.role ?? "user" });
  const [err, setErr] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr(""); };

  const submit = (e) => {
    e.preventDefault();
    try {
      if (editing) adminUpdateUser(editing.id, f); else adminAddUser(f);
      onClose();
    } catch (ex) { setErr(ex.message); }
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <form className="modal form" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{editing ? "Edit user" : "Add a new user"}</h2>
        {err && <div className="error" role="alert">{err}</div>}

        <label className="lbl">Name</label>
        <input className="field" value={f.name} onChange={set("name")} maxLength={20} autoFocus />

        <label className="lbl">Email</label>
        <input className="field" type="email" value={f.email} onChange={set("email")} />

        <label className="lbl">{editing ? "New password (leave blank to keep the current one)" : "Password"}</label>
        <input className="field" type="text" value={f.password} onChange={set("password")} autoComplete="off" />

        <label className="lbl">Role</label>
        <select className="field" value={f.role} onChange={set("role")}>
          <option value="user">Player</option>
          <option value="admin">Admin</option>
        </select>

        <div className="row2">
          <button className="btn sm">{editing ? "Save changes" : "Add user"}</button>
          <button type="button" className="btn sm light" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}