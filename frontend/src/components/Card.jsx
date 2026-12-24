export default function Card({ emoji, title, sub, tone = "lav", locked, highlight, onClick, onLockedClick }) {
  const clickable = !locked || onLockedClick;
  const Tag = clickable ? "button" : "div";
  return (
    <Tag className={`card ${locked ? "locked" : ""} ${highlight ? "highlight" : ""}`} onClick={locked ? onLockedClick : onClick}>
      <div className={`thumb ${locked ? "grey" : tone}`}>{emoji}</div>
      <div className="txt"><h3>{title}</h3><p className={highlight ? "purple" : ""}>{sub}</p></div>
      {!locked && <span className="arrow">→</span>}
    </Tag>
  );
}