import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function HelpButton() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  if (pathname === "/help") return null; // no need to show it on the Help page itself
  return (
    <Link to="/help" className="help-fab" aria-label={t("home.needHelp")}>
      <span>💬</span> {t("fab.help")}
    </Link>
  );
}