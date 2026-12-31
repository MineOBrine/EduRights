import { useState } from "react";
import { useGame } from "../context/GameContext";
import api from "../api/axios";
import { errorMessage } from "../api/admin";
import { useLanguage } from "../context/LanguageContext";

export default function Feedback() {
  const { name, setName } = useGame();
  const { t } = useLanguage();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      await api.post("/feedback", { rating, comment: text });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="screen white">
      <h1 className="title">{t("fb.title")}</h1>
      <div className="panel">
        <label className="lbl">{t("auth.yourName")}</label>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} />
      </div>
      {sent ? (
        <div className="panel center"><h2>{t("fb.thanks")}</h2><p className="intro">{t("fb.helps")}</p></div>
      ) : (
        <form className="panel" onSubmit={submit}>
          <label className="lbl">{t("fb.how")}</label>
          <div className="stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} className={n <= rating ? "on" : ""} onClick={() => setRating(n)} aria-label={n === 1 ? t("fb.star1") : t("fb.starN", { n })} aria-pressed={n <= rating}>★</button>
            ))}
          </div>
          <textarea className="field" rows={4} maxLength={1000} placeholder={t("fb.placeholder")} value={text} onChange={(e) => setText(e.target.value)} />
          {error && <p className="intro">{error}</p>}
          <button className="btn" disabled={!rating || sending}>{sending ? t("fb.sending") : t("fb.send")}</button>
        </form>
      )}
      
    </div>
  );
}