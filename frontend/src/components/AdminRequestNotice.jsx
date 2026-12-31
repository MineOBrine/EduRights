import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

const COPY = {
  pending: { icon: "⏳", title: "req.pendingTitle", text: "req.pendingText" },
  rejected: { icon: "💬", title: "req.rejectedTitle", text: "req.rejectedText" },
};

export default function AdminRequestNotice() {
  const { user } = useAuth();
  const { t } = useLanguage();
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
      <div><b>{t(info.title)}</b><p>{t(info.text)}</p></div>
      <button onClick={close} aria-label={t("common.dismiss")}>✕</button>
    </div>
  );
}