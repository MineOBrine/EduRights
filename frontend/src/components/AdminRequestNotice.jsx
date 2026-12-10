import { useState } from "react";
import { useAuth } from "../context/AuthContext";

const COPY = {
  pending: { icon: "⏳", title: "Your admin request is waiting for approval", text: "An admin will review it soon. Until then, keep playing as a player." },
  rejected: { icon: "💬", title: "Your admin request wasn't approved", text: "You can keep learning and playing as a player. Ask an admin if you have questions." },
};

export default function AdminRequestNotice() {
  const { user } = useAuth();
  const [, bump] = useState(0);

  const info = user && user.role !== "admin" ? COPY[user.adminRequest] : null;
  if (!info) return null;

  // dismissal is remembered per user and per status (pending vs rejected)
  const key = `edurights-notice:${user.id}:${user.adminRequest}`;
  const store = user.adminRequest === "rejected" ? localStorage : sessionStorage;
  if (store.getItem(key) === "1") return null;

  const close = () => { store.setItem(key, "1"); bump((n) => n + 1); };

  return (
    <div className="req-note" role="status">
      <span className="ic">{info.icon}</span>
      <div><b>{info.title}</b><p>{info.text}</p></div>
      <button onClick={close} aria-label="Dismiss">✕</button>
    </div>
  );
}