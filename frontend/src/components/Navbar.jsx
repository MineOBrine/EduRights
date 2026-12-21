import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useGame } from "../context/GameContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { points, level, avatar } = useGame();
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
        <NavLink to="/" end>Home</NavLink>
        <Link to="/scenarios" className={/^\/(scenarios|module|story|play)/.test(pathname) ? "active" : ""}>Scenarios</Link>
        <NavLink to="/progress">My Progress</NavLink>
        <NavLink to="/profile">Profile</NavLink>
        <NavLink to="/knowledge">Knowledge Hub</NavLink>
        <NavLink to="/help">Help</NavLink>
        <NavLink to="/feedback">Feedback</NavLink>
      </nav>
      <div className="nav-right">
        <span className="chip">⭐ {points}</span>
        <span className="chip lv">Lv {level}</span>
        <Link to="/profile" className="nav-avatar">{avatar}</Link>
        <button className="nav-out" onClick={handleLogout}>Log out</button>
      </div>
    </header>
  );
}