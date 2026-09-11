const BADGE_RULES = require("../config/badgeRules");

// Points needed per level. Moved here from quizController.js so it's
// defined in exactly one place — import this rather than redefining it.
// This threshold (100 pts/level) is Aditya's existing value, preserved
// as-is per the "don't invent a different threshold" instruction.
const POINTS_PER_LEVEL = 100;

const levelForPoints = (points) => Math.floor(points / POINTS_PER_LEVEL) + 1;

// Checks BADGE_RULES against the user's current state and pushes any
// newly-earned badge ids onto user.badges (in place, no duplicates).
// Does NOT save the user — caller saves once, after all mutations.
const evaluateBadges = (user) => {
  const newlyAwarded = [];

  for (const rule of BADGE_RULES) {
    if (user.badges.includes(rule.id)) continue;
    if (rule.condition(user)) {
      user.badges.push(rule.id);
      newlyAwarded.push(rule.id);
    }
  }

  return newlyAwarded;
};

// Single entry point for keeping level + badges in sync with
// user.points / user.completedModules after either changes. Call this,
// then save the user once. Used by quizController's submitQuiz and by
// userController's progress endpoint.
const applyProgress = (user) => {
  user.level = levelForPoints(user.points);
  const newBadges = evaluateBadges(user);
  return { level: user.level, newBadges };
};

module.exports = {
  POINTS_PER_LEVEL,
  levelForPoints,
  evaluateBadges,
  applyProgress,
};