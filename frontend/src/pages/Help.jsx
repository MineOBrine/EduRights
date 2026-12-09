import { Link } from "react-router-dom";
import { HELP_LINES, TRUSTED_TIPS, FAQ } from "../data/help";

export default function Help() {
  return (
    <div className="screen">
      <h1 className="title">Need Help? 💬</h1>
      <p className="lead">Everyone needs help sometimes, and asking is a brave and smart thing to do. Pick what fits you best.</p>

      <div className="help-grid">
        <div className="panel help-card">
          <h2>🎮 Stuck in the game?</h2>
          <p>Look at the quick answers below, or tell us what is confusing and we will make it better.</p>
          <Link to="/feedback" className="btn">Tell us →</Link>
        </div>
        <div className="panel help-card warm">
          <h2>💛 Feeling worried or unsafe?</h2>
          <p>You are not alone, and it is never your fault. Tell a grown-up you trust, like:</p>
          <ul>{TRUSTED_TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </div>

      <h2 className="sec">📞 Talk to someone</h2>
      <div className="grid">
        {HELP_LINES.map((h) => (
          <a key={h.id} className="card" href={`tel:${h.number}`}>
            <div className="thumb">📞</div>
            <div className="txt"><h3>{h.name} · {h.number}</h3><p>{h.desc}</p></div>
          </a>
        ))}
      </div>
      <p className="note">Calls work from a phone. A grown-up can help you call.</p>

      <h2 className="sec">🤔 Quick answers</h2>
      <div className="faq">
        {FAQ.map((f) => (
          <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
        ))}
      </div>
    </div>
  );
}