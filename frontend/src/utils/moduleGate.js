// Decides whether a module is open for the player.
// A module opens only when the previous module is fully played with a high enough
// average score, AND the player's level is high enough (the server checks the level too).

export const MIN_SCORE = 60; // % average best score needed in a module to open the next one
export const MIN_SCORE_BY_MODULE = {}; // optional override by module id, e.g. { education: 50 }

const requiredFor = (m) => MIN_SCORE_BY_MODULE[m.id] ?? MIN_SCORE;

// Average best score (%) across a module's stories. Stories not played count as 0.
export function moduleScore(m, progress) {
  if (!m.stories.length) return 0;
  const sum = m.stories.reduce((n, s) => n + (progress[s.id] ?? 0), 0);
  return Math.round(sum / m.stories.length);
}

// reason: "finish" (previous module not fully played), "score" (average too low),
// "level" (level too low), or null when the module is open.
export function gateFor(modules, m, progress, level) {
  const idx = modules.findIndex((x) => x.id === m.id);
  const prev = idx > 0 ? modules[idx - 1] : null;

  if (prev) {
    const total = prev.stories.length;
    const done = prev.stories.filter((s) => progress[s.id] !== undefined).length;
    if (done < total) {
      return { locked: true, reason: "finish", prev, done, total };
    }
    const score = moduleScore(prev, progress);
    const required = requiredFor(prev);
    if (score < required) {
      return { locked: true, reason: "score", prev, score, required, needed: required - score };
    }
  }

  if (level < m.unlockLevel) {
    return { locked: true, reason: "level", prev };
  }
  return { locked: false, reason: null, prev };
}

export const isLocked = (modules, m, progress, level) => gateFor(modules, m, progress, level).locked;

// Short explanation of why a module is locked, for card subtitles
// t is optional: pass the translate function to get the text in the chosen language
export function lockHint(gate, m, t) {
  if (t) {
    if (gate.reason === "finish") return t("gate.finishFirst", { module: gate.prev.title });
    if (gate.reason === "score") return t("gate.scoreHint", { required: gate.required, module: gate.prev.title, score: gate.score });
    return t("gate.unlocksAt", { level: m.unlockLevel });
  }
  if (gate.reason === "finish") return `Finish ${gate.prev.title} first`;
  if (gate.reason === "score") return `Score ${gate.required}% in ${gate.prev.title} (you have ${gate.score}%)`;
  return `Unlocks at Level ${m.unlockLevel}`;
}