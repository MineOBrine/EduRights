import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { useAuth } from "./AuthContext";
import { DEFAULT_LANG, LANGUAGES } from "../i18n/strings";
import { translate, translateServer } from "../i18n/translate";
import { setActiveLang } from "../i18n/activeLang";

const LanguageContext = createContext(null);

// The language this person picked on this device
const CHOICE_KEY = "edurights-lang";
const isSupported = (code) => LANGUAGES.some((l) => l.code === code);
const readChoice = () => {
  try {
    const v = localStorage.getItem(CHOICE_KEY);
    return isSupported(v) ? v : null;
  } catch { return null; }
};

export function LanguageProvider({ children }) {
  const { user } = useAuth();
  const [lang, setLangState] = useState(() => {
    const initial = readChoice() || DEFAULT_LANG;
    setActiveLang(initial);
    return initial;
  });

  // A device with no saved choice adopts the language saved on the account at login
  useEffect(() => {
    if (readChoice()) return;
    if (isSupported(user?.language) && user.language !== lang) {
      setActiveLang(user.language);
      setLangState(user.language);
    }
  }, [user?.language]); // eslint-disable-line react-hooks/exhaustive-deps

  // Screen readers and the browser use this to read the page correctly
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = useCallback((code) => {
    if (!isSupported(code)) return;
    try { localStorage.setItem(CHOICE_KEY, code); } catch { /* private mode: the choice just isn't remembered */ }
    setActiveLang(code);   // before the state change, so the refetches it triggers use the new language
    setLangState(code);
    // Remember it on the account too (best effort: the page works without it)
    if (localStorage.getItem("token")) api.patch("/users/me", { language: code }).catch(() => {});
  }, []);

  const value = useMemo(() => ({
    lang,
    setLang,
    languages: LANGUAGES,
    // for dates, e.g. weekday names (undefined = the browser's own language)
    locale: lang === "hi" ? "hi-IN" : undefined,
    t: (key, vars) => translate(lang, key, vars),
    ts: (message) => translateServer(lang, message),
  }), [lang, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);