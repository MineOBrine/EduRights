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

const BADGE_RULES = [
  {
    id: "first_module",
    name: "First Steps",
    description: "Complete your first module",
    condition: (user) => user.completedModules.length >= 1,
  },
  {
    id: "five_modules",
    name: "Committed Learner",
    description: "Complete 5 modules",
    condition: (user) => user.completedModules.length >= 5,
  },
  {
    id: "level_3",
    name: "Rising Star",
    description: "Reach level 3",
    condition: (user) => user.level >= 3,
  },
  {
    id: "points_300",
    name: "Legal Eagle",
    description: "Earn 300 total points",
    condition: (user) => user.points >= 300,
  },
];

module.exports = BADGE_RULES;