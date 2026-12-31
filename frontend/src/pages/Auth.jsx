import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import { useLanguage } from "../context/LanguageContext";
import LanguageSwitcher from "../components/LanguageSwitcher";

const FLOATERS = ["⭐", "📖", "🏅", "🛡️", "⚖️", "🎓"];

// Pull a readable message out of an API error
const apiMessage = (ex, t, ts) =>
  ts(ex.response?.data?.message) ||
  ex.response?.data?.error ||
  (ex.request ? t("common.cantReach") : ex.message);

export default function Auth({ mode }) {
  const isSignup = mode === "signup";
  const { user, login } = useAuth();
  const { t, ts } = useLanguage();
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
        if (f.name.trim().length < 2) throw new Error(t("auth.errName"));
        if (f.password.length < 6) throw new Error(t("auth.errPassword"));
        let data;
        try {
          ({ data } = await api.post("/auth/register", {
            name: f.name.trim(),
            email: f.email.trim().toLowerCase(),
            password: f.password,
            requestedRole: f.requestedRole === "admin" ? "admin" : "player", // backend ignores this for now
          }));
        } catch (ex) { throw new Error(apiMessage(ex, t, ts)); }
        login(await loadProfile(data.token, data.user), data.token);
      } else {
        const email = f.email.trim().toLowerCase();
        let data;
        try {
          ({ data } = await api.post("/auth/login", { email, password: f.password }));
        } catch (ex) {
          // Not a backend account: try the demo accounts (needed for the demo admin until the admin API exists)
          try { login({ email, password: f.password }); nav("/"); return; }
          catch { throw new Error(apiMessage(ex, t, ts)); }
        }
        login(await loadProfile(data.token, data.user), data.token);
      }
      nav("/");
    } catch (ex) { setErr(ex.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="gate">
      <div className="gate-lang"><LanguageSwitcher /></div>
      {FLOATERS.map((e, i) => (
        <span key={i} className={`floater f${i}`} aria-hidden="true">{e}</span>
      ))}

      <div className="gate-wrap">
        <div className={`gate-card ${err ? "oops" : ""}`}>
          <div className="gate-owl" aria-hidden="true">🦉</div>
          <p className="gate-brand">EduRights</p>

          <div className="seg">
            <Link to="/login" className={!isSignup ? "on" : ""}>{t("auth.login")}</Link>
            <Link to="/signup" className={isSignup ? "on" : ""}>{t("auth.signup")}</Link>
          </div>

          <h1>{isSignup ? t("auth.joinMission") : t("auth.welcomeBack")}</h1>
          <p className="sub">{isSignup ? t("auth.signupSub") : t("auth.loginSub")}</p>

          <form onSubmit={submit}>
            {err && <div className="error" role="alert">{err}</div>}

            {isSignup && (
              <>
                <label className="lbl">{t("auth.signingUpAs")}</label>
                <div className="role-pick" role="radiogroup" aria-label={t("auth.accountType")}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={f.requestedRole === "player"}
                    className={f.requestedRole === "player" ? "on" : ""}
                    onClick={() => pickRole("player")}
                  >
                    {t("auth.player")}
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={f.requestedRole === "admin"}
                    className={f.requestedRole === "admin" ? "on" : ""}
                    onClick={() => pickRole("admin")}
                  >
                    {t("auth.admin")}
                  </button>
                </div>
                {f.requestedRole === "admin" && (
                  <p className="role-note">
                    {t("auth.adminNote")}
                  </p>
                )}

                <label className="lbl">{t("auth.yourName")}</label>
                <input className="field" value={f.name} onChange={set("name")} maxLength={20} autoComplete="name" />
              </>
            )}

            <label className="lbl">{t("auth.email")}</label>
            <input className="field" type="email" required value={f.email} onChange={set("email")} autoComplete="email" />

            <label className="lbl">{t("auth.password")}</label>
            <div className="pw">
              <input
                className="field"
                type={show ? "text" : "password"}
                required
                value={f.password}
                onChange={set("password")}
                autoComplete={isSignup ? "new-password" : "current-password"}
              />
              <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? t("auth.hidePassword") : t("auth.showPassword")}>
                {show ? "🙈" : "👁️"}
              </button>
            </div>

            <button className="btn block" disabled={busy}>
              {busy ? t("auth.wait") : isSignup ? t("auth.create") : t("auth.letsGo")}
            </button>
          </form>
        </div>

        <div className="perks">
          <span>{t("auth.perk1")}</span>
          <span>{t("auth.perk2")}</span>
          <span>{t("auth.perk3")}</span>
        </div>
        <p className="gate-foot">{t("auth.progressSaved")}</p>
      </div>
    </div>
  );
}