// Central badge configuration. Add/edit/remove entries here — nothing
// else needs to change. Each rule's `condition` receives the User
// document (after points/completedModules for this action are already
// applied) and returns true/false.
//
// Keep `id` stable once shipped — it's what gets stored in user.badges,
// so renaming it later will orphan already-awarded badges. Change
// `name`/`description` freely; those are display-only.
//
// These specific badges/thresholds are implementation choices, NOT
// requirements stated in the SRS — the SRS only requires that
// progressive levels, points, and rewards exist (FR-04), not what
// they're named or when they trigger.

const { getModuleStats } = require("../services/progressStats");

const modulesCompleted = (user, ctx = {}) =>
  getModuleStats(user, ctx.modules).filter((s) => s.completed).length;

const BADGE_RULES = [
  {
    id: "first_module",
    name: "First Steps",
    description: "Complete your first story",
    target: 1,
    progress: (user) => user.completedModules.length,
  },
  {
    id: "perfect_score",
    name: "Perfect Score",
    description: "Answer every question right in a story",
    target: 1,
    progress: (user) =>
      user.completedModules.filter(
        (cm) => cm.totalQuestions > 0 && cm.correctCount === cm.totalQuestions
      ).length,
  },
  {
    id: "module_champion",
    name: "Module Champion",
    description: "Finish every story in one topic",
    target: 1,
    progress: modulesCompleted,
  },
  {
    id: "rights_defender",
    name: "Rights Defender",
    description: "Finish 5 topics",
    target: 5,
    progress: modulesCompleted,
  },
  {
    id: "seven_day_streak",
    name: "7-Day Streak",
    description: "Learn 7 days in a row",
    target: 7,
    progress: (user) => Math.max(user.bestStreak || 0, user.currentStreak || 0),
  },
  {
    id: "level_3",
    name: "Rising Star",
    description: "Reach level 3",
    target: 3,
    progress: (user) => user.level || 1,
  },
  {
    id: "points_300",
    name: "Legal Eagle",
    description: "Earn 300 total points",
    target: 300,
    progress: (user) => user.points || 0,
  },
];

module.exports = BADGE_RULES;