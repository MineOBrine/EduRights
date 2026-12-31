// Languages the API can serve. English is the base language stored in the
// main fields; every other language is stored as a translation next to it.
// To add a language: add its code here, add src/seeds/data/translations/<code>.mjs,
// and add it to the frontend's language list.
const SUPPORTED_LANGUAGES = ["en", "hi"];
const DEFAULT_LANGUAGE = "en";

module.exports = { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE };