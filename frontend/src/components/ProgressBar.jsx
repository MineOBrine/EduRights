export default function ProgressBar({ value }) {
  return <div className="bar"><i style={{ width: `${Math.min(100, value)}%` }} /></div>;
}