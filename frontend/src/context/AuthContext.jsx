
import { createContext, useContext, useMemo, useState } from "react";

const AuthContext = createContext(null);

const USERS = "edurights-users";
const SESSION = "edurights-session";
const DEFAULT_ADMIN = {
  name: "Admin",
  email: "admin@edurights.local",
  password: "Admin@123",
};

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? String(Date.now() + Math.random());

const stripPassword = ({ password, ...safe }) => safe;

function loadUsers() {
  const users = read(USERS, []).map((u) => ({
    role: "user",
    ...u,
  }));

  if (!users.some((u) => u.role === "admin")) {
    users.push({
      id: newId(),
      ...DEFAULT_ADMIN,
      role: "admin",
      avatar: "🛡️",
      createdAt: Date.now(),
    });

    localStorage.setItem(USERS, JSON.stringify(users));
  }

  return users;
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(loadUsers);

  const [session, setSession] = useState(() =>
    read(SESSION, null)?.id ?? null
  );

  const [backendUser, setBackendUser] = useState(() =>
    read("edurights-backend-user", null)
  );

  const current = users.find((u) => u.id === session);

  const user = useMemo(
    () => (current ? stripPassword(current) : backendUser),
    [current, backendUser]
  );

  const publicUsers = useMemo(
    () => users.map(stripPassword),
    [users]
  );

  const save = (next) => {
    localStorage.setItem(USERS, JSON.stringify(next));
    setUsers(next);
  };

  const startSession = (id) => {
    localStorage.setItem(SESSION, JSON.stringify({ id }));
    localStorage.removeItem("edurights-backend-user");
    localStorage.removeItem("token");
    setBackendUser(null);
    setSession(id);
  };

  // Supports both demo login and future backend login.
  const login = (credentials, token) => {
    if (token) {
      localStorage.setItem("token", token);
      localStorage.setItem(
        "edurights-backend-user",
        JSON.stringify(credentials)
      );
      localStorage.removeItem(SESSION);
      setSession(null);
      setBackendUser(credentials);
      return;
    }

    const email = credentials.email.trim().toLowerCase();

    const account = users.find(
      (u) => u.email === email && u.password === credentials.password
    );

    if (!account) {
      throw new Error("Wrong email or password.");
    }

    startSession(account.id);
  };

  const signup = ({ name, email, password, requestedRole }) => {
    const mail = email.trim().toLowerCase();

    if (name.trim().length < 2) {
      throw new Error("Please enter a valid name.");
    }

    if (password.length < 6) {
      throw new Error("Password must be at least 6 characters.");
    }

    if (users.some((u) => u.email === mail)) {
      throw new Error("An account with this email already exists.");
    }

    const wantsAdmin = requestedRole === "admin";

    const account = {
      id: newId(),
      name: name.trim(),
      email: mail,
      password,
      avatar: "🦉",
      role: "user",
      adminRequest: wantsAdmin ? "pending" : null,
      createdAt: Date.now(),
    };

    save([...users, account]);
    startSession(account.id);

    return { adminRequestPending: wantsAdmin };
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem(SESSION);
    localStorage.removeItem("edurights-backend-user");

    setSession(null);
    setBackendUser(null);
  };

  // Players can change their name and avatar, not their role.
  const updateProfile = (patch) => {
    if (backendUser) {
      const { role, adminRequest, ...safe } = patch;
      const updated = { ...backendUser, ...safe };

      localStorage.setItem(
        "edurights-backend-user",
        JSON.stringify(updated)
      );

      setBackendUser(updated);
      return;
    }

    const { role, adminRequest, ...safe } = patch;

    save(
      users.map((u) =>
        u.id === session ? { ...u, ...safe } : u
      )
    );
  };

  const requireAdmin = () => {
    if (user?.role !== "admin") {
      throw new Error("Admins only.");
    }
  };

  // Admin can approve or reject admin access requests.
  const adminReviewRequest = (id, approve) => {
    requireAdmin();

    const target = users.find((u) => u.id === id);

    if (!target || target.adminRequest !== "pending") {
      throw new Error("No pending request for this user.");
    }

    save(
      users.map((u) =>
        u.id === id
          ? {
              ...u,
              role: approve ? "admin" : u.role,
              adminRequest: approve ? "approved" : "rejected",
            }
          : u
      )
    );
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
        adminReviewRequest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
