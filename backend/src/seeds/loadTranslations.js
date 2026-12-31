const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { SUPPORTED_LANGUAGES } = require("../config/languages");

const DIR = path.join(__dirname, "data", "translations");

// Loads every seeds/data/translations/<code>.mjs. Each file exports:
//   lang      the language code, e.g. "hi"
//   modules   { <topicKey>: { title, description, stories: { <slug>: { title, sceneTitle, narrative, questions: [...] } } } }
//   articles  { "<English article title>": { title, body } }
// Returns [] when the folder has no files, so seeding still works without translations.
const loadTranslations = async () => {
  if (!fs.existsSync(DIR)) return [];
  const result = [];
  for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith(".mjs")).sort()) {
    const mod = await import(pathToFileURL(path.join(DIR, file)).href);
    if (!SUPPORTED_LANGUAGES.includes(mod.lang) || mod.lang === "en") {
      throw new Error(`${file}: export const lang must be a supported non-English code (${SUPPORTED_LANGUAGES.join(", ")})`);
    }
    result.push({ lang: mod.lang, modules: mod.modules || {}, articles: mod.articles || {} });
  }
  return result;
};

module.exports = { loadTranslations };