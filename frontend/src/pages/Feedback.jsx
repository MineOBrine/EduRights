import { useState } from "react";
import { useGame } from "../context/GameContext";
import api from "../api/axios";
import { errorMessage } from "../api/admin";

export default function Feedback() {
  const { name, setName, reset } = useGame();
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
      <h1 className="title">Feedback</h1>
      <div className="panel">
        <label className="lbl">Your name</label>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} />
      </div>
      {sent ? (
        <div className="panel center"><h2>Thank you! 💜</h2><p className="intro">Your feedback helps us improve.</p></div>
      ) : (
        <form className="panel" onSubmit={submit}>
          <label className="lbl">How was your mission?</label>
          <div className="stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} className={n <= rating ? "on" : ""} onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={n <= rating}>★</button>
            ))}
          </div>
          <textarea className="field" rows={4} maxLength={1000} placeholder="Tell us what you loved or what could be better…" value={text} onChange={(e) => setText(e.target.value)} />
          {error && <p className="intro">{error}</p>}
          <button className="btn" disabled={!rating || sending}>{sending ? "Sending…" : "Send Feedback"}</button>
        </form>
      )}
      <button className="link-danger" onClick={() => window.confirm("Reset all progress?") && reset()}>Reset my progress</button>
    </div>
  );
}