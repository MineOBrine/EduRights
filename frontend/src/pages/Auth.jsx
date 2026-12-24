import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const FLOATERS = ["⭐", "📖", "🏅", "🛡️", "⚖️", "🎓"];

// Pull a readable message out of an API error
const apiMessage = (ex) =>
  ex.response?.data?.message ||
  ex.response?.data?.error ||
  (ex.request ? "Can't reach the server. Please try again." : ex.message);

export default function Auth({ mode }) {
  const isSignup = mode === "signup";
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "", requestedRole: "player" });
  const [err, setErr] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  // switching between Log In and Sign Up clears any old error
  useEffect(() => { setErr(""); }, [mode]);

  if (user) return <Navigate to="/" replace />;

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr(""); };
  const pickRole = (role) => { setF({ ...f, requestedRole: role }); setErr(""); };

  // Fetch the full profile (includes role) using the fresh token
  const loadProfile = async (token, fallbackUser) => {
    try {
      const { data } = await api.get("/users/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      return { role: "player", ...fallbackUser, ...data.user };
    } catch {
      return { role: "player", ...fallbackUser };
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setErr("");
    setBusy(true);
    try {
      if (isSignup) {
        if (f.name.trim().length < 2) throw new Error("Please enter your name.");
        if (f.password.length < 6) throw new Error("Password must be at least 6 characters.");
        let data;
        try {
          ({ data } = await api.post("/auth/register", {
            name: f.name.trim(),
            email: f.email.trim().toLowerCase(),
            password: f.password,
            requestedRole: f.requestedRole === "admin" ? "admin" : "player", // backend ignores this for now
          }));
        } catch (ex) { throw new Error(apiMessage(ex)); }
        login(await loadProfile(data.token, data.user), data.token);
      } else {
        const email = f.email.trim().toLowerCase();
        let data;
        try {
          ({ data } = await api.post("/auth/login", { email, password: f.password }));
        } catch (ex) {
          // Not a backend account: try the demo accounts (needed for the demo admin until the admin API exists)
          try { login({ email, password: f.password }); nav("/"); return; }
          catch { throw new Error(apiMessage(ex)); }
        }
        login(await loadProfile(data.token, data.user), data.token);
      }
      nav("/");
    } catch (ex) { setErr(ex.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="gate">
      {FLOATERS.map((e, i) => (
        <span key={i} className={`floater f${i}`} aria-hidden="true">{e}</span>
      ))}

      <div className="gate-wrap">
        <div className={`gate-card ${err ? "oops" : ""}`}>
          <div className="gate-owl" aria-hidden="true">🦉</div>
          <p className="gate-brand">EduRights</p>

          <div className="seg">
            <Link to="/login" className={!isSignup ? "on" : ""}>Log In</Link>
            <Link to="/signup" className={isSignup ? "on" : ""}>Sign Up</Link>
          </div>

          <h1>{isSignup ? "Join the mission!" : "Welcome back!"}</h1>
          <p className="sub">{isSignup ? "Create your account and start your first story." : "Log in to continue your mission."}</p>

          <form onSubmit={submit}>
            {err && <div className="error" role="alert">{err}</div>}

            {isSignup && (
              <>
                <label className="lbl">I am signing up as</label>
                <div className="role-pick" role="radiogroup" aria-label="Account type">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={f.requestedRole === "player"}
                    className={f.requestedRole === "player" ? "on" : ""}
                    onClick={() => pickRole("player")}
                  >
                    🎮 Player
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={f.requestedRole === "admin"}
                    className={f.requestedRole === "admin" ? "on" : ""}
                    onClick={() => pickRole("admin")}
                  >
                    🛡️ Admin
                  </button>
                </div>
                {f.requestedRole === "admin" && (
                  <p className="role-note">
                    Admin access needs approval. You'll start as a Player until an existing admin approves your request.
                  </p>
                )}

                <label className="lbl">Your name</label>
                <input className="field" value={f.name} onChange={set("name")} maxLength={20} autoComplete="name" />
              </>
            )}

            <label className="lbl">Email</label>
            <input className="field" type="email" required value={f.email} onChange={set("email")} autoComplete="email" />

            <label className="lbl">Password</label>
            <div className="pw">
              <input
                className="field"
                type={show ? "text" : "password"}
                required
                value={f.password}
                onChange={set("password")}
                autoComplete={isSignup ? "new-password" : "current-password"}
              />
              <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>
                {show ? "🙈" : "👁️"}
              </button>
            </div>

            <button className="btn block" disabled={busy}>
              {busy ? "Please wait…" : isSignup ? "Create my account 🚀" : "Let's go! 🚀"}
            </button>
          </form>
        </div>

        <div className="perks">
          <span>📖 Story scenarios</span>
          <span>⭐ Earn points</span>
          <span>🏅 Collect badges</span>
        </div>
        <p className="gate-foot">Your progress is saved on this device.</p>
      </div>
    </div>
  );
}