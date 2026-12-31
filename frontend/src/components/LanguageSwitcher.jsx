import { useLanguage } from "../context/LanguageContext";

// Two (or more) buttons, one per language. The chosen one is highlighted.
export default function LanguageSwitcher() {
  const { lang, setLang, languages, t } = useLanguage();
  return (
    <div className="lang-switch" role="group" aria-label={t("common.language")}>
      {languages.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          className={lang === l.code ? "on" : ""}
          aria-pressed={lang === l.code}
          onClick={() => setLang(l.code)}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}