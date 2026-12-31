const { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE } = require("../config/languages");

// Reads ?lang=hi from the request. Returns the language code only when it is a
// supported non-default language; otherwise null (meaning: serve English).
const getLang = (req) => {
  const raw = req && req.query ? req.query.lang : undefined;
  if (typeof raw !== "string") return null;
  const code = raw.trim().toLowerCase();
  return code && code !== DEFAULT_LANGUAGE && SUPPORTED_LANGUAGES.includes(code) ? code : null;
};

module.exports = { getLang };