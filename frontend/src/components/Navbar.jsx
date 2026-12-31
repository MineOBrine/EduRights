import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useGame } from "../context/GameContext";
import { useLanguage } from "../context/LanguageContext";
import LanguageSwitcher from "./LanguageSwitcher";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { points, level, avatar } = useGame();
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const nav = useNavigate();

  const isAdmin = user?.role === "admin";
  const handleLogout = () => { logout(); nav("/login"); };

  // ---------- Admin navbar: admin-only options ----------
  if (isAdmin) {
    return (
      <header className="nav admin-nav">
        <Link to="/admin" className="logo">🛡️ EduRights Admin</Link>
        <nav className="links">
          <NavLink to="/admin" end>Admin Dashboard</NavLink>
          <NavLink to="/admin/users">User Management</NavLink>
          <NavLink to="/admin/reports">Reports</NavLink>
        </nav>
        <div className="nav-right">
          <span className="chip lv">Admin</span>
          <span className="nav-avatar">{user.avatar || "🛡️"}</span>
          <button className="nav-out" onClick={handleLogout}>Log out</button>
        </div>
      </header>
    );
  }

  // ---------- Player navbar ----------
  return (
    <header className="nav">
      <Link to="/" className="logo">🦉 EduRights</Link>
      <nav className="links">
        <NavLink to="/" end>{t("nav.home")}</NavLink>
        <Link to="/scenarios" className={/^\/(scenarios|module|story|play)/.test(pathname) ? "active" : ""}>{t("nav.scenarios")}</Link>
        <NavLink to="/progress">{t("nav.progress")}</NavLink>
        <NavLink to="/profile">{t("nav.profile")}</NavLink>
        <NavLink to="/knowledge">{t("nav.knowledge")}</NavLink>
        <NavLink to="/help">{t("nav.help")}</NavLink>
        <NavLink to="/feedback">{t("nav.feedback")}</NavLink>
      </nav>
      <div className="nav-right">
        <LanguageSwitcher />
        <span className="chip">⭐ {points}</span>
        <span className="chip lv">Lv {level}</span>
        <Link to="/profile" className="nav-avatar">{avatar}</Link>
        <button className="nav-out" onClick={handleLogout}>{t("nav.logout")}</button>
      </div>
    </header>
  );
}