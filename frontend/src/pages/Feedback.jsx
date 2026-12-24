import { useState } from "react";
import { useGame } from "../context/GameContext";

export default function Feedback() {
  const { name, setName, reset } = useGame();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    // stored locally for now; later you can POST it with api/axios.js
    const old = JSON.parse(localStorage.getItem("edurights-feedback") || "[]");
    localStorage.setItem("edurights-feedback", JSON.stringify([...old, { rating, text, at: Date.now() }]));
    setSent(true);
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
              <button type="button" key={n} className={n <= rating ? "on" : ""} onClick={() => setRating(n)}>★</button>
            ))}
          </div>
          <textarea className="field" rows={4} placeholder="Tell us what you loved or what could be better…" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn" disabled={!rating}>Send Feedback</button>
        </form>
      )}
      <button className="link-danger" onClick={() => window.confirm("Reset all progress?") && reset()}>Reset my progress</button>
    </div>
  );
}