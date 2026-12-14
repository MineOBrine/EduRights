import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

const USERS = "edurights-users";
const SESSION = "edurights-session";
const BACKEND_USER = "edurights-backend-user";
// DEMO ONLY: this admin is created on first run. Change the password after logging in,
// and move accounts and roles to your backend before going live.
const DEFAULT_ADMIN = { name: "Admin", email: "admin@edurights.local", password: "Admin@123" };

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? String(Date.now() + Math.random());

const stripPassword = ({ password, ...safe }) => safe; // never hand passwords to the UI

// The backend's default avatar is the word "owl". Show the emoji instead, and
// remember the avatar the player picked (the server can't store it yet).
const AVATAR_KEY = (id) => `edurights-avatar:${id}`;
const hasEmoji = (s) => typeof s === "string" && /\p{Extended_Pictographic}/u.test(s);
const withAvatar = (u) => {
  const id = u.id ?? u._id;
  const picked = id ? localStorage.getItem(AVATAR_KEY(id)) : null;
  return { ...u, avatar: picked || (hasEmoji(u.avatar) ? u.avatar : "🦉") };
};

function loadUsers() {
  const users = read(USERS, []).map((u) => ({ role: "user", ...u }));
  if (!users.some((u) => u.role === "admin")) {
    users.push({ id: newId(), ...DEFAULT_ADMIN, role: "admin", avatar: "🛡️", createdAt: Date.now() });
    localStorage.setItem(USERS, JSON.stringify(users));
  }
  return users;
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(loadUsers);
  const [session, setSession] = useState(() => read(SESSION, null)?.id ?? null);
  // A user returned by the real backend (with a JWT), kept apart from the demo accounts.
  const [backendUser, setBackendUser] = useState(() => {
    const u = read(BACKEND_USER, null);
    return u ? withAvatar(u) : null;
  });

  const current = users.find((u) => u.id === session);
  const user = useMemo(
    () => (current ? stripPassword(current) : backendUser),
    [current, backendUser]
  );
  const publicUsers = useMemo(() => users.map(stripPassword), [users]);

  const save = (next) => {
    localStorage.setItem(USERS, JSON.stringify(next));
    setUsers(next);
  };

  const startSession = (id) => {
    localStorage.setItem(SESSION, JSON.stringify({ id }));
    localStorage.removeItem(BACKEND_USER);
    localStorage.removeItem("token");
    setBackendUser(null);
    setSession(id);
  };

  // Demo login: login({ email, password }).
  // Backend login: login(userFromApi, token) after a successful API call.
  const login = (credentials, token) => {
    if (token) {
      const fixed = withAvatar(credentials);
      localStorage.setItem("token", token);
      localStorage.setItem(BACKEND_USER, JSON.stringify(fixed));
      localStorage.removeItem(SESSION);
      setSession(null);
      setBackendUser(fixed);
      return;
    }
    const email = credentials.email.trim().toLowerCase();
    const account = users.find((u) => u.email === email && u.password === credentials.password);
    if (!account) throw new Error("Wrong email or password.");
    startSession(account.id);
  };

  const signup = ({ name, email, password, requestedRole }) => {
    const mail = email.trim().toLowerCase();
    if (name.trim().length < 2) throw new Error("Please enter a valid name.");
    if (password.length < 6) throw new Error("Password must be at least 6 characters.");
    if (users.some((u) => u.email === mail)) throw new Error("An account with this email already exists.");
    const wantsAdmin = requestedRole === "admin";
    // role is ALWAYS "user" at public sign-up; an admin must approve the request
    const account = {
      id: newId(), name: name.trim(), email: mail, password, avatar: "🦉",
      role: "user", adminRequest: wantsAdmin ? "pending" : null, createdAt: Date.now(),
    };
    save([...users, account]);
    startSession(account.id);
    return { adminRequestPending: wantsAdmin };
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem(SESSION);
    localStorage.removeItem(BACKEND_USER);
    setSession(null);
    setBackendUser(null);
  };

  // On app start: refresh the backend user so level and points are never stale.
  // A 401 means the token is invalid or expired, so log the user out.
  useEffect(() => {
    const saved = read(BACKEND_USER, null);
    if (!localStorage.getItem("token") || !saved) return;
    let cancelled = false;
    api.get("/users/me")
      .then(({ data }) => {
        if (cancelled) return;
        const next = withAvatar({ role: "player", ...saved, ...data.user });
        localStorage.setItem(BACKEND_USER, JSON.stringify(next));
        setBackendUser(next);
      })
      .catch((ex) => {
        if (!cancelled && ex.response?.status === 401) logout();
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // players can change their own name/avatar only, never their role or admin request
  const updateProfile = (patch) => {
    const { role, adminRequest, ...safe } = patch;
    if (backendUser) {
      const id = backendUser.id ?? backendUser._id;
      if (safe.avatar && id) localStorage.setItem(AVATAR_KEY(id), safe.avatar);
      const updated = { ...backendUser, ...safe };
      localStorage.setItem(BACKEND_USER, JSON.stringify(updated));
      setBackendUser(updated);
      return;
    }
    save(users.map((u) => (u.id === session ? { ...u, ...safe } : u)));
  };

  // ---------- admin actions (the single place to swap for backend calls later) ----------
  const requireAdmin = () => { if (user?.role !== "admin") throw new Error("Admins only."); };
  const adminCount = () => users.filter((u) => u.role === "admin").length;

  const checkBasics = ({ name, email }, id) => {
    const mail = email.trim().toLowerCase();
    if (name.trim().length < 2) throw new Error("Please enter a name.");
    if (!mail) throw new Error("Please enter an email.");
    if (users.some((u) => u.id !== id && u.email === mail)) throw new Error("Another account already uses this email.");
    return mail;
  };

  const adminAddUser = (f) => {
    requireAdmin();
    const mail = checkBasics(f);
    if (!f.password || f.password.length < 6) throw new Error("Password must be at least 6 characters.");
    save([...users, { id: newId(), name: f.name.trim(), email: mail, password: f.password, avatar: "🦉", role: f.role, createdAt: Date.now() }]);
  };

  const adminUpdateUser = (id, f) => {
    requireAdmin();
    const mail = checkBasics(f, id);
    if (f.password && f.password.length < 6) throw new Error("Password must be at least 6 characters.");
    const target = users.find((u) => u.id === id);
    if (target.role === "admin" && f.role !== "admin" && adminCount() === 1) throw new Error("There must be at least one admin.");
    save(users.map((u) => (u.id === id
      ? { ...u, name: f.name.trim(), email: mail, role: f.role, ...(f.password ? { password: f.password } : {}) }
      : u)));
  };

  const adminDeleteUser = (id) => {
    requireAdmin();
    if (id === session) throw new Error("You can't delete your own account.");
    const target = users.find((u) => u.id === id);
    if (target?.role === "admin" && adminCount() === 1) throw new Error("You can't delete the last admin.");
    localStorage.removeItem(`edurights-save:${id}`); // also removes their game progress
    save(users.filter((u) => u.id !== id));
  };

  // approve or reject a pending "I want to be an admin" request
  const adminReviewRequest = (id, approve) => {
    requireAdmin();
    const target = users.find((u) => u.id === id);
    if (!target || target.adminRequest !== "pending") throw new Error("No pending request for this user.");
    save(users.map((u) => (u.id === id
      ? { ...u, role: approve ? "admin" : u.role, adminRequest: approve ? "approved" : "rejected" }
      : u)));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        users: publicUsers,
        signup,
        login,
        logout,
        updateProfile,
        adminAddUser,
        adminUpdateUser,
        adminDeleteUser,
        adminReviewRequest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);