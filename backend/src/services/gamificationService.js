const BADGE_RULES = require("../config/badgeRules");

// Points needed per level (Aditya's existing value).
const POINTS_PER_LEVEL = 100;
const levelForPoints = (points) => Math.floor(points / POINTS_PER_LEVEL) + 1;

// All "what day is it" logic uses India time (IST, UTC+5:30).
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const dayKey = (d) =>
  new Date(new Date(d).getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
const keyToDate = (key) => new Date(`${key}T00:00:00+05:30`);
const shiftKey = (key, days) => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// Records that the user learned today and updates the streak.
// Mutates the user, does NOT save. Call once per completed story.
const recordActivity = (user, now = new Date()) => {
  const today = dayKey(now);
  const yesterday = shiftKey(today, -1);
  const days = new Set((user.learningDays || []).map(dayKey));

  if (!days.has(today)) {
    user.learningDays.push(keyToDate(today));
    user.currentStreak = days.has(yesterday) ? (user.currentStreak || 0) + 1 : 1;
  } else if (!user.currentStreak) {
    user.currentStreak = 1;
  }
  user.bestStreak = Math.max(user.bestStreak || 0, user.currentStreak);
};

// Pushes newly earned badge ids onto user.badges (never twice).
// context.modules = [{ _id, stories: [{ slug }] }]
const evaluateBadges = (user, context = {}) => {
  const newlyAwarded = [];
  for (const rule of BADGE_RULES) {
    if (user.badges.includes(rule.id)) continue;
    if (rule.progress(user, context) >= rule.target) {
      user.badges.push(rule.id);
      newlyAwarded.push(rule.id);
    }
  }
  return newlyAwarded;
};

// Keeps level + badges in sync with points/completions. Caller saves once.
const applyProgress = (user, context = {}) => {
  user.level = levelForPoints(user.points);
  const newBadges = evaluateBadges(user, context);
  return { level: user.level, newBadges };
};

module.exports = {
  POINTS_PER_LEVEL,
  levelForPoints,
  dayKey,
  shiftKey,
  recordActivity,
  evaluateBadges,
  applyProgress,
};