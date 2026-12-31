// The language the API client adds to requests (?lang=hi). A plain variable, set
// synchronously when the language changes, so requests made right after a switch
// already use the new language.
let active = "en";
export const getActiveLang = () => active;
export const setActiveLang = (code) => { active = code; };