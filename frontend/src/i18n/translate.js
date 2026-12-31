import { DEFAULT_LANG, STRINGS, SERVER_MESSAGES, SERVER_PATTERNS } from "./strings.js";

// Looks a key up in the chosen language, falling back to English, then to the key itself.
// Fills {name} placeholders from vars.
export const translate = (lang, key, vars) => {
  const raw = (STRINGS[lang] && STRINGS[lang][key]) ?? STRINGS[DEFAULT_LANG][key] ?? key;
  return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`)) : raw;
};

// Translates a few messages that come from the server (always English). Unknown messages stay as they are.
export const translateServer = (lang, message) => {
  if (!message || lang === DEFAULT_LANG) return message;
  const exact = SERVER_MESSAGES[lang] && SERVER_MESSAGES[lang][message];
  if (exact) return exact;
  for (const { re, text } of SERVER_PATTERNS[lang] || []) {
    const m = String(message).match(re);
    if (m) return text.replace(/\{(\d+)\}/g, (_, i) => m[Number(i) + 1]);
  }
  return message;
};