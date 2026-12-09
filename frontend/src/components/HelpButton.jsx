import { Link, useLocation } from "react-router-dom";

export default function HelpButton() {
  const { pathname } = useLocation();
  if (pathname === "/help") return null; // no need to show it on the Help page itself
  return (
    <Link to="/help" className="help-fab" aria-label="Need help?">
      <span>💬</span> Need Help?
    </Link>
  );
}