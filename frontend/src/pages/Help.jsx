import { Link } from "react-router-dom";
import { HELP_LINES, TRUSTED_TIPS, FAQ } from "../data/help";
import * as HI from "../data/help.hi";
import { useLanguage } from "../context/LanguageContext";

export default function Help() {
  const { t, lang } = useLanguage();
  // helplines, tips and quick answers are written out per language (data/help.js and data/help.hi.js)
  const content = lang === "hi" ? HI : { HELP_LINES, TRUSTED_TIPS, FAQ };

  return (
    <div className="screen">
      <h1 className="title">{t("help.title")}</h1>
      <p className="lead">{t("help.lead")}</p>

      <div className="help-grid">
        <div className="panel help-card">
          <h2>{t("help.stuckTitle")}</h2>
          <p>{t("help.stuckText")}</p>
          <Link to="/feedback" className="btn">{t("help.tellUs")}</Link>
        </div>
        <div className="panel help-card warm">
          <h2>{t("help.worriedTitle")}</h2>
          <p>{t("help.worriedText")}</p>
          <ul>{content.TRUSTED_TIPS.map((tip) => <li key={tip}>{tip}</li>)}</ul>
        </div>
      </div>

      <h2 className="sec">{t("help.talk")}</h2>
      <div className="grid">
        {content.HELP_LINES.map((h) => (
          <a key={h.id} className="card" href={`tel:${h.number}`}>
            <div className="thumb">📞</div>
            <div className="txt"><h3>{h.name} · {h.number}</h3><p>{h.desc}</p></div>
          </a>
        ))}
      </div>
      <p className="note">{t("help.callNote")}</p>

      <h2 className="sec">{t("help.quick")}</h2>
      <div className="faq">
        {content.FAQ.map((f) => (
          <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
        ))}
      </div>
    </div>
  );
}